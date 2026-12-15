const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { test } = require('node:test');

const window = {};
vm.runInNewContext(fs.readFileSync(new URL('../design-system/nsp-geometry.js', `file://${__filename}`), 'utf8'), { window });
const { interactionAllowed, layouts } = window.EduvizeNSPLayouts;

test('Small and long horizontal segments are display-only except for Holidays', () => {
  for (const app of ['menu', 'documents', 'weather', 'news', 'school-systems', 'kiosk', 'gallery', 'school-calendar', 'transport', 'day-progress', 'wisdom']) {
    assert.equal(interactionAllowed(...layouts.landscape[6][2], app, 'nsp'), false, `${app}: small`);
    assert.equal(interactionAllowed(...layouts.landscape[8][1], app, 'nsp'), false, `${app}: long strip`);
    assert.equal(interactionAllowed(...layouts.portrait[3][0], app, 'nsp'), false, `${app}: portrait template strip`);
    assert.equal(interactionAllowed(2400, 800, app, 'nsp'), false, `${app}: long strip above minimum height`);
    assert.equal(interactionAllowed(...layouts.landscape[6][0], app, 'nsp'), true, `${app}: narrow tall`);
    assert.equal(interactionAllowed(...layouts.portrait[3][2], app, 'nsp'), true, `${app}: portrait narrow tall`);
  }
  assert.equal(interactionAllowed(...layouts.landscape[6][2], 'holidays', 'nsp'), true);
  assert.equal(interactionAllowed(2400, 800, 'holidays', 'nsp'), true);
  assert.equal(interactionAllowed(...layouts.landscape[6][2], 'menu', 'web'), true);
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
