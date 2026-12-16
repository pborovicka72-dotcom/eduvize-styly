const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const fullSource=fs.readFileSync(path.join(__dirname,'../design-system/admin-navigation.js'),'utf8');
const source=fullSource.slice(fullSource.indexOf('/* Shared profile and operator navigation'));

async function navigation(status){
  const keys=['prehled','aplikace','odkazy','school','my-account','skoly','obrazovky','licence','servis','style-editor=operator'];
  const links=keys.map(key=>({href:'https://test.skola.eduvize.cz/eduvize-styly/aplikace.html#'+key,hidden:false,getAttribute(){return this.href}}));
  for(const key of ['skoly','obrazovky','licence','style-editor=operator','servis'])links[keys.indexOf(key)].hidden=true;
  const nav={links,querySelectorAll:()=>nav.links,append(...next){nav.links=next}};
  const accountLabel={textContent:'Účet a licence'};
  const document={readyState:'complete',getElementById:()=>null,querySelector:()=>null,querySelectorAll(selector){
    if(selector==='[data-operator-nav],[data-operator-entry]')return keys.filter(key=>['skoly','obrazovky','licence','style-editor=operator'].includes(key)).map(key=>links[keys.indexOf(key)]);
    if(selector==='[data-operator-service-nav]')return [links[keys.indexOf('servis')]];
    if(selector==='[data-school-nav]')return keys.filter(key=>['aplikace','odkazy','school'].includes(key)).map(key=>links[keys.indexOf(key)]);
    if(selector==='[data-account-nav-label]')return [accountLabel];
    if(selector==='.workflow-nav')return [nav];
    return [];
  }};
  const window={EduvizeAdminAuth:{status:()=>status,cachedStatus:()=>null,ready:Promise.resolve()},addEventListener(){}};
  vm.runInNewContext(source,{window,document,URL,location:new URL('https://test.skola.eduvize.cz/eduvize-styly/aplikace.html'),Promise});
  await new Promise(resolve=>setImmediate(resolve));
  return {visible:nav.links.filter(link=>!link.hidden).map(link=>new URL(link.href).hash.slice(1)),accountLabel:accountLabel.textContent};
}
test('operator menu preserves all existing school tasks and labels',async()=>{
  const value=await navigation({connected:true,schoolId:'',support:false,scopes:['styles']});
  assert.deepEqual(value.visible,['prehled','skoly','obrazovky','licence','servis','style-editor=operator','aplikace','odkazy','school','my-account']);
  assert.equal(value.accountLabel,'Účet a licence');
});
test('school support menu keeps service information beside school tasks',async()=>{
  const value=await navigation({connected:true,schoolId:'a'.repeat(32),support:true,scopes:['styles','configurations']});
  assert.deepEqual(value.visible,['prehled','aplikace','odkazy','school','my-account','servis']);
  assert.equal(value.accountLabel,'Účet a licence');
});
