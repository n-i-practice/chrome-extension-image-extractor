const test = require('node:test');
const assert = require('node:assert/strict');
const {JSDOM} = require('jsdom');
const {buildSync} = require('esbuild');
const {setImmediate: tick} = require('node:timers/promises');
const code = buildSync({entryPoints: ['src/content/content.ts'], bundle: true, write: false, format: 'iife'}).outputFiles[0].text;

test('重い走査の後は休止時間を延ばし、配信待ちの変更も重複走査しない', async t => {
 const dom = new JSDOM('<img src="/one.jpg">', {url: 'https://example.test/', runScripts: 'outside-only'});
 t.after(() => dom.window.close());
 const w = dom.window;
 let listener, now = 0, sequence = 0, finishBatch;
 const timers = new Map(), batches = [];
 w.performance.now = () => now;
 w.setTimeout = (fn, ms) => {timers.set(++sequence, {fn, ms}); return sequence;};
 w.clearTimeout = id => timers.delete(id);
 w.getComputedStyle = () => {now += 50; return {backgroundImage: 'none'};};
 w.chrome = {runtime: {
  onMessage: {addListener: fn => listener = fn},
  sendMessage: async message => {
   if (message.type !== 'collection-batch') return;
   batches.push(message);
   return new Promise(resolve => {finishBatch = resolve;});
  },
 }};
 w.eval(code);
 listener({type: 'collection-start', sessionId: 's', token: 't', known: []}, {}, () => {});
 const [timerId, timer] = [...timers][0];
 timers.delete(timerId); now += timer.ms; timer.fn();
 await tick();
 const image = w.document.querySelector('img');
 image.src = '/two.jpg';
 await tick();
 assert.equal(batches.length, 1);
 assert.equal(timers.size, 0);
 finishBatch({enabled: true});
 await tick();
 const [nextId, next] = [...timers][0];
 assert.ok(next.ms >= 5000, '走査時間に応じて1秒を超える休止を入れる');
 timers.delete(nextId); now += next.ms; next.fn();
 await tick();
 assert.equal(batches.length, 2);
 assert.deepEqual(Array.from(batches[1].payload), ['https://example.test/two.jpg']);
 listener({type: 'collection-stop', token: 't'}, {}, () => {});
 finishBatch({enabled: true});
 await tick();
 assert.equal(timers.size, 0);
});
