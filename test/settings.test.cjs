const test = require('node:test');
const assert = require('node:assert/strict');
const {setImmediate: tick} = require('node:timers/promises');
const {createViewerHarness} = require('./helpers/viewer-harness.cjs');
test('保存は入力途中のサイズを適用せず、適用済み設定を保持する', async t => {
 const h = await createViewerHarness(t, {images: []});
 h.el('min-width').value = '250'; h.el('min-height').value = '300';
 h.el('apply-size-filter').click();
 h.el('min-width').value = '999';
 h.el('filter-svg').checked = true;
 h.el('filter-svg').dispatchEvent(new h.window.Event('change'));
 h.el('save-filters').click(); await tick();
 const {filterSettings} = await h.window.chrome.storage.local.get('filterSettings');
 assert.equal(filterSettings.minWidth,250); assert.equal(filterSettings.minHeight,300);
 assert.equal(filterSettings.hideSvg,true); assert.equal(h.el('min-width').value,'999');
 assert.equal(h.el('save-filter-status').textContent,'Settings saved');
 assert.equal(h.el('save-filter-status').dataset.result,'success');
});
test('保存失敗を通知し再試行できる', async t => {
 const h = await createViewerHarness(t, {images: []});
 h.window.chrome.storage.local.set = async () => {throw Error('full');};
 h.el('save-filters').click(); await tick();
 assert.equal(h.el('save-filter-status').textContent,'Could not save settings.\nPlease try again.');
 assert.equal(h.el('save-filter-status').dataset.result,'error');
 assert.equal(h.el('save-filters').disabled,false);
});

test('新しい一覧で保存済み設定を復元してフィルターに反映する', async t => {
 const h = await createViewerHarness(t, {savedFilters: {minWidth: 1700,minHeight: 0,hideSvg:true,hideGif:true}});
 assert.equal(h.el('min-width').value,'1700');
 assert.equal(h.el('filter-svg').checked,true);
 assert.equal(h.el('zip-numbering').checked, true);
 assert.equal(h.cards.filter(c => c.style.display !== 'none').length,1);
});

test('連番は設定を保存した時点のオン・オフを次の一覧で復元する', async t => {
 const first = await createViewerHarness(t, { savedFilters: { zipNumbering: 'false' } });
 const numbering = first.el('zip-numbering');
 assert.equal(numbering.checked, true);
 numbering.click();
 first.el('save-filters').click();
 numbering.click(); // 保存中に変更しても、保存ボタンを押した時点の値を記録する。
 await tick();
 const saved = await first.window.chrome.storage.local.get('filterSettings');
 assert.equal(saved.filterSettings.zipNumbering, false);

 const second = await createViewerHarness(t, { savedFilters: saved.filterSettings });
 assert.equal(second.el('zip-numbering').checked, false);
 second.el('zip-numbering').click();
 await tick();
 const beforeSave = await second.window.chrome.storage.local.get('filterSettings');
 assert.equal(beforeSave.filterSettings.zipNumbering, false);
 second.el('save-filters').click();
 await tick();
 const updated = await second.window.chrome.storage.local.get('filterSettings');
 assert.equal(updated.filterSettings.zipNumbering, true);
 const third = await createViewerHarness(t, { savedFilters: updated.filterSettings });
 assert.equal(third.el('zip-numbering').checked, true);
});
test('不正な保存値は初期値に戻す', async t => {
 const h = await createViewerHarness(t, {savedFilters: {minWidth:-1,minHeight:0,hideSvg:true,hideGif:true}});
 assert.equal(h.el('min-width').value,'400');
 assert.equal(h.el('filter-svg').checked,false);
});

test('保存通知は3秒で消え、再保存でタイマーを更新する', async t => {
 const h = await createViewerHarness(t, {images: []});
 h.el('save-filters').click(); await tick();
 assert.equal(h.timerCount(),1);
 h.el('save-filters').click(); await tick();
 assert.equal(h.timerCount(),1);
 assert.equal(h.el('save-filter-status').textContent,'Settings saved');
 assert.equal(h.el('save-filter-status').dataset.result,'success');
 await h.expireSettingsNotice();
 assert.equal(h.el('save-filter-status').textContent,'');
 h.el('locale-select')?.dispatchEvent(new h.window.Event('change'));
 assert.equal(h.el('save-filter-status').textContent,'');
});

for (const failed of [false, true]) {
 test('継続収集の切り替え中は設定保存を無効にし、' + (failed ? '失敗後' : '成功後') + 'に再開する', async t => {
  const h = await createViewerHarness(t, {
   images: [],
   collectionState: { enabled: false, reason: 'off' },
   savedFilters: { zipNumbering: true, continuousCollection: false },
  });
  const pending = Promise.withResolvers();
  h.window.chrome.runtime.sendMessage = () => pending.promise;
  const save = h.el('save-filters');
  const storage = h.window.chrome.storage.local;
  h.el('zip-numbering').click();
  h.el('collection-toggle').click();
  assert.equal(save.disabled, true);
  await h.collectionUpdate([]);
  assert.equal(save.disabled, true);
  save.click();
  assert.equal((await storage.get()).filterSettings.zipNumbering, true);
  if (failed) pending.reject(new Error('source unavailable'));
  else pending.resolve({ enabled: true });
  await h.settle();
  assert.equal(save.disabled, false);
  save.click();
  await h.settle();
  const { filterSettings } = await storage.get();
  assert.equal(filterSettings.zipNumbering, false);
  assert.equal(filterSettings.continuousCollection, !failed);
 });
}

for (const first of ['save', 'toggle']) {
 test('設定保存と継続収集の切り替えが重なると両方の完了まで保存できない: ' + first, async t => {
  const h = await createViewerHarness(t, { images: [], collectionState: { enabled: true } });
  const save = h.el('save-filters');
  const saving = Promise.withResolvers();
  const toggling = Promise.withResolvers();
  h.window.chrome.storage.local.set = () => saving.promise;
  h.window.chrome.runtime.sendMessage = () => toggling.promise;
  save.click();
  h.el('collection-toggle').click();
  if (first === 'save') saving.resolve();
  else toggling.resolve({ enabled: false, reason: 'off' });
  await h.settle();
  assert.equal(save.disabled, true);
  if (first === 'save') toggling.resolve({ enabled: false, reason: 'off' });
  else saving.resolve();
  await h.settle();
  assert.equal(save.disabled, false);
 });
}

for(const enabled of [true,false]) test('継続収集の現在のON/OFFを明示保存する: '+enabled,async t=>{
 const h=await createViewerHarness(t,{images:[],collectionState:{enabled, reason: enabled ? undefined : "off"}});
 h.el('save-filters').click(); await tick();
 const {filterSettings}=await h.window.chrome.storage.local.get('filterSettings');
 assert.equal(filterSettings.continuousCollection,enabled);
 await h.collectionUpdate([],{enabled:false,reason:'source'});
 assert.equal((await h.window.chrome.storage.local.get('filterSettings')).filterSettings.continuousCollection,enabled);
 assert.ok(h.el('collection-toggle').closest('.filters'));
});

for (const reason of ['source', 'limit', 'error', 'other']) {
 test('自動停止後にサイズを保存しても別一覧で保存したONを維持する: ' + reason, async t => {
  const h = await createViewerHarness(t, {
   collectionState: {enabled: false, reason},
   savedFilters: {minWidth: 400, minHeight: 400, hideSvg: false, hideGif: false, continuousCollection: false},
  });
  // 起動後、別の一覧からONが保存された状況も再現する。
  await h.window.chrome.storage.local.set({filterSettings: {continuousCollection: true}});
  h.el('min-width').value = '250';
  h.el('apply-size-filter').click();
  h.el('save-filters').click();
  await tick();
  const {filterSettings} = await h.window.chrome.storage.local.get('filterSettings');
  assert.equal(filterSettings.continuousCollection, true);
  assert.equal(filterSettings.minWidth, 250);
 });
}
test('明示的なOFFを保存すると保存済みONを上書きする', async t => {
 const h = await createViewerHarness(t, {
  collectionState: {enabled: false, reason: 'off'},
  savedFilters: {continuousCollection: true},
 });
 h.el('save-filters').click();
 await tick();
 assert.equal((await h.window.chrome.storage.local.get('filterSettings')).filterSettings.continuousCollection, false);
});

for (const saved of [true, false]) test('理由のない停止状態では保存済み設定を維持する: ' + saved, async t => {
 const h = await createViewerHarness(t, {
  collectionState: {enabled: false},
  savedFilters: {continuousCollection: saved},
 });
 h.el('save-filters').click();
 await tick();
 assert.equal((await h.window.chrome.storage.local.get('filterSettings')).filterSettings.continuousCollection, saved);
});
