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

test('SPAのloading/completeでも同じdocumentならONと配信トークンを保持する', async () => {
 const {h, id, toggle, batch} = await setup();
 const state = await toggle(true);
 h.sameDocumentNavigation(10000);
 await h.settle();
 assert.equal(h.snapshot()['collection:' + id].enabled, true);
 assert.equal(h.snapshot()['collection:' + id].token, state.token);
 assert.ok(h.documentChecks().some(target => target.tabId === 10000 && target.frameIds[0] === 0));
 await batch(state.token, [b]);
 assert.deepEqual(h.snapshot()['images:' + id], [a, b]);
});

test('実移動の開始時に旧documentが残っていても完了時に停止する', async () => {
 const {h, id, toggle} = await setup();
 await toggle(true);
 h.beginNavigation(10000);
 await h.settle();
 assert.equal(h.snapshot()['collection:' + id].enabled, true);
 h.finishNavigation(10000);
 await h.settle();
 assert.equal(h.snapshot()['collection:' + id].reason, 'source');
});

test('元documentのpagehide通知は停止し、古い・別documentの通知は無視する', async () => {
 const {h, id, toggle} = await setup();
 const old = await toggle(true);
 const current = await toggle(true);
 const leave = token => ({type: 'collection-source-left', sessionId: id, token});
 await h.request(leave(old.token), {tab: {id: 10000}, documentId: 'doc1'});
 await h.request(leave(current.token), {tab: {id: 10000}, documentId: 'other'});
 assert.equal(h.snapshot()['collection:' + id].enabled, true);
 await h.request(leave(current.token), {tab: {id: 10000}, documentId: 'doc1'});
 assert.equal(h.snapshot()['collection:' + id].reason, 'source');
});
for (const enabled of [false, true]) {
 for (const navigation of ['sameDocumentNavigation', 'navigate']) {
  test(`元タブ遷移で画像・参照・保存設定を保つ: ${enabled ? 'ON' : 'OFF'} / ${navigation}`, async () => {
   const saved = {continuousCollection: true, minWidth: 700};
   const {h, id, tab, toggle} = await setup([a, b], saved);
   if (enabled) await toggle(true);
   else {await toggle(true); await toggle(false);}
   const before = h.snapshot();
   h[navigation](10000);
   await h.settle();
   const after = h.snapshot();
   assert.deepEqual(after['images:' + id], before['images:' + id]);
   assert.deepEqual(after['viewerRefs:' + id], [tab.id]);
   if (navigation === 'sameDocumentNavigation') {
    assert.deepEqual(after['collection:' + id], before['collection:' + id]);
   } else {
    assert.equal(after['collection:' + id].reason, 'source');
    assert.equal(after['collection:' + id].enabled, false);
   }
   h.closeTabs([tab.id]);
   await h.settle();
   assert.equal(h.snapshot()['images:' + id], undefined);
   assert.deepEqual(saved, {continuousCollection: true, minWidth: 700});
  });
 }
}

test('元ページの確認権限が失われても停止し、他のViewerの操作を妨げない', async () => {
 const {h, id, toggle} = await setup();
 await toggle(false);
 h.failNext('script.document');
 h.beginNavigation(10000);
 await h.settle();
 assert.equal(h.snapshot()['collection:' + id].reason, 'source');
 assert.equal((await toggle(true)).enabled, false);
 assert.deepEqual(h.snapshot()['images:' + id], [a]);
});

test('移動後に遅れて届いたOFFで、元ページ終了の状態を上書きしない', async () => {
 const {h, toggle} = await setup();
 await toggle(true);
 h.navigate(10000);
 assert.equal((await toggle(false)).reason, 'source');
 assert.equal((await toggle(true)).reason, 'source');
});

test('Viewer再読み込みと別ページへの移動を区別し、最後の参照だけで停止する', async () => {
 const {h, id, tab, toggle} = await setup();
 await toggle(true);
 const copy = h.duplicate(tab);
 h.viewerOpened(copy);
 await h.settle();
 h.changeViewerPage(tab.id, tab.url);
 await h.settle();
 assert.deepEqual(h.snapshot()['viewerRefs:' + id], [tab.id, copy.id]);
 h.changeViewerPage(copy.id, undefined); // 権限のない遷移先のURLは取得できない。
 await h.settle();
 assert.deepEqual(h.snapshot()['viewerRefs:' + id], [tab.id]);
 assert.equal(h.snapshot()['collection:' + id].enabled, true);
 h.changeViewerPage(tab.id, 'https://example.test/other');
 await h.settle();
 assert.equal(h.snapshot()['images:' + id], undefined);
 assert.equal(h.snapshot()['collection:' + id], undefined);
 assert.ok(h.sent().some(item => item.message.type === 'collection-stop'));
});

test('タブIDの置換で新タブに収集を引き継がず、最後のViewerの置換で一覧を削除する', async () => {
 const {h, id, tab, toggle} = await setup();
 await toggle(true);
 h.replaceTab(10000);
 await h.settle();
 assert.equal(h.snapshot()['collection:' + id].reason, 'source');
 assert.deepEqual(h.snapshot()['images:' + id], [a]);
 h.replaceTab(tab.id);
 await h.settle();
 assert.deepEqual(h.snapshot(), {});
});
