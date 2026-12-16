const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');

const script=fs.readFileSync(require('node:path').join(__dirname,'../design-system/service-overview.js'),'utf8');
function node(){return {hidden:false,disabled:false,dataset:{},children:[],handlers:{},textContent:'',append(...parts){this.children.push(...parts)},setAttribute(){},replaceChildren(...parts){this.children=parts},addEventListener(name,handler){this.handlers[name]=handler}};}
const policy={intervals:{day:3600,'school-systems':900,news:900},choices:{day:[900,1800,3600],'school-systems':[300,900,1800],news:[300,900,1800]}};
async function show(status){
  const nodes=Object.fromEntries(['service-access','service-content','service-school','service-rows','service-refresh'].map(id=>[id,node()]));
  const calls=[];
  const auth={ready:Promise.resolve(),status:()=>status,getToken:()=>status?.connected?'token':''};
  const context={window:{EduvizeAdminAuth:auth,addEventListener(){}},document:{getElementById:id=>nodes[id],createElement:()=>node()},fetch:async(url,options)=>{calls.push({url,options});return {ok:true,json:async()=>policy}},AbortSignal,Promise};
  vm.runInNewContext(script,context);
  await new Promise(resolve=>setImmediate(resolve));
  return {nodes,calls};
}
test('school administrator and support session cannot change global intervals',async()=>{
  for(const status of [{connected:true,schoolId:'school',scopes:['configurations']},{connected:true,schoolId:'school',scopes:['styles','configurations'],support:true}]){
    const {nodes,calls}=await show(status);
    assert.equal(nodes['service-content'].hidden,true);
    assert.equal(calls.length,0);
  }
});
test('Eduvize operator sees each application interval and saves it globally',async()=>{
  const {nodes,calls}=await show({connected:true,schoolId:'',scopes:['styles'],support:false});
  assert.equal(nodes['service-content'].hidden,false);
  assert.equal(calls[0].url,'/api/design-system/refresh-intervals');
  const schoolRow=nodes['service-rows'].children[1];
  assert.equal(schoolRow.children[2].textContent,'1× za 15 min');
  const [select,save,message]=schoolRow.children[3].children;
  select.value='1800';select.handlers.change();
  assert.equal(save.disabled,false);
  await save.handlers.click();
  assert.equal(calls[1].url,'/api/design-system/refresh-intervals');
  assert.equal(calls[1].options.method,'PUT');
  assert.equal(calls[1].options.body,JSON.stringify({key:'school-systems',seconds:1800}));
  assert.equal(message.textContent,'Uloženo.');
  assert.equal(schoolRow.children[2].textContent,'1× za 30 min');
});
