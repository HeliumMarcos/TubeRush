/* Decisions only: no transport mutation, timers, storage or player access. */
(function(root,build){var api=build();if(typeof module==='object'&&module.exports)module.exports=api;else root.TTLivePolicy=api;})(typeof window==='object'?window:globalThis,function(){
  'use strict';
  function progressLatency(anchor, nowMs, mediaTime) {
    if (!anchor || ![anchor.wallMs,anchor.mediaTime,anchor.latency,nowMs,mediaTime].every(Number.isFinite)) return null;
    var age=nowMs-anchor.wallMs;
    if (age<0 || age>120000 || anchor.latency<=0) return null;
    var latency=anchor.latency+age/1000-(mediaTime-anchor.mediaTime);
    return latency>0 && latency<300 ? latency : null;
  }
  function balancedDecision(m) {
    var hold={action:'hold',reason:'balanced-steady'};
    var startup=!m.aligned && m.ageMs>=8000 && m.ageMs<=30000;
    var resume=m.resume && m.resumeAgeMs>=0 && m.resumeAgeMs<=20000;
    var drift=m.ageMs>30000 && m.latency>30 && m.lagDurationMs>=30000 && m.sinceSeekMs>=120000;
    if ((!startup&&!resume&&!drift) || !m.atHead || !m.latencyTrusted || !(m.sinceSeekMs>=30000)) return hold;
    if (![m.latency,m.buffer,m.currentTime,m.bufferStart,m.bufferEnd].every(Number.isFinite) ||
        m.latency<=0 || m.buffer<=0 || m.currentTime<m.bufferStart || m.currentTime>m.bufferEnd) return hold;
    // Native counters can be stale: never trust more buffer than this range owns.
    var available=Math.min(m.buffer,m.bufferEnd-m.currentTime);
    if (m.latency<m.buffer) return hold;
    var lc=String(m.latencyClass||'NORMAL');
    var ultra=lc.indexOf('ULTRA')>=0, low=!ultra&&lc.indexOf('LOW')>=0;
    var entry=ultra?5:low?8:18, reserve=ultra?3:low?5:12, target=ultra?5:low?8:16;
    if (available<entry) return hold;
    var jump=Math.min(m.latency-target,available-reserve);
    if (!(jump>2.5)) return hold;
    return {action:'align',targetTime:m.currentTime+jump,reserve:reserve,reason:resume?'balanced-resume':drift?'balanced-drift-recovery':'balanced-startup'};
  }
  return {balancedDecision:balancedDecision,progressLatency:progressLatency};
});
