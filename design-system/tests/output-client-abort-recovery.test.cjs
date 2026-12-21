const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync(__dirname+'/../output-client.js','utf8');
const id='a'.repeat(32),origin='https://test.skola.eduvize.cz';
function client(fetcher,extra={}){
 const root={location:{origin},URL,URLSearchParams,AbortController,structuredClone,setTimeout,clearTimeout,fetch:fetcher,...extra};
 root.parent=extra.parent||root;
 vm.createContext(root);vm.runInContext(source,root);
 return {root,api:root.EduvizeOutputClient.create({origin,fetch:fetcher})};
}
const reply=()=>({ok:true,json:async()=>({id})});

test('slow parent warm promise does not block a live network request',async()=>{
 let fetched=false;
 const parent={location:{origin},EduvizeOutputClient:{sharedValue:()=>new Promise(()=>{})}};
 parent.parent=parent;
 const {root,api}=client(async(_url,{signal})=>{fetched=true;assert.equal(signal.aborted,false);return reply();},{parent});
 assert.deepEqual(await api.getPublicOutput(id),{id});
 assert.equal(fetched,true);
 assert.equal((await root.EduvizeOutputClient.sharedValue('/api/public/v1/outputs/'+id)).id,id);
});

test('cancelled request never starts fetch and yields a typed error',async()=>{
 let fetched=false;
 const signal=new AbortController();signal.abort();
 const {root}=client(async()=>{fetched=true;return reply();});
 const api=root.EduvizeOutputClient.create({origin,signal:signal.signal});
 await assert.rejects(api.getPublicOutput(id),error=>error.code==='REQUEST_ABORTED');
 assert.equal(fetched,false);
});

test('fetch abort is reported as a typed timeout',async()=>{
 const timers=new Map();let next=1;
 const {root}=client(()=>{}, {setTimeout(fn,delay){const key=next++;timers.set(key,{fn,delay});return key;},clearTimeout(key){timers.delete(key);}});
 const api=root.EduvizeOutputClient.create({origin,fetch:(_url,{signal})=>new Promise((_,reject)=>signal.addEventListener('abort',()=>reject(signal.reason),{once:true}))});
 const pending=api.getPublicOutput(id,{fresh:true});
 await Promise.resolve();
 const deadline=[...timers.values()].find(item=>item.delay===12000);
 assert.ok(deadline);deadline.fn();
 await assert.rejects(pending,error=>error.code==='REQUEST_TIMEOUT'&&error.status===504);
});
