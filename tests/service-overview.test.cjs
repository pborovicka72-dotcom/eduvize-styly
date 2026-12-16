const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');

const script=fs.readFileSync(require('node:path').join(__dirname,'../design-system/service-overview.js'),'utf8');
function node(){return {hidden:false,disabled:false,dataset:{},children:[],handlers:{},textContent:'',append(...parts){this.children.push(...parts)},setAttribute(){},replaceChildren(...parts){this.children=parts},addEventListener(name,handler){this.handlers[name]=handler}};}
async function show(status,response){
  const nodes=Object.fromEntries(['service-access','service-content','service-school','service-rows','service-refresh'].map(id=>[id,node()]));
  let requests=0;const calls=[];
  const auth={ready:Promise.resolve(),status:()=>status,getToken:()=>status?.connected?'token':''};
  const context={window:{EduvizeAdminAuth:auth,addEventListener(){}},document:{getElementById:id=>nodes[id],createElement:()=>node()},fetch:async(url,options)=>{requests++;calls.push({url,options});return {ok:true,json:async()=>response||{refreshMinutes:15,connected:true}}},AbortSignal,Intl,Date,Map,Promise};
  vm.runInNewContext(script,context);
  await new Promise(resolve=>setImmediate(resolve));
  return {nodes,requests,calls};
}
test('school administrator cannot see service settings or request school status',async()=>{
  const {nodes,requests}=await show({connected:true,schoolId:'school',scopes:['configurations'],support:false});
  assert.equal(nodes['service-content'].hidden,true);
  assert.equal(requests,0);
});
test('Eduvize operator sees verified rules; support session reads selected school interval',async()=>{
  const operator=await show({connected:true,schoolId:'',scopes:['styles'],support:false});
  assert.equal(operator.nodes['service-content'].hidden,false);
  assert.equal(operator.requests,0);
  const support=await show({connected:true,schoolId:'school',scopes:['styles','configurations'],support:true},{refreshMinutes:30,connected:true});
  assert.equal(support.nodes['service-content'].hidden,false);
  assert.equal(support.requests,1);
  const schoolRow=support.nodes['service-rows'].children[1];
  assert.equal(schoolRow.children[2].textContent,'1× za 30 minut');
  assert.equal(schoolRow.children.length,4);
});

test('school systems interval saves through the existing administration API',async()=>{
  const support=await show({connected:true,schoolId:'school',scopes:['styles','configurations'],support:true},{refreshMinutes:15,connected:true});
  const setting=support.nodes['service-rows'].children[1].children[3];
  const select=setting.children[0].children[0],save=setting.children[1],message=setting.children[2];
  select.value='30';select.handlers.change();
  assert.equal(save.disabled,false);
  await save.handlers.click();
  assert.equal(support.calls[1].url,'/skolni-systemy/api/admin/refresh-interval');
  assert.equal(support.calls[1].options.method,'POST');
  assert.equal(support.calls[1].options.body,JSON.stringify({minutes:30}));
  assert.equal(message.textContent,'Uloženo.');
});
