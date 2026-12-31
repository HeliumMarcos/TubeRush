(function (root, create) {
  if (typeof module === 'object' && module.exports) module.exports = create;
  else root.TTEdition = create(root);
})(typeof window === 'object' ? window : globalThis, function (root) {
  'use strict';
  const variants = {
    armv7: {label:'ARMv7', abi:'armeabi-v7a', sdk:29, file:'TubeRush-armv7.apk'},
    arm64: {label:'ARM64', abi:'arm64-v8a', sdk:29, file:'TubeRush-arm64.apk'},
    uhd: {label:'4K Edition · ARMv7', abi:'armeabi-v7a', sdk:34, file:'TubeRush-4k-a14-v7.apk'}
  };
  let profile = {};
  try { profile = JSON.parse(root.h5vcc.tizentube.GetDeviceProfile()) || {}; } catch (_) {}
  const {edition, abi, abis, sdk, width, height} = profile;
  const supported = key => Object.prototype.hasOwnProperty.call(variants, key) &&
    Number.isInteger(sdk) && sdk >= variants[key].sdk &&
    Array.isArray(abis) && abis.includes(variants[key].abi);
  const valid = supported(edition) && variants[edition].abi === abi;
  const active4k = width >= 3840 && height >= 2160;
  const uhd = valid && edition === 'uhd' && active4k;
  const alternatives = Object.keys(variants).filter(k => valid && k !== edition && supported(k) &&
    (k !== 'uhd' || active4k || profile.supportsUhd === true));
  const label = valid ? variants[edition].label : 'Edição desconhecida';
  function url(release, key = edition) {
    const samePreview = key !== edition && release?.prerelease === true &&
      /^v\d+\.\d+\.\d+-(alpha|beta|rc)\.\d+$/.test(release.tag_name) &&
      release.tag_name === 'v' + root.h5vcc.tizentube.GetVersion();
    if (!valid || (key !== edition && !alternatives.includes(key)) ||
        !release || release.draft ||
        (!samePreview && (release.prerelease || !/^v\d+\.\d+\.\d+$/.test(release.tag_name))) ||
        !Array.isArray(release.assets)) return null;
    const file = variants[key].file;
    const expected = 'https://github.com/HeliumMarcos/TubeRush/releases/download/' + release.tag_name + '/' + file;
    const assets = release.assets.filter(a => a && a.name === file);
    return assets.length === 1 && assets[0].browser_download_url === expected &&
      assets[0].state === 'uploaded' ? expected : null;
  }
  async function switchTo(key) {
    if (!alternatives.includes(key)) return false;
    const current = root.h5vcc.tizentube.GetVersion();
    if (!/^\d+\.\d+\.\d+(-(alpha|beta|rc)\.\d+)?$/.test(current)) return false;
    const tag = 'v' + current;
    const response = await root.fetch('https://api.github.com/repos/HeliumMarcos/TubeRush/releases/tags/' + tag);
    if (!response.ok) return false;
    const release = await response.json();
    return release.tag_name === tag && url(release, key);
  }
  function quality(rows, requested) {
    // Avoid requesting highres on a 1080p-only title or during an incomplete manifest.
    if (!Array.isArray(rows) || !rows.length) return null;
    const max = parseInt(requested, 10);
    const available = rows.filter(r => r && r.isPlayable !== false && r.quality && parseInt(r.qualityLabel, 10) > 0);
    const exact = available.find(r => parseInt(r.qualityLabel, 10) === max);
    if (exact) return exact.quality;
    const lower = available.filter(r => parseInt(r.qualityLabel, 10) < max)
      .sort((a,b) => parseInt(b.qualityLabel,10) - parseInt(a.qualityLabel,10));
    return lower[0]?.quality || null;
  }
  let primed;
  function prime(player, videoId, preference) {
    if (!uhd || !videoId || primed === videoId || preference !== '2160p') return false;
    try {
      if (root.__ttQualityController?.isAdaptive?.() || root.__ttQualityController?.getSelection?.() || player.getVideoData?.()?.isLive ||
          player.getVideoStats?.()?.live || !root.location.hash.startsWith('#/watch?')) return false;
      const q = quality(player.getAvailableQualityData(), preference);
      if (q !== 'hd2160') return false;
      // Apply once before the first playing event. Keep adaptive downshifts available.
      player.setPlaybackQualityRange('small', q);
      player.setPlaybackQuality(q);
      primed = videoId;
      return true;
    } catch (_) { return false; }
  }
  return {label, uhd, url, quality, prime, switchTo,
    defaultQuality: uhd ? '2160p' : 'auto',
    summary: label + (width && height ? ' · ' + width + '×' + height : ''),
    alternatives: alternatives.map(key => ({key, label:variants[key].label}))};
});
