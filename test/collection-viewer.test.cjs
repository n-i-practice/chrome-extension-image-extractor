const test=require('node:test');const assert=require('node:assert/strict');
const {createViewerHarness,IMAGES}=require('./helpers/viewer-harness.cjs');
test('一覧の追記はフィルターと拡大画像を維持し、重複カードを作らない',async t=>{
 const h=await createViewerHarness(t,{collectionState:{enabled:true}});
 h.open(0);const src=h.img.src;
 await h.collectionUpdate([...IMAGES.map(x=>x.src),'https://example.test/new.jpg']);
 assert.equal(h.cards.length,4);assert.equal(h.img.src,src);
 assert.equal(h.el('min-width').value,'400');assert.equal(h.el('collection-toggle').checked,true);
 await h.collectionUpdate([...IMAGES.map(x=>x.src),'https://example.test/new.jpg'],{enabled:false,reason:'off'});
 assert.equal(h.cards.length,4);assert.equal(h.el('collection-toggle').checked,false);
});

test('参照登録の送信に失敗しても一覧を表示し、継続収集は無効にする', async t => {
 const h = await createViewerHarness(t, {
  registrationFails: true,
  collectionState: {enabled: true},
  savedFilters: {continuousCollection: true},
 });
 assert.equal(h.cards.length, 3);
 assert.equal(h.el('collection-toggle').disabled, true);
 assert.equal(h.sent.some(message => message.type === 'collection-init'), false);
 h.open(0);
 assert.ok(h.img.src.includes('large-a.png'));
});
const sourceUrls = IMAGES.map(image => image.src);
for (const enabled of [false, true]) {
 for (const view of ['grid', 'zoom', 'original']) {
  test(`元ページ終了の状態通知で一覧操作を壊さない: ${enabled ? 'ON' : 'OFF'} / ${view}`, async t => {
   const h = await createViewerHarness(t, {collectionState: {enabled, reason: enabled ? undefined : 'off'}});
   h.el('min-width').value = '1000';
   h.el('apply-size-filter').click();
   h.el('min-width').value = '999'; // 未適用入力も状態通知で消えない。
   if (view !== 'grid') h.open(0);
   if (view === 'original') {h.imageClick(); h.drag(40, 30);}
   const before = {
    src: h.img.getAttribute('src'), left: h.img.style.left, top: h.img.style.top,
    original: h.img.classList.contains('original'), hidden: h.el('modal').classList.contains('hidden'),
   };
   await h.collectionUpdate(sourceUrls, {enabled: false, reason: 'source'});
   assert.equal(h.cards.length, 3);
   assert.equal(h.cards.filter(card => card.style.display !== 'none').length, 2);
   assert.equal(h.el('min-width').value, '999');
   assert.equal(h.el('collection-toggle').checked, false);
   assert.equal(h.el('collection-toggle').disabled, true);
   assert.deepEqual({
    src: h.img.getAttribute('src'), left: h.img.style.left, top: h.img.style.top,
    original: h.img.classList.contains('original'), hidden: h.el('modal').classList.contains('hidden'),
   }, before);
   if (view === 'grid') h.open(0);
   h.key('ArrowRight'); h.loadModal();
   assert.equal(h.img.src, IMAGES[1].src);
   h.key('ArrowLeft'); h.loadModal();
   assert.equal(h.img.src, IMAGES[0].src);
   h.key('Escape');
   assert.ok(h.el('modal').classList.contains('hidden'));
   h.el('min-width').value = '0'; h.el('apply-size-filter').click();
   assert.equal(h.cards.filter(card => card.style.display !== 'none').length, 3);
   h.open(2);
   assert.equal(h.img.src, IMAGES[2].src);
  });
 }
}
