/* Decisions only: no transport mutation, timers, storage or player access. */
(function(root,build){var api=build();if(typeof module==='object'&&module.exports)module.exports=api;else root.TTLivePolicy=api;})(typeof window==='object'?window:globalThis,function(){
  'use strict';
  function balancedDecision(m) {
    var hold={action:'hold',reason:'balanced-steady'};
    var startup=!m.aligned && m.ageMs>=8000 && m.ageMs<=30000;
    var resume=m.resume && m.resumeAgeMs>=0 && m.resumeAgeMs<=20000;
    if ((!startup&&!resume) || !m.atHead || !m.latencyTrusted || !(m.sinceSeekMs>=30000)) return hold;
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
    return {action:'align',targetTime:m.currentTime+jump,reserve:reserve,reason:resume?'balanced-resume':'balanced-startup'};
  }
  return {balancedDecision:balancedDecision};
});
