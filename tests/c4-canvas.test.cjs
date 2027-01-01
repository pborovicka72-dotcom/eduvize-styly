const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');

const source = fs.readFileSync(path.join(__dirname, '../design-system/segment-profile.js'), 'utf8');
const window = {document: null};
vm.runInNewContext(source, {window, console}, {filename:'segment-profile.js'});
const profile = window.EduvizeSegmentProfile;

test('NSP preview and public layouts classify the same physical canvas', () => {
  for (const [width, height, expectedWidth, strip] of [
    [760, 720, 'xs', false],
    [1100, 720, 'sm', true],
    [1280, 960, 'md', false],
    [2968, 872, 'wide', true],
    [2160, 3840, 'wide', false],
  ]) {
    const result = profile.canvas(profile.resolve(width, height), 'nsp');
    assert.equal(result.width, expectedWidth);
    assert.equal(result.strip, strip);
  }
  assert.equal(profile.canvas(profile.resolve(1280, 720), 'web'), null);
  assert.equal(profile.canvas(profile.resolve(1280, 720), 'kiosk'), null);
});
