import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {test} from 'node:test';

const sandbox = {};
runInNewContext(readFileSync(new URL('../segment-profile.js',import.meta.url), 'utf8'), sandbox);
const profile = sandbox.EduvizeSegmentProfile;

test('Holidays typography varies modestly across neighboring NSP segments', () => {
 const layouts = [[872,1672],[2968,1672],[872,488],[2968,488]]
  .map(([width,height]) => profile.textFor(profile.resolve(width,height),'nsp','holidays'));
 const sizes = layouts.map(layout => layout.body);
 assert.ok(sizes.every(size => size >= 52 && size <= 64));
 assert.ok(Math.max(...sizes) / Math.min(...sizes) <= 1.24);
 assert.ok(layouts.every(layout => layout.description < profile.header(profile.resolve(872,1672),'nsp').title));
 assert.ok(layouts.every(layout => layout['description-heading'] > layout.description));
 assert.equal(layouts[2].description,layouts[3].description);
 assert.ok(layouts[0]['upcoming-name'] > layouts[1]['upcoming-name']);
 assert.ok(layouts[3]['upcoming-name'] > 30);
});

test('Holidays Style 1 uses the same physical reference in preview and publication', () => {
 const preview = profile.textFor(profile.resolve(2160,3840),'nsp','holidays',true);
 const publicOutput = profile.textFor(profile.resolve(2160,3000),'nsp','holidays',true);
 assert.equal(preview.body, publicOutput.body);
 assert.equal(preview.body, 64);
 assert.equal(preview['upcoming-name'],74);
 const landscape=profile.textFor(profile.resolve(3840,2160),'nsp','holidays',true);
 assert.ok(landscape['upcoming-name'] < preview['upcoming-name']);
});

test('other applications retain the existing common text scale', () => {
 const geometry = profile.resolve(872,1672);
 assert.deepEqual({...profile.textFor(geometry,'nsp','weather')},{...profile.text(geometry,'nsp')});
 assert.deepEqual({...profile.textFor(geometry,'web','holidays')},{...profile.text(geometry,'web')});
});
