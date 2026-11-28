const test=require('node:test');
const assert=require('node:assert/strict');
const {balancedDecision,progressLatency}=require('../src/live-policy.js');
const input=(overrides={})=>({ageMs:10000,latencyClass:'NORMAL',latency:26,latencyTrusted:true,
  buffer:23,currentTime:100,bufferStart:90,bufferEnd:123,atHead:true,aligned:false,
  resume:false,resumeAgeMs:0,sinceSeekMs:60000,...overrides});

test('normal live aligns once toward16s preserving at least12s in the same buffer range',()=>{
 const d=balancedDecision(input());
 assert.equal(d.action,'align');assert.equal(d.targetTime,110);assert.equal(d.reserve,12);
 assert.equal(balancedDecision(input({aligned:true})).action,'hold');
});
test('normal live requires18s and a jump over2.5s',()=>{
 assert.equal(balancedDecision(input({buffer:17.99})).action,'hold');
 assert.equal(balancedDecision(input({buffer:18,latency:20})).targetTime,104);
 assert.equal(balancedDecision(input({latency:18.5,buffer:18})).action,'hold');
});
test('startup alignment expires after30s and never creates periodic jumps later',()=>{
 assert.equal(balancedDecision(input({ageMs:7999})).action,'hold');
 assert.equal(balancedDecision(input({ageMs:30000})).action,'align');
 assert.equal(balancedDecision(input({ageMs:30001})).action,'hold');
 assert.equal(balancedDecision(input({ageMs:900000,buffer:50,bufferEnd:150,latency:55})).action,'hold');
});
test('explicit resume is valid20s and requires a30s seek cooldown',()=>{
 const r=input({ageMs:120000,aligned:true,resume:true});
 assert.equal(balancedDecision(r).action,'align');
 assert.equal(balancedDecision({...r,resumeAgeMs:20001}).action,'hold');
 assert.equal(balancedDecision({...r,sinceSeekMs:29999}).action,'hold');
});
test('unknown, estimated, zero and inconsistent latency never justify a seek',()=>{
 for(const patch of [{latencyTrusted:false},{latency:NaN},{latency:0},{latency:Infinity},{latency:10}])
  assert.equal(balancedDecision(input(patch)).action,'hold');
});
test('DVR and unsafe buffer ranges are never crossed even when stats claim enough buffer',()=>{
 for(const patch of [{atHead:false},{bufferEnd:115},{bufferStart:105},{bufferEnd:Infinity},{currentTime:NaN},{buffer:NaN}])
  assert.equal(balancedDecision(input(patch)).action,'hold');
});
test('LOW and ULTRA_LOW use explicit class reserves rather than segment-duration guesses',()=>{
 const low=balancedDecision(input({latencyClass:'LOW',buffer:10,bufferEnd:110,latency:12}));
 assert.equal(low.targetTime,104);assert.equal(low.reserve,5);
 const ull=balancedDecision(input({latencyClass:'ULTRA_LOW',buffer:8,bufferEnd:108,latency:9}));
 assert.equal(ull.targetTime,104);assert.equal(ull.reserve,3);
 assert.equal(balancedDecision(input({latencyClass:'NORMAL',segmentDuration:1,buffer:8,bufferEnd:108})).action,'hold');
});
test('sustained excessive delay recovers safely, with2min cooldown and no periodic normal-delay jumps',()=>{
 const m=input({ageMs:240000,aligned:true,latency:40,buffer:36,bufferEnd:136,lagDurationMs:30000,sinceSeekMs:120000});
 assert.equal(balancedDecision(m).reason,'balanced-drift-recovery');
 assert.equal(balancedDecision(m).targetTime,124);
 for(const patch of [{lagDurationMs:29999},{sinceSeekMs:119999},{latency:30},{atHead:false},{buffer:10},{latencyTrusted:false}])
  assert.equal(balancedDecision({...m,...patch}).action,'hold');
});
test('real latency anchor plus wall/media progress survives bogus zero stats but expires safely',()=>{
 const anchor={wallMs:1000,mediaTime:100,latency:19};
 assert.equal(progressLatency(anchor,21000,108),31);
 assert.equal(progressLatency(anchor,21000,118),21);
 assert.equal(progressLatency(null,21000,118),null);
 assert.equal(progressLatency(anchor,122000,118),null);
 assert.equal(progressLatency(anchor,500,118),null);
 assert.equal(progressLatency(anchor,21000,NaN),null);
});
