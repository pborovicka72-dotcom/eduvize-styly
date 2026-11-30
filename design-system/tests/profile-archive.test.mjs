import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source=fs.readFileSync(new URL('../configuration-profiles.js',import.meta.url),'utf8');
const managerSource=source.slice(source.indexOf('  async function manager('),source.indexOf('  async function picker('));
const currentId='a'.repeat(32),targetId='b'.repeat(32);

function fixture({check={},cancel=false,rejectDelete=false}={}){
  const nodes=[],calls=[],events=[],confirmations=[];
  const profiles=[{id:currentId,name:'Výchozí',revision:1},{id:targetId,name:'Vedlejší budova',revision:7}];
  let selected=currentId;
  function node(tag,text=''){
    const n={tag,textContent:text||'',dataset:{},children:[],value:'',classList:{add(){}},append(...values){this.children.push(...values);},prepend(...values){this.children.unshift(...values);},replaceChildren(...values){this.children=[...values];},after(){},querySelector(){return {after(){}};},querySelectorAll(){return [];},setAttribute(key,value){this[key]=value;}};
    nodes.push(n);return n;
  }
  const ui={select:node('select'),reload:node('button'),status:node('p')};
  const context={
    make:node,button:text=>node('button',text),controls:()=>ui,options:(select,_items,id)=>{select.value=id;},watchAuth(){},
    root:{EduvizeAdminAuth:{ready:Promise.resolve(),status:()=>({connected:true,profileId:selected}),selectProfile:async id=>{selected=id;}},dispatchEvent:event=>events.push(event)},
    Event:class{constructor(type){this.type=type;}},CustomEvent:class{constructor(type,options){this.type=type;this.detail=options.detail;}},
    Option:class{constructor(text,value){this.text=text;this.value=value;}},
    prompt:()=> 'Nový název',confirm:text=>{confirmations.push(text);return !cancel;},
    request:async(path='',options={})=>{
      calls.push({path,options});
      if(path==='')return {items:profiles.filter(profile=>!profile.deleted).map(profile=>({...profile}))};
      const id=path.split('/')[1],profile=profiles.find(item=>item.id===id);
      if(!profile)throw Error('Profil nenalezen.');
      if(path.endsWith('/archive-check'))return {profileId:id,revision:profile.revision,complete:true,canArchive:id!==currentId,blockers:[],outputs:[],...check};
      if(options.method==='DELETE'){
        assert.equal(JSON.parse(options.body).expectedRevision,profile.revision);
        if(rejectDelete)throw Object.assign(Error('Profil se mezitím změnil.'),{status:409});
        profile.deleted=true;return {};
      }
      if(options.method==='PATCH'){
        const body=JSON.parse(options.body);assert.equal(body.expectedRevision,profile.revision);profile.name=body.name;profile.revision++;return {...profile};
      }
      return {...profile};
    }
  };
  vm.createContext(context);vm.runInContext(managerSource+';this.manager=manager;',context);
  const host=node('section');
  return {start:()=>context.manager(host),button:label=>nodes.find(item=>item['aria-label']===label),calls,events,confirmations,ui,profiles,selected:()=>selected};
}

for(const check of [
  {complete:false},{canArchive:false},{outputs:[{label:'Vstupní hala'}]},
  {blockers:[{label:'Profil používá aktivní odkaz.'}]},{profileId:currentId},{revision:null}
]){
  const f=fixture({check});await f.start();await f.button('Odstranit Vedlejší budova').onclick();
  assert.equal(f.calls.filter(call=>call.options.method==='DELETE').length,0,JSON.stringify(check));
  assert.equal(f.confirmations.length,0);
  assert.match(f.ui.status.textContent,/Profil nelze odstranit/);
}
{
  const f=fixture();await f.start();await f.button('Odstranit Výchozí').onclick();
  assert.equal(f.calls.filter(call=>call.options.method==='DELETE').length,0);
  assert.equal(f.selected(),currentId);
}
{
  const f=fixture({cancel:true});await f.start();await f.button('Odstranit Vedlejší budova').onclick();
  assert.equal(f.calls.filter(call=>call.options.method==='DELETE').length,0);
}
{
  const f=fixture({rejectDelete:true});await f.start();await f.button('Odstranit Vedlejší budova').onclick();
  assert.equal(f.profiles[1].deleted,undefined);assert.match(f.ui.status.textContent,/mezitím změnil/);
  assert.equal(f.events.length,0);
}
{
  const f=fixture();await f.start();await f.button('Odstranit Vedlejší budova').onclick();
  assert.equal(f.profiles[1].deleted,true);assert.equal(f.selected(),currentId);
  assert.equal(f.calls.filter(call=>call.path==='/'+targetId+'/archive-check').length,1);
  assert.equal(f.calls.filter(call=>call.options.method==='DELETE').length,1);
  assert.match(f.ui.status.textContent,/Profil odstraněn/);
  assert.equal(f.events.at(-1).detail.removed,true);
}
{
  const f=fixture();await f.start();await f.button('Přejmenovat Vedlejší budova').onclick();
  assert.equal(f.profiles[1].name,'Nový název');assert.equal(f.selected(),currentId);
  assert.equal(f.events.at(-1).type,'eduvize-profile-updated');
}
console.log('Profile list checks references and revision before deletion; cancellation and race preserve data; rename refreshes list.');
