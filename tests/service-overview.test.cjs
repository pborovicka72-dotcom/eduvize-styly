const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');

const script=fs.readFileSync(require('node:path').join(__dirname,'../design-system/service-overview.js'),'utf8');
function node(){return {hidden:false,disabled:false,dataset:{},children:[],textContent:'',append(...parts){this.children.push(...parts)},replaceChildren(...parts){this.children=parts},addEventListener(){}};}
async function show(status,response){
  const nodes=Object.fromEntries(['service-access','service-content','service-school','service-rows','service-refresh'].map(id=>[id,node()]));
  let requests=0;
  const auth={ready:Promise.resolve(),status:()=>status,getToken:()=>status?.connected?'token':''};
  const context={window:{EduvizeAdminAuth:auth,addEventListener(){}},document:{getElementById:id=>nodes[id],createElement:()=>node()},fetch:async()=>{requests++;return {ok:true,json:async()=>response||{refreshMinutes:15}}},AbortSignal,Intl,Date,Map,Promise};
  vm.runInNewContext(script,context);
  await new Promise(resolve=>setImmediate(resolve));
  return {nodes,requests};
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
  const support=await show({connected:true,schoolId:'school',scopes:['styles'],support:true},{refreshMinutes:30});
  assert.equal(support.nodes['service-content'].hidden,false);
  assert.equal(support.requests,1);
  const schoolRow=support.nodes['service-rows'].children[1];
  assert.equal(schoolRow.children[2].textContent,'1× za 30 minut');
});
