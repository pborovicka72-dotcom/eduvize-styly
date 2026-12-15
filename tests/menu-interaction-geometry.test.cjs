const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { test } = require('node:test');

const window = {};
vm.runInNewContext(fs.readFileSync(new URL('../design-system/nsp-geometry.js', `file://${__filename}`), 'utf8'), { window });
const { interactionAllowed, layouts } = window.EduvizeNSPLayouts;

test('Menu can stay interactive in the same narrow segments offered to Documents', () => {
  const narrow = layouts.landscape[6][0];
  assert.equal(interactionAllowed(...narrow, 'menu', 'nsp'), true);
  assert.equal(interactionAllowed(...narrow, 'documents', 'nsp'), false);
  assert.equal(interactionAllowed(...layouts.landscape[6][1], 'menu', 'nsp'), true);
});
