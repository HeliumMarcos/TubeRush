const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const helper = fs.readFileSync(path.join(__dirname, '../release_version.js'), 'utf8').trim();
const bundle = fs.readFileSync(path.join(__dirname, '../../u.js'), 'utf8');
const newer = vm.runInNewContext('(' + helper + ')');
test('bundle checks the original stable tag against the app version', () => {
  assert.ok(bundle.includes('(' + helper + ')(n.tag_name,t)'));
});
for (const [tag, installed, expected] of [
  ['v2.1.7', '2.2.0-alpha.1', false],
  ['v2.2.0', '2.2.0-alpha.1', true],
  ['v2.2.0', '2.2.0', false],
  ['v2.2.0', '2.2.0+build.1', false],
  ['v2.10.0', '2.9.9', true],
  ['v2.1.8', '2.1.7', true],
  ['v2.3.0-beta.1', '2.2.0', false],
  ['unknown', '2.2.0', false],
]) test(tag + ' compared with ' + installed, () => assert.equal(newer(tag, installed), expected));
