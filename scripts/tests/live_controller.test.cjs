const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

// Execute the actual generated controller, not a copy of its decisions.
const builder = fs.readFileSync(path.join(__dirname, '../build_u_js.py'), 'utf8');
const controller = builder.match(/exp_stage1 = r"""([\s\S]*?)"""/)[1];
function environment({selectedItag=315,selectOk=true,extraRows=[],loss=.20,profile='balanced',latency=7,buffer=5,bootstrap=true,config={},storage={}}={}) {
  let now=100000, tick, total=0, dropped=0, currentTime=100, state=1, videoId='live', atHead=true, rangeEnd=100+buffer;
  const selections=[], seeks=[], handlers={};
  const stats={codecs:`vp09 (${selectedItag}) / opus (251)`,live_latency_secs:latency,buffer_health_seconds:buffer};
  // Public catalogue contract: blocked, itag, height/fps/hdr; no allowed/selected.
  const rows=[
    {id:'4k-av1',itag:401,height:2160,fps:60,hdr:false,blocked:false,codec:'AV1'},
    {id:'4k-vp9',itag:315,height:2160,fps:60,hdr:false,blocked:false,codec:'VP9'},
    {id:'blocked-1440',itag:308,height:1440,fps:60,hdr:false,blocked:true,codec:'VP9'},
    {id:'1440-vp9',itag:3080,height:1440,fps:60,hdr:false,blocked:false,codec:'VP9'},
    {id:'1080-vp9',itag:303,height:1080,fps:60,hdr:false,blocked:false,codec:'VP9'}
  ];
  rows.unshift(...extraRows);
  const listen=(name,fn)=>{handlers[name]=fn;};
  const v={isConnected:true,paused:false,playbackRate:1,readyState:4,
    buffered:{length:1,start:()=>0,end:()=>rangeEnd},seekable:{length:1,end:()=>rangeEnd+2},
    addEventListener:listen,getVideoPlaybackQuality:()=>({totalVideoFrames:total,droppedVideoFrames:dropped})};
  Object.defineProperty(v,'currentTime',{get:()=>currentTime,set:value=>{currentTime=value;seeks.push(value);}});
  let activeVideo=v;
  const p={isConnected:true,getPlayerState:()=>state,isAtLiveHead:()=>atHead,
    seekTo:t=>seeks.push(t),getStatsForNerds:()=>stats,
    getPlayerResponse:()=>({videoDetails:{videoId,isLive:true,latencyClass:'NORMAL'}})};
  const values=new Map([['ytaf-configuration',JSON.stringify({liveLatencyProfile:profile,...config})]]);
  for(const [key,value] of Object.entries(storage))values.set(key,value);
  const root={TTLivePolicy:require('../l1/src/live-policy.js'),Date:{now:()=>now},console:{warn(){}},localStorage:{getItem:k=>values.get(k)||null,setItem:(k,v)=>values.set(k,v)},
    document:{visibilityState:'visible',getElementById:()=>p,querySelector:()=>activeVideo,addEventListener:listen,head:{appendChild(){}},createElement:()=>({})},
    ytcfg:{data_:{EXPERIMENT_FLAGS:{html5_enable_proxima:false}},set(){}},requestIdleCallback(){},setTimeout(){},clearInterval(){},
    setInterval(fn,ms){if(ms===1200)tick=fn;return 1;},
    __ttQualityController:{getRows:()=>rows,getSelection:()=>({itag:303,id:'1080-vp9',height:1080}),
      select:(id,row)=>{selections.push([id,row]);return selectOk;}}};
  root.window=root;const context=vm.createContext(root);vm.runInContext(controller,context);
  function advance(ms,ratio=loss){now+=ms;total+=360;dropped+=Math.round(360*ratio);tick();}
  if(bootstrap){tick();advance(31000);advance(6000);advance(6000);}
  return {root,selections,advance,rows,v,seeks,stats,values,tick,emit:name=>handlers[name]&&handlers[name](),
    parse:obj=>vm.runInContext('JSON.parse('+JSON.stringify(JSON.stringify(obj))+')',context),
    handler:name=>handlers[name],
    replaceVideo:()=>{
      activeVideo.isConnected=false;activeVideo={...v,isConnected:true};
      Object.defineProperty(activeVideo,'currentTime',{get:()=>currentTime,set:value=>{currentTime=value;seeks.push(value);}});
      return activeVideo;
    },
    setState:s=>state=s,setHead:h=>atHead=h,setVideo:id=>videoId=id,
    setMetrics:(ll,bh)=>{stats.live_latency_secs=ll;stats.buffer_health_seconds=bh;rangeEnd=currentTime+bh;}};
}

test('sustained live drops use actual playing itag and downgrade to an allowed lower resolution',()=>{
  const e=environment();
  assert.deepEqual(e.selections,[['live','1440-vp9']]);
  assert.equal(e.root.__ttExpStage1.dropAdjustments,1);
  e.advance(6000);e.advance(6000);
  assert.equal(e.selections.length,1,'only one successful adjustment per video');
});
test('unknown playing itag never guesses a fallback',()=>{
  const e=environment({selectedItag:999});
  assert.deepEqual(e.selections,[]);
});
test('failed fallback selection is not counted as a successful adjustment',()=>{
  const e=environment({selectOk:false});
  assert.equal(e.selections.length,1);
  assert.equal(e.root.__ttExpStage1.dropAdjustments||0,0);
  e.advance(6000);
  assert.equal(e.selections.length,2,'a rejected selection remains retryable');
});
test('fallback excludes higher FPS and favors current codec then HDR at the next lower resolution',()=>{
  const e=environment({extraRows:[
    {id:'1440-120fps',itag:9991,height:1440,fps:120,blocked:false,codec:'VP9',hdr:false},
    {id:'1440-av1',itag:9992,height:1440,fps:60,blocked:false,codec:'AV1',hdr:false},
    {id:'1440-vp9-hdr',itag:9993,height:1440,fps:60,blocked:false,codec:'VP9',hdr:true}
  ]});
  assert.deepEqual(e.selections,[['live','1440-vp9']]);
});
test('drops below sustained protection threshold do not trigger quality reload',()=>{
  assert.deepEqual(environment({loss:.05}).selections,[]);
});
test('balanced never accelerates or periodically seeks; one safe alignment preserves12s',()=>{
 const e=environment({latency:26,buffer:23,bootstrap:false,loss:0});
 e.tick();assert.equal(e.v.currentTime,100,'no immediate startup seek');
 e.advance(10000);assert.deepEqual(e.seeks,[110]);assert.equal(e.v.playbackRate,1);
 for(let i=0;i<1000;i++){e.setMetrics(26,23);e.advance(1200);assert.equal(e.v.playbackRate,1);}
 assert.deepEqual(e.seeks,[110],'no repeated seek even when latency increases');
});
test('balanced with estimated or bogus zero latency does not seek',()=>{
 for(const ll of [undefined,0]){
  const e=environment({latency:ll,buffer:23,bootstrap:false,loss:0});
  delete e.stats.live_latency_secs;if(ll===0)e.stats.live_latency_secs=0;
  e.tick();e.advance(10000);assert.deepEqual(e.seeks,[]);assert.equal(e.v.playbackRate,1);
 }
});
test('balanced and off do not seed synthetic bandwidth or override native ULL flags',()=>{
 for(const profile of ['balanced','off']){
  const e=environment({profile,bootstrap:false});
  assert.equal(e.values.has('yt-player-bandwidth'),false);
  assert.equal(e.values.has('yt-player-proxima-pref'),false);
  assert.equal(e.root.ytcfg.data_.EXPERIMENT_FLAGS.html5_enable_proxima,false);
 }
});
test('metrics recover after rebuffer without being stuck on the old low buffer',()=>{
 const e=environment({profile:'low',buffer:2,latency:3,bootstrap:false});
 e.tick();e.setState(3);e.advance(1200);e.setState(1);e.setMetrics(8,6);e.advance(1200);
 assert.equal(e.root.__ttExpStage1.lastBh,6);
});
test('balanced explicit resume aligns once, respects opt-out and manual DVR',()=>{
 const e=environment({bootstrap:false,loss:0,latency:7,buffer:5});
 e.tick();e.advance(40000);e.emit('pause');e.advance(9000);e.emit('play');e.setMetrics(26,23);e.tick();
 assert.equal(e.seeks.length,1);assert.equal(e.v.playbackRate,1);
 e.tick();assert.equal(e.seeks.length,1);
 for(const opt of [{config:{liveAutoCatchupOnResume:false}},{dvr:true}]){
  const x=environment({bootstrap:false,loss:0,latency:7,buffer:5,config:opt.config});
  x.tick();x.advance(40000);
  if(opt.dvr){x.setHead(false);x.v.currentTime=80;x.emit('seeking');x.tick();}
  const before=x.seeks.length;
  x.emit('pause');x.advance(9000);x.emit('play');x.setMetrics(26,23);
  x.tick();assert.equal(x.seeks.length,before);
 }
});
test('off remains passive, low retains its own ULL opt-in, and existing storage survives',()=>{
 const off=environment({profile:'off',bootstrap:false,latency:30,buffer:25,storage:{'yt-player-bandwidth':'original'}});
 off.tick();off.advance(10000);assert.deepEqual(off.seeks,[]);assert.equal(off.v.playbackRate,1);
 assert.equal(off.values.get('yt-player-bandwidth'),'original');
 const low=environment({profile:'low',bootstrap:false});
 assert.equal(low.root.ytcfg.data_.EXPERIMENT_FLAGS.html5_enable_proxima,true);
 assert.equal(low.values.has('yt-player-proxima-pref'),true);
 for(const profile of ['balanced','off']){
  const e=environment({profile,bootstrap:false});
  const response=e.parse({videoDetails:{videoId:'live',isLive:true},playerConfig:{webPlayerConfig:{enableProximaLowLatency:false},livePlayerConfig:{isLiveHeadPlayable:false}}});
  assert.equal(response.playerConfig.webPlayerConfig.enableProximaLowLatency,false);
  assert.equal(response.playerConfig.livePlayerConfig.isLiveHeadPlayable,false);
 }
});
test('navigation clears an old resume request and custom speed is preserved',()=>{
 const e=environment({bootstrap:false,loss:0});
 e.tick();e.advance(40000);e.emit('pause');e.advance(9000);e.emit('play');e.setVideo('other');e.setMetrics(26,23);e.tick();
 assert.deepEqual(e.seeks,[]);
 const c=environment({bootstrap:false,latency:26,buffer:23,config:{videoSpeed:1.5}});
 c.v.playbackRate=1.5;c.tick();c.advance(10000);assert.equal(c.v.playbackRate,1.5);assert.deepEqual(c.seeks,[]);
});
test('losses collected while accelerating in low mode cannot trigger a quality downgrade',()=>{
 const e=environment({profile:'low',bootstrap:false,latency:7,buffer:5});
 e.tick();for(let i=0;i<20;i++)e.advance(6000,.3);
 assert.deepEqual(e.selections,[]);
});
test('a pause from the previous video cannot turn its next play event into a resume seek',()=>{
 const e=environment({bootstrap:false,loss:0});
 e.tick();e.advance(40000);e.emit('pause');e.setState(2);e.advance(9000);
 e.setVideo('other');e.setState(1);e.setMetrics(26,23);e.tick();e.emit('play');e.tick();
 assert.deepEqual(e.seeks,[]);
});
test('manual seeks reset the high-drop streak and receive a fresh10s grace period',()=>{
 const e=environment({bootstrap:false});
 e.tick();e.advance(31000);e.advance(6000);
 e.v.currentTime=115;e.emit('seeking');e.advance(6000);
 assert.deepEqual(e.selections,[]);
});
test('late PiP events from a disconnected old video cannot seek a new stream',()=>{
 const e=environment({bootstrap:false,loss:0});e.tick();e.advance(40000);
 const latePip=e.handler('leavepictureinpicture');e.replaceVideo();e.setVideo('other');e.tick();e.advance(40000);
 e.setMetrics(26,23);latePip();e.tick();assert.deepEqual(e.seeks,[]);
});
test('pause resumes from prior live head even when native head flag and latency turn invalid',()=>{
 const e=environment({bootstrap:false,loss:0,latency:19,buffer:15});
 e.tick();e.advance(40000);e.emit('pause');e.setState(2);e.advance(12000);e.emit('play');e.setState(1);
 e.setHead(false);e.setMetrics(0,30);e.tick();
 assert.equal(e.seeks.length,1);assert.equal(e.v.playbackRate,1);
 assert.equal(e.root.__ttExpStage1.latencySource,'measured-progress');
});
test('excessive delay sustained30s can recover once after startup, without accelerating',()=>{
 const e=environment({bootstrap:false,loss:0,latency:19,buffer:15});
 e.tick();e.advance(40000);e.setMetrics(40,36);e.tick();e.advance(30000);
 assert.equal(e.seeks.length,1);assert.equal(e.v.playbackRate,1);
 assert.equal(e.root.__ttExpStage1.lastReason,'balanced-drift-recovery');
 e.setMetrics(40,36);e.advance(30000);assert.equal(e.seeks.length,1);
});
test('PiP resume remembers live intent when head flag changes on returning',()=>{
 const e=environment({bootstrap:false,loss:0,latency:19,buffer:15});e.tick();e.advance(40000);
 e.emit('leavepictureinpicture');e.setHead(false);e.setMetrics(35,30);e.tick();
 assert.equal(e.seeks.length,1);
});
test('a managed live stream remains eligible for drift recovery when native head flag stays false',()=>{
 const e=environment({bootstrap:false,loss:0,latency:26,buffer:23});e.tick();e.advance(10000);
 assert.equal(e.seeks.length,1);e.setHead(false);e.setMetrics(40,36);e.advance(150000);e.advance(30000);
 assert.equal(e.seeks.length,2);
});
test('a small manual backward seek disables managed live recovery',()=>{
 const e=environment({bootstrap:false,loss:0,latency:19,buffer:15});e.tick();e.advance(40000);
 e.setHead(false);e.v.currentTime=95;e.emit('seeking');e.setMetrics(40,36);e.advance(150000);e.advance(30000);
 assert.deepEqual(e.seeks,[95]);
});
test('manual DVR during startup cannot be overwritten by the startup alignment',()=>{
 const e=environment({bootstrap:false,loss:0,latency:26,buffer:23});e.tick();e.advance(2000);
 e.setHead(false);e.v.currentTime=90;e.emit('seeking');e.setMetrics(36,33);e.advance(6000);
 assert.deepEqual(e.seeks,[90]);
});
test('manual DVR immediately after a controller seek disables later drift recovery',()=>{
 const e=environment({bootstrap:false,loss:0,latency:26,buffer:23});e.tick();e.advance(10000);
 e.setHead(false);e.v.currentTime=100;e.emit('seeking');e.setMetrics(40,36);e.advance(150000);e.advance(30000);
 assert.deepEqual(e.seeks,[110,100]);
});
