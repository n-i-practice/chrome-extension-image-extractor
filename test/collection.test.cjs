const test = require('node:test');
const assert = require('node:assert/strict');
const {createBackgroundHarness} = require('./helpers/background-harness.cjs');
const a='https://example.test/a.jpg', b='https://example.test/b.jpg';
async function setup(images=[a], savedFilters) {
 const h=createBackgroundHarness({savedFilters});
 const source={tab:{id:10000},documentId:'doc1'};
 h.extract(images,source);
 await h.settle();
 const tab=h.created()[0];
 const id=new URL(tab.url).searchParams.get('id');
 const viewer={tab,url:tab.url};
 const toggle=enabled=>h.request({type:'collection-toggle',sessionId:id,enabled},viewer);
 const batch=(token,payload)=>h.request({type:'collection-batch',sessionId:id,token,payload},source);
 return {h,id,tab,toggle,batch};
}
test('ONで追記、重複排除、OFF後の古い配信拒否、再開とworker再起動',async()=>{
 const {h,id,toggle,batch}=await setup();
 assert.equal(h.snapshot()['collection:'+id].enabled,false);
 const on=await toggle(true);
 assert.equal(on.enabled,true);
 await batch(on.token,[a,b]);
 assert.deepEqual(h.snapshot()['images:'+id],[a,b]);
 await toggle(false);
 await batch(on.token,['https://example.test/c.jpg']);
 assert.deepEqual(h.snapshot()['images:'+id],[a,b]);
 const restart=await toggle(true);
 assert.notEqual(restart.token,on.token);
 await h.restartWorker();
 await batch(restart.token,['https://example.test/d.jpg']);
 assert.equal(h.snapshot()['images:'+id].length,3);
});
test('複製が残れば継続し、最後のViewerを閉じれば停止・削除する',async()=>{
 const {h,id,tab,toggle}=await setup();
 await toggle(true);
 const copy=h.duplicate(tab);
 h.viewerOpened(copy);
 await h.settle();
 h.closeTabs([tab.id]);
 await h.settle();
 assert.equal(h.snapshot()['collection:'+id].enabled,true);
 h.closeTabs([copy.id]);
 await h.settle();
 assert.equal(h.snapshot()['collection:'+id],undefined);
 assert.ok(h.sent().some(x=>x.message.type==='collection-stop'));
});
for(const method of ['navigate','close']) test('元ページの'+method+'で停止する',async()=>{
 const {h,id,toggle}=await setup();
 await toggle(true);
 if(method==='navigate') h.navigate(10000); else h.closeTabs([10000]);
 await h.settle();
 assert.equal(h.snapshot()['collection:'+id].reason,'source');
 assert.equal((await toggle(true)).enabled,false);
});
test('1500件で停止し超過分を保存しない',async()=>{
 const {h,id,toggle,batch}=await setup(Array.from({length:1499},(_,i)=>`https://example.test/${i}.jpg`));
 const on=await toggle(true);
 await batch(on.token,[a,b]);
 assert.equal(h.snapshot()['images:'+id].length,1500);
 assert.equal(h.snapshot()['collection:'+id].reason,'limit');
});
test('追記保存の失敗では既存一覧を保持して停止する',async()=>{
 const {h,id,toggle,batch}=await setup();
 const on=await toggle(true);
 h.failNext('images.save');
 await batch(on.token,[b]);
 assert.deepEqual(h.snapshot()['images:'+id],[a]);
 assert.equal(h.snapshot()['collection:'+id].reason,'error');
});
test('別の送信元・古いdocumentからは追記できない',async()=>{
 const {h,id,toggle}=await setup();const on=await toggle(true);
 await h.request({type:'collection-batch',sessionId:id,token:on.token,payload:[b]}, {tab:{id:10000},documentId:'old'});
 assert.deepEqual(h.snapshot()['images:'+id],[a]);
});

for (const saved of [undefined, false, true, "true"]) test('保存済み継続収集の初期化: '+saved, async()=>{
 const {h,id,tab,toggle}=await setup([a],{continuousCollection:saved});
 const init=()=>h.request({type:'collection-init',sessionId:id},{tab,url:tab.url});
 assert.equal((await init()).enabled,saved===true);
 if(saved===true) {
   const token=h.snapshot()['collection:'+id].token;
   await init();
 assert.equal(h.snapshot()['collection:'+id].token,token);
   await toggle(false);
 await init();
   assert.equal(h.snapshot()['collection:'+id].enabled,false);
   const next=await setup([a],{continuousCollection:true});
   next.h.navigate(10000);
 await next.h.settle();
   const result=await next.h.request({type:'collection-init',sessionId:next.id},{tab:next.tab,url:next.tab.url});
   assert.equal(result.enabled,false);
 }
});

test('未開始や停止済みの一覧では元ページに停止通知を送らない', async () => {
 const {h, id, tab, toggle} = await setup();
 await h.request({type: 'collection-init', sessionId: id}, {tab, url: tab.url});
 await toggle(false);
 assert.equal(h.sent().filter(item => item.message.type === 'collection-stop').length, 0);
 await toggle(true);
 await toggle(false);
 await toggle(false);
 assert.equal(h.sent().filter(item => item.message.type === 'collection-stop').length, 1);
});
