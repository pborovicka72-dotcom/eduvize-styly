const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const origin='https://test.skola.eduvize.cz',id='a'.repeat(32);
async function run(source=fs.readFileSync('design-system/output-runtime.js','utf8')){
 const colors=Object.fromEntries(['background','text','muted','surface','primary','primaryText','secondary','secondaryText','accent','border'].map(k=>[k,'#112233']));
 async function setup({throwOnClear=false}={}){
  let failure=null,now=0,clientSignal;const calls=[],signals=[],clears=[],errors=[],intervals=new Set();
  const snapshot={schemaVersion:1,id,appId:'day-progress',publishedRevision:1,presentation:{mode:'web',geometry:null,interaction:'display'},theme:{mode:'profile-active',url:'/api/public/v1/outputs/'+id+'/theme',refreshSeconds:60}};
  const env={location:{origin,href:origin+'/published.html?edu-output='+id},URL,URLSearchParams,AbortController,Date:{now:()=>now},innerWidth:1920,innerHeight:1080,setTimeout,clearTimeout,MutationObserver:class{observe(){}disconnect(){}},addEventListener(){},removeEventListener(){},requestAnimationFrame:f=>{f();return 1},cancelAnimationFrame(){},
   setInterval:fn=>(intervals.add(fn),fn),clearInterval:fn=>intervals.delete(fn),
   document:{hidden:false,body:{},head:{append(){}},documentElement:{dataset:{},style:{setProperty(){}},hasAttribute(){return false},classList:{add(){},remove(){},toggle(){}}},querySelectorAll:()=>[],querySelector:()=>null,createElement:()=>({}),addEventListener(){},removeEventListener(){}},
   EduvizeSegmentProfile:{resolve:()=>({}),header:()=>({}),text:()=>({})},
   EduvizeOutputClient:{create:({signal})=>(clientSignal=signal,{
    getPublicOutput:async()=>{calls.push('snapshot');if(failure?.phase==='snapshot')throw failure.error;return snapshot;},
    getPublicTheme:async()=>{if(failure?.phase==='theme')throw failure.error;return {colors};}
   })}};
  vm.runInNewContext(source,env);
  const runtime=env.EduvizeOutputRuntime.start({appId:'day-progress',outputId:id,render:(_s,_m,{signal})=>signals.push(signal),clear:e=>{clears.push(e);if(throwOnClear)throw Error('clear failed');},onError:e=>errors.push(e)});
  await new Promise(resolve=>setImmediate(resolve));
  return {runtime,signals,clears,errors,intervals,clientSignal,calls,fail:(phase,error=Error('Temporary outage'))=>failure={phase,error},recover:()=>failure=null,advance:ms=>now+=ms};
 }
 // A short outage keeps a previously verified publication visible.
 for(const phase of ['snapshot','theme']){
  const s=await setup();assert.equal(s.signals.length,1);
  await s.runtime.refresh();assert.equal(s.signals.length,1,'healthy unchanged revision must not rerender');
  s.fail(phase);await s.runtime.refresh();assert.equal(s.signals[0].aborted,false);assert.equal(s.clears.length,0,'retain short-lived verified content');assert.equal(s.errors.length,1);
  s.recover();await s.runtime.refresh();assert.equal(s.signals.length,1,'same revision retains the verified renderer');
  await s.runtime.refresh();assert.equal(s.signals.length,1,'do not accumulate duplicate pollers');
  s.runtime.stop();assert.ok(s.signals[0].aborted);assert.equal(s.intervals.size,0);
 }
 const aged=await setup();aged.advance(300001);aged.fail('snapshot');await aged.runtime.refresh();assert.equal(aged.clears.length,1);assert.ok(aged.signals[0].aborted);
 aged.recover();await aged.runtime.refresh();assert.equal(aged.signals.length,2);aged.runtime.stop();
 for(const status of [401,403,404,410]){
  const s=await setup();s.fail('snapshot',Object.assign(Error('Denied'),{status}));await s.runtime.refresh();
  assert.equal(s.clears.length,1);assert.ok(s.signals[0].aborted);assert.equal(s.intervals.size,0);
  s.recover();await s.runtime.refresh();assert.equal(s.signals.length,1,'terminal denial must not revive playback');
 }
 const throwing=await setup({throwOnClear:true});throwing.fail('snapshot',Object.assign(Error('Denied'),{status:401}));
 await assert.rejects(throwing.runtime.refresh(),/clear failed/);assert.ok(throwing.clientSignal.aborted);assert.ok(throwing.signals[0].aborted);assert.equal(throwing.intervals.size,0);
 const callsAfterDenial=throwing.calls.length;throwing.recover();await throwing.runtime.refresh();assert.equal(throwing.calls.length,callsAfterDenial,'throwing clear must not leave future polling active');
 const stopped=await setup();stopped.fail('snapshot');await stopped.runtime.refresh();stopped.runtime.stop();stopped.recover();await stopped.runtime.refresh();assert.equal(stopped.signals.length,1);
 return 'Runtime recovery: short outages retain verified content, prolonged outage clears, terminal denial stops playback';
}
module.exports=run;
if(require.main===module)run().then(message=>console.log(message)).catch(error=>{console.error(error);process.exitCode=1;});
