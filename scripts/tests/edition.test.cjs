const test = require('node:test');
const assert = require('node:assert/strict');
const create = require('../edition.js');
const profile = {edition:'uhd',sdk:34,abi:'armeabi-v7a',abis:['armeabi-v7a'],width:3840,height:2160};
const asset = name => ({name,state:'uploaded',browser_download_url:'https://github.com/HeliumMarcos/TubeRush/releases/download/v2.3.0/'+name});
const release = {tag_name:'v2.3.0',assets:['SHA256SUMS.txt','TubeRush-arm64.apk','TubeRush-armv7.apk','TubeRush-4k-a14-v7.apk'].map(asset)};
function app(changes={},manual=null) {
  return create({
    location:{hash:'#/watch?v=X'},
    h5vcc:{tizentube:{GetDeviceProfile:()=>JSON.stringify({...profile,...changes}),GetVersion:()=>'2.3.0'}},
    __ttQualityController:{getSelection:()=>manual},
    fetch:async url=>({ok:url.endsWith('/tags/v2.3.0'),json:async()=>release})
  });
}
test('exact OTA names even when checksum is first or ABI preference differs',()=>{
  assert.equal(app().url(release), release.assets[3].browser_download_url);
  assert.equal(app({edition:'armv7',abis:['arm64-v8a','armeabi-v7a']}).url(release),release.assets[2].browser_download_url);
  assert.equal(app({edition:'arm64',abi:'arm64-v8a',abis:['arm64-v8a']}).url(release),release.assets[1].browser_download_url);
});
test('never fall back to a checksum, wrong ABI or untrusted location',()=>{
  for(const assets of [[],release.assets.slice(0,3),[...release.assets,release.assets[3]],
    [{...release.assets[3],browser_download_url:'https://example.com/other.apk'}]]) {
    assert.equal(app().url({...release,assets}),null);
  }
  assert.equal(app({sdk:33}).url(release),null);
  assert.equal(app({edition:'arm64'}).url(release),null);
  assert.equal(app({edition:'armv7',sdk:28}).url(release),null);
  assert.equal(create({}).url(release),null);
  assert.equal(app().url({...release,prerelease:true}),null);
});
test('edition switching filters Android versions, physical mode and ABIs',async()=>{
  assert.equal(await app().switchTo('armv7'),release.assets[2].browser_download_url);
  assert.equal(await app().switchTo('arm64'),false);
  assert.equal(await app({edition:'armv7',sdk:29}).switchTo('uhd'),false);
  assert.equal(await app({edition:'armv7',height:1080}).switchTo('uhd'),false);
  assert.equal(await app({edition:'armv7'}).switchTo('uhd'),release.assets[3].browser_download_url);
});
test('UHD requires active 4K; lower content stays playable',()=>{
  assert.equal(app().defaultQuality,'2160p');
  assert.equal(app({height:1080}).defaultQuality,'auto');
  assert.equal(app({edition:'armv7'}).defaultQuality,'auto');
  assert.equal(app().quality([{qualityLabel:'1080p60',quality:'hd1080'}],'2160p'),'hd1080');
  assert.equal(app().quality([], '2160p'),null);
  assert.equal(app().quality([{qualityLabel:'2160p',quality:'hd2160',isPlayable:false}],'2160p'),null);
});
test('prime UHD once per VOD without overriding Auto, manual selections or live',()=>{
  let calls = [];
  const player = {getAvailableQualityData:()=>[{qualityLabel:'2160p60 HDR',quality:'hd2160'}],
    setPlaybackQualityRange:(...args)=>calls.push(args),setPlaybackQuality:q=>calls.push(q)};
  const edition=app();
  assert.equal(edition.prime(player,'X','auto'),false);
  assert.equal(app({},{}).prime(player,'X','2160p'),false);
  assert.equal(edition.prime({...player,getVideoData:()=>({isLive:true})},'X','2160p'),false);
  assert.equal(edition.prime(player,'X','2160p'),true);
  assert.equal(edition.prime(player,'X','2160p'),false);
  assert.deepEqual(calls,[['small','hd2160'],'hd2160']);
});

test('switch only within the installed preview, never offer previews for automatic updates', async () => {
  const version = '2.3.0-alpha.1';
  const preview = JSON.parse(JSON.stringify(release).replaceAll('v2.3.0','v'+version));
  preview.prerelease = true;
  const client = create({
    h5vcc:{tizentube:{GetDeviceProfile:()=>JSON.stringify(profile),GetVersion:()=>version}},
    fetch:async url=>({ok:url.endsWith('/tags/v'+version),json:async()=>preview})
  });
  assert.equal(await client.switchTo('armv7'), preview.assets[2].browser_download_url);
  assert.equal(client.url(preview),null);
  assert.equal(app().url(preview,'armv7'),null);
  preview.tag_name='v2.3.0-alpha.2';
  assert.equal(await client.switchTo('armv7'),false);
});
