import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

function setup(prewarmed) {
  let nextId = 0;
  const timers = new Map();
  let observer;
  const classes = new Set(prewarmed ? ['kiosk-cached-frame'] : []);
  const frame = {classList: {contains: name => classes.has(name)}};
  const root = {
    frameElement: frame,
    fetch: async () => ({ok: true, json: async () => ({firstPageExtraSeconds: 5})}),
    setTimeout: (callback, delay) => {
      const id = ++nextId;
      timers.set(id, {callback, delay, interval: false});
      return id;
    },
    clearTimeout: id => timers.delete(id),
    setInterval: (callback, delay) => {
      const id = ++nextId;
      timers.set(id, {callback, delay, interval: true});
      return id;
    },
    clearInterval: id => timers.delete(id),
  };
  class MutationObserver {
    constructor(callback) { this.callback = callback; observer = this; }
    observe() {}
    disconnect() { observer = null; }
  }
  vm.runInNewContext(readFileSync(new URL('../page-timing.js', import.meta.url), 'utf8'), {window: root, MutationObserver});
  return {
    timing: root.EduvizePageTiming,
    timers,
    activate() { classes.add('is-active'); observer?.callback(); },
    deactivate() { classes.delete('is-active'); observer?.callback(); },
    fire() {
      const [id, timer] = [...timers][0];
      assert.ok(timer);
      if (!timer.interval) timers.delete(id);
      timer.callback();
    },
  };
}

test('prewarmed kiosk output stays on its first page until activation', async () => {
  const app = setup(true);
  let advances = 0;
  app.timing.firstInterval(() => advances++, 12000, {});
  await app.timing.load();
  await Promise.resolve();
  assert.equal(app.timing.visible(), false);
  assert.equal(app.timers.size, 0);
  app.activate();
  assert.equal(app.timing.visible(), true);
  assert.deepEqual([...app.timers.values()].map(timer => timer.delay), [17000]);
  app.fire();
  assert.equal(advances, 1);
  app.deactivate();
  assert.equal(app.timers.size, 0);
  app.activate();
  assert.deepEqual([...app.timers.values()].map(timer => timer.delay), [12000]);
});

test('direct output keeps the first-page extension', async () => {
  const app = setup(false);
  app.timing.firstInterval(() => {}, 12000, {});
  await app.timing.load();
  await Promise.resolve();
  assert.deepEqual([...app.timers.values()].map(timer => timer.delay), [17000]);
});
