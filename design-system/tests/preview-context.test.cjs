const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(process.env.EDUVIZE_OUTPUT_MODES || path.join(__dirname, '../output-modes.js'), 'utf8');
const start = source.indexOf(' const previewParams=new URLSearchParams(root.location.search);');
const end = source.indexOf(" if(previewParams.get('preview')==='1'&&previewParams.get('kiosk_style_one')", start);
assert.ok(start >= 0 && end > start, 'shared preview context is installed');

for (const app of ['transport', 'menu', 'documents', 'holidays', 'school-systems', 'gallery', 'kiosk', 'day-progress']) {
  const initial = new URL('https://test.skola.eduvize.cz/preview/index.html?preview=1&ev_inner=1&viewMode=nsp&segment_style=6&segment_block=1&interaction=display&paging=0&source=one');
  const next = new URL(initial);
  next.searchParams.set('segment_block', '2');
  next.searchParams.set('interaction', 'interactive');
  next.searchParams.set('paging', '1');
  const events = [];
  const root = {
    location: initial,
    parent: {location: {origin: initial.origin}},
    history: {replaceState(_state, _title, url) {root.location = new URL(url);}},
    dispatchEvent(event) {events.push(event.type);},
  };
  const document = {documentElement: {dataset: {kioskApp: app}}};
  vm.runInNewContext(source.slice(start, end), {root, document, URL, URLSearchParams, Event: class {constructor(type) {this.type = type;}}});
  assert.equal(root.EduvizePreviewApplyContext(next.href), true, `${app} reuses its loaded preview`);
  assert.equal(root.location.href, next.href, `${app} receives the selected segment`);
  assert.deepEqual(events, ['eduvize-preview-presentation-change', 'resize']);
  const changedSource = new URL(next);
  changedSource.searchParams.set('source', 'two');
  assert.equal(root.EduvizePreviewApplyContext(changedSource.href), false, `${app} reloads changed content`);
}
console.log('Shared preview presentation contract: 8 apps passed.');
