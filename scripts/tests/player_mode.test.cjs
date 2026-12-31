const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const script = fs.readFileSync(path.join(__dirname, '../player_mode.js'), 'utf8');

function client({mode, live, paused, hash = '#/watch?v=A&list=L&t=5s', session = new Map(), fail} = {}) {
  const calls = [];
  const ctx = {
    addEventListener: (ev,cb) => ctx[ev] = cb,
    removeEventListener: ev => delete ctx[ev],
    URLSearchParams, console: {warn() {}},
    localStorage: {getItem: () => JSON.stringify({tubeRushPlayer: mode})},
    sessionStorage: {
      getItem: k => session.get(k), setItem: (k,v) => session.set(k,v),
      removeItem: k => session.delete(k)
    },
    h5vcc: {settings: {async set(k,v) {
      assert.equal(k, 'TubeRush.PlayerMode');
      calls.push(v);
      if (fail) throw Error('unavailable');
    }}},
    location: {hash, reload: () => calls.push('reload')},
    history: {replaceState: (_, __, h) => calls.push(h)},
    document: {
      querySelector: q => q === 'video' ? {paused, currentTime: 43.8, duration: 201}
        : {getVideoData: () => ({isLive: live})},
      addEventListener: (_, cb) => ctx.play = cb,
      removeEventListener: () => delete ctx.play
    }
  };
  ctx.window = ctx.top = ctx;
  vm.runInNewContext(script, ctx);
  ctx.select = m => ctx.TTPlayerMode.change(m, () => calls.push('save'));
  return Object.assign(ctx, {calls});
}

test('restore explicit preferences without reopening the app', () => {
  assert.deepEqual(client({mode:'media3'}).calls, [1]);
  assert.deepEqual(client({mode:'standard'}).calls, [0]);
  assert.deepEqual(client({mode:'invalid'}).calls, []);
});
test('switch from home without navigation', async () => {
  const c = client({hash:'#/home'});
  await c.select('media3');
  assert.deepEqual(c.calls, [1, 'save']);
});
test('VOD retains playlist, timestamp and pause only for this video', async () => {
  const session = new Map();
  const c = client({paused:true, session});
  await c.select('standard');
  assert.deepEqual(c.calls, [0,'save','#/watch?v=A&list=L&t=43s','reload']);
  const after = client({session});
  let paused = false;
  const target = {tagName:'VIDEO', videoWidth:3840, currentTime:43, readyState:4, pause(){paused=true;}};
  after.play({target});
  assert.equal(paused, false);
  target.currentTime += 0.25;
  after.play({target});
  assert.ok(paused);
  assert.equal(target.currentTime,43.8);
  assert.equal(session.size, 0);
  paused = false;
  after.play({target});
  assert.ok(paused, 'pause again if the player autostarts after seeking');
  after.keydown();
  assert.equal(after.play, undefined);
  await c.select('media3');
  assert.equal(client({session,hash:'#/watch?v=B'}).play, undefined);
});
test('live drops old timestamps', async () => {
  const c = client({live:true});
  await c.select('media3');
  assert.deepEqual(c.calls,[1,'save','#/watch?v=A&list=L','reload']);
});
test('invalid or rejected preferences do not save or reload', async () => {
  const c = client({fail:true});
  await c.select('invalid');
  await c.select('media3');
  assert.deepEqual(c.calls,[1]);
});
