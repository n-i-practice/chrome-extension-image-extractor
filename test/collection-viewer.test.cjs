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
