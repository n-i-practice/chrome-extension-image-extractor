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
