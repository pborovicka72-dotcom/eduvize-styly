const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { test } = require('node:test');

test('A published link badge follows its saved interaction across applications', () => {
  const source = fs.readFileSync(process.env.EDUVIZE_GENERATED_LINKS_PATH || new URL('../design-system/generated-links.js', `file://${__filename}`), 'utf8');
  const hook = 'root.EduvizeGeneratedLinks=Object.freeze';
  assert.equal(source.split(hook).length, 2);
  const code = source.replace(hook, 'root.__canonicalItem=canonicalItem;' + hook);
  const window = {
    EduvizeNSPLayouts: { layouts: { landscape: { 6: [[872, 1672]] } }, interactionAllowed: () => false },
    addEventListener() {},
    performance: { now: () => 0 },
  };
  const document = {
    readyState: 'loading',
    head: { append() {} },
    createElement: () => ({}),
    addEventListener() {},
  };
  vm.runInNewContext(code, {
    window, document,
    location: { origin: 'https://test.skola.eduvize.cz', pathname: '/eduvize-styly/aplikace.html', search: '' },
    localStorage: { getItem: () => null }, sessionStorage: { getItem: () => null },
    navigator: { clipboard: {} }, setTimeout: () => 0, clearTimeout() {},
    URL, URLSearchParams,
  });
  const id = 'a'.repeat(32), profileId = 'b'.repeat(32), assemblyId = 'c'.repeat(32);
  const context = { id: profileId, check() {} };
  for (const appId of ['menu', 'documents', 'news', 'gallery']) {
    const row = { id, profileId, assemblyId, appId, publishedRevision: 1, revision: 1, archived: false, url: 'https://test.skola.eduvize.cz/o/' + id };
    const presentation = { mode: 'nsp', interaction: 'interactive', geometry: { registryVersion: 1, registryId: 'nsp-4k', orientation: 'landscape', layoutId: 6, segmentId: 1 } };
    const snapshot = { schemaVersion: 1, id, appId, publishedRevision: 1, publishedAt: '2026-12-15T14:45:00Z', presentation, payload: { name: 'Test', sourceName: 'Test' } };
    const item = window.__canonicalItem(row, snapshot, context);
    assert.equal(window.EduvizeGeneratedLinks.interactionInfo(item).label, 'Interaktivní', appId);
    snapshot.presentation = { ...presentation, interaction: 'display' };
    assert.equal(window.EduvizeGeneratedLinks.interactionInfo(window.__canonicalItem(row, snapshot, context)).label, 'Pouze zobrazování', appId);
  }
  for (const appId of ['wisdom', 'day-progress']) {
    const row = { id, profileId, assemblyId, appId, publishedRevision: 1, revision: 1, archived: false, url: 'https://test.skola.eduvize.cz/o/' + id };
    const snapshot = { schemaVersion: 1, id, appId, publishedRevision: 1, publishedAt: '2026-12-15T14:45:00Z', presentation: { mode: 'nsp', interaction: 'interactive', geometry: { registryVersion: 1, registryId: 'nsp-4k', orientation: 'landscape', layoutId: 6, segmentId: 1 } }, payload: {} };
    const item = window.__canonicalItem(row, snapshot, context);
    assert.equal(window.EduvizeGeneratedLinks.interactionInfo(item).label, 'Pouze zobrazování', appId);
  }
  for (const appId of ['wisdom', 'day-progress']) {
    const row = { id, profileId, assemblyId, appId, publishedRevision: 1, revision: 1, archived: false, url: 'https://test.skola.eduvize.cz/o/' + id };
    const snapshot = { schemaVersion: 1, id, appId, publishedRevision: 1, publishedAt: '2026-12-15T14:45:00Z', presentation: { mode: 'nsp', interaction: 'interactive', geometry: { registryVersion: 1, registryId: 'nsp-4k', orientation: 'landscape', layoutId: 6, segmentId: 1 } }, payload: {} };
    const item = window.__canonicalItem(row, snapshot, context);
    assert.equal(window.EduvizeGeneratedLinks.interactionInfo(item).label, 'Pouze zobrazování', appId);
  }
});
