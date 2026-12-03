const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = {};
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../design-system/nsp-geometry.js'), 'utf8'), {window: root});
const layouts = root.EduvizeNSPLayouts;
const allowed = (orientation, style, block) => {
  const rectangle = layouts.layouts[orientation][style][block - 1];
  return layouts.contentAllowed(...rectangle, orientation, style, block);
};
assert.equal(allowed('landscape', 1, 1), true);
assert.equal(allowed('landscape', 6, 1), true);
assert.equal(allowed('landscape', 6, 3), false);
assert.equal(allowed('landscape', 8, 2), false);
assert.equal(allowed('portrait', 3, 1), false);
assert.equal(allowed('portrait', 3, 2), true);
assert.equal(layouts.contentAllowed(3840, 2160, 'landscape', 99, 1), false);
console.log('Content segment availability matches School Calendar');
