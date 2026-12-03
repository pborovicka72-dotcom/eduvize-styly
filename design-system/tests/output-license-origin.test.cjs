const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync(require('node:path').join(__dirname,'../output-modes.js'),'utf8');
const guard=source.slice(source.indexOf('/* Every output checks its school entitlement'));

async function check(app,active=true){
 const calls=[];
 const location=new URL('https://test.skola.eduvize.cz/view?edu-profile='+'a'.repeat(32)+'&provider=edupage');
 const root={location,setInterval(){return 1},setTimeout(){return 1},clearInterval(){},addEventListener(){},dispatchEvent(){}};
 const document={documentElement:{dataset:{kioskApp:app}},body:null,head:{append(){}},readyState:'loading',createElement(){return {}},addEventListener(){},querySelectorAll(){return []}};
 vm.runInNewContext(guard,{window:root,document,location,URL,URLSearchParams,AbortSignal,performance:{now:()=>0},CustomEvent:class{},fetch:async(url)=>{calls.push(String(url));return {ok:true,json:async()=>({active,serverTime:10,expiresAt:null})}}});
 await new Promise(resolve=>setImmediate(resolve));
 return {calls,status:root.EduvizeBroadcastLicense.status()};
}

test('legacy output verifies its app on the current school host',async()=>{
 for(const app of ['news','kiosk','school-systems']){
  const result=await check(app);
  const url=new URL(result.calls[0]);
  assert.equal(url.origin,'https://test.skola.eduvize.cz');
  assert.equal(url.pathname,'/api/public/broadcast-status');
  assert.equal(url.searchParams.get('profile'),'a'.repeat(32));
  assert.equal(url.searchParams.get('appId'),app);
  assert.equal(url.searchParams.get('provider'),app==='school-systems'?'edupage':null);
  assert.equal(result.status,'active');
 }
 assert.equal((await check('news',false)).status,'suspended');
});
