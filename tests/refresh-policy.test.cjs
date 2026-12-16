const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../design-system/output-runtime.js'),'utf8');
const block=source.slice(source.indexOf(' const refreshPolicy='),source.indexOf(' const pageTiming='));

test('global policy changes a running application timer and keeps a safe fallback',async()=>{
  let now=60000,nextId=0,intervals={news:900},reads=0;
  const timers=new Map();
  const root={document:{hidden:false},fetch:async()=>{reads++;return {ok:true,json:async()=>({intervals})}},setInterval:(fn,delay)=>{const id=++nextId;timers.set(id,{fn,delay});return id},clearInterval:id=>timers.delete(id)};
  vm.runInNewContext('(function(root){'+block+'})(root)',{root,Date:{now:()=>now},Number,Promise,Object,Set});
  await root.EduvizeRefreshPolicy.load();
  assert.equal(root.EduvizeRefreshPolicy.ms('news',60000),900000);
  assert.equal(root.EduvizeRefreshPolicy.ms('unknown',60000),60000);
  const stop=root.EduvizeRefreshPolicy.every('news',()=>{},60000);
  assert.equal([...timers.values()].filter(item=>item.delay===900000).length,1);
  intervals={news:300};now+=60001;await root.EduvizeRefreshPolicy.load();
  assert.equal([...timers.values()].filter(item=>item.delay===300000).length,1);
  assert.equal(reads,2);
  stop();
  assert.equal([...timers.values()].filter(item=>item.delay===300000).length,0);
});
