const test=require('node:test');const assert=require('node:assert/strict');
const {JSDOM}=require('jsdom');const {buildSync}=require('esbuild');
const {setImmediate:tick}=require('node:timers/promises');
const code=buildSync({entryPoints:['src/content/content.ts'],bundle:true,write:false,format:'iife'}).outputFiles[0].text;
test('DOM監視はON中だけ追加・属性変更を拾い、OFFでタイマーと監視を解除する',async t=>{
 const dom=new JSDOM('<img src="/first.jpg">',{url:'https://example.test/',runScripts:'outside-only'});t.after(()=>dom.window.close());
 const w=dom.window;let listener;const messages=[];const timers=new Map();let seq=0;let now=0;w.performance.now=()=>now;
 w.setTimeout=(fn,ms)=>{timers.set(++seq,{fn,ms});return seq;};w.clearTimeout=id=>timers.delete(id);
 w.getComputedStyle=()=>({backgroundImage:'none'});
 w.chrome={runtime:{onMessage:{addListener:fn=>listener=fn},sendMessage:async m=>{messages.push(m);return {enabled:true};}}};
 w.eval(code);assert.equal(messages.length,1);
 const img=w.document.createElement('img');img.src='/second.jpg';w.document.body.append(img);await tick();assert.equal(timers.size,0);
 listener({type:'collection-start',sessionId:'s',token:'one',known:['https://example.test/first.jpg']},{},()=>{});
 async function flush(){await tick();for(const [id,timer]of [...timers])if(timer.ms<10000){timers.delete(id);now+=timer.ms;timer.fn();}await tick();}
 await flush();assert.deepEqual(Array.from(messages.at(-1).payload),['https://example.test/second.jpg']);
 img.src='/third.jpg';await tick();assert.ok([...timers.values()].some(timer=>timer.ms>=1000));await flush();assert.deepEqual(Array.from(messages.at(-1).payload),['https://example.test/third.jpg']);
 listener({type:'collection-stop',token:'one'},{},()=>{});const count=messages.length;
 img.src='/fourth.jpg';await flush();assert.equal(messages.length,count);assert.equal(timers.size,0);
 listener({type:'collection-start',sessionId:'s',token:'two',known:[]},{},()=>{});
 w.dispatchEvent(new w.Event('pagehide'));
 await tick();
 assert.equal(timers.size, 0);
 assert.equal(messages.at(-1).type, 'collection-source-left');
 assert.equal(messages.at(-1).token, 'two');

});
