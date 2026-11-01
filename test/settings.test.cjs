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
 assert.equal(h.cards.filter(c => c.style.display !== 'none').length,1);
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
