const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { test } = require('node:test');

const window = {};
vm.runInNewContext(fs.readFileSync(new URL('../design-system/nsp-geometry.js', `file://${__filename}`), 'utf8'), { window });
const { interactionAllowed, layouts } = window.EduvizeNSPLayouts;

test('Shared interaction defaults to allowed for every application and segment', () => {
  for (const app of ['menu', 'documents', 'weather', 'news', 'school-systems', 'kiosk', 'gallery', 'school-calendar', 'holidays']) {
    for (const orientation of Object.keys(layouts)) {
      for (const segments of Object.values(layouts[orientation])) {
        for (const rect of segments) assert.equal(interactionAllowed(...rect, app, 'nsp'), true, `${app}: ${rect}`);
      }
    }
  }
});

test('Content and kiosk segment exceptions remain independent of interaction default', () => {
  const policy = window.EduvizeNSPLayouts;
  assert.equal(policy.contentAllowed(...layouts.landscape[6][0], 'landscape', 6, 1), true);
  assert.equal(policy.contentAllowed(...layouts.landscape[6][2], 'landscape', 6, 3), false);
  assert.equal(policy.kioskAllowed(...layouts.landscape[6][0], 'landscape', 6, 1), false);
  assert.equal(policy.kioskAllowed(...layouts.landscape[1][0], 'landscape', 1, 1), true);
});

test('School system overview keeps its stricter size policy', () => {
  vm.runInNewContext(fs.readFileSync(new URL('../design-system/segment-profile.js', `file://${__filename}`), 'utf8'), { window, globalThis: window });
  const { schoolOverviewAllowed } = window.EduvizeSegmentProfile;
  assert.equal(schoolOverviewAllowed(...layouts.landscape[6][0], 'nsp'), false);
  assert.equal(schoolOverviewAllowed(...layouts.landscape[1][0], 'nsp'), true);
});
