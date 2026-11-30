import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source=fs.readFileSync(new URL('../configuration-profiles.js',import.meta.url),'utf8');
const readSource=source.slice(source.indexOf('    async function readProfile('),source.indexOf('    async function list('));
const managerSource=source.slice(source.indexOf('  async function manager('),source.indexOf('  async function picker('));
const updatedSource=source.slice(source.indexOf("    root.addEventListener('eduvize-profile-updated'"),source.indexOf('    root.EduvizeProfileBeforeSwitch='));
const id='a'.repeat(32),baseline={schemaVersion:1,data:{name:'TEST škola',address:'Pouze testovací prostředí'}};
const marker={schemaVersion:1,data:{...baseline.data,address:'Pouze testovací prostředí – kontrola obnovy'}};
const equalData=(actual,expected)=>assert.equal(JSON.stringify(actual),JSON.stringify(expected));

function harness(){
  let current=structuredClone(marker),profile={id,name:'TEST profil',revision:20,apps:{'school-identity':{revision:3,config:structuredClone(marker)}}};
  const requests=[],buttons=[],listeners={},inflight=[],applied=[];
  const node=text=>({textContent:text||'',dataset:{},value:'',children:[],classList:{add(){}},append(...children){this.children.push(...children);},prepend(...children){this.children.unshift(...children);},after(){},querySelector(){return {after(){}};},querySelectorAll(){return [];},replaceChildren(...children){this.children=[...children];},setAttribute(){}});
  const controls={select:node(),reload:node(),status:node()};
  const context={
    profileId:id,profileTitle:profile.name,revision:3,tracked:id,loaded:true,manualLoad:false,ready:true,initialized:true,
    baseline:JSON.stringify(current),userChanged:false,needsReload:false,profileApplyFailed:false,identityVerified:true,
    outputReadGeneration:0,outputReadPending:false,outputApplyTail:Promise.resolve(),renderedProfileScope:null,profilePicker:null,pickerListLoaded:false,outputProfileSchoolId:'school',
    adapter:{app:'school-identity',isEditing:()=>true,read:()=>current,apply:async value=>{current=structuredClone(value);applied.push(current);}},
    root:{EduvizeAdminAuth:{ready:Promise.resolve(),getToken:()=> 'synthetic-token',status:()=>({connected:true,profileId:id,schoolId:'school',scopes:['configurations']})},
      addEventListener:(type,fn)=>{listeners[type]=fn;},dispatchEvent:event=>listeners[event.type]?.(event)},
    make:(_tag,text)=>node(text),button:text=>{const value=node(text);buttons.push(value);return value;},
    controls:()=>controls,options:(select,_items,selected)=>{select.value=selected;},watchAuth(){},
    prompt:()=> 'TEST přejmenovaný profil',confirm:()=>true,CustomEvent:class{constructor(type,options){this.type=type;this.detail=options.detail;}},
    fingerprint:JSON.stringify,structuredClone,authSignature:JSON.stringify,auth(){return context.root.EduvizeAdminAuth;},activeId:()=>id,resetEditState(){},say(text){context.message=text;},dirty:()=>JSON.stringify(current)!==context.baseline,
    refreshPicker:async()=>{context.pickerRefreshes=(context.pickerRefreshes||0)+1;},
    work:(_text,fn)=>{const pending=fn();inflight.push(pending);return pending;},
    request:async(path='',options={})=>{
      requests.push({path,options});
      if(options.method==='PATCH'){profile.name=JSON.parse(options.body).name;profile.revision++;return structuredClone(profile);}
      if(options.method==='POST'){
        const body=JSON.parse(options.body);assert.equal(body.expectedRevision,profile.revision);assert.equal(body.revision,19);
        profile.revision++;profile.apps['school-identity']={revision:4,config:structuredClone(baseline)};return structuredClone(profile);
      }
      if(path.endsWith('/history'))return {items:[{revision:19,updatedAt:'2026-11-07T00:00:00Z'}]};
      return path?structuredClone(profile):{items:[{id,name:profile.name,revision:profile.revision}]};
    }
  };
  vm.createContext(context);vm.runInContext(readSource+managerSource+updatedSource+';this.readProfile=readProfile;this.manager=manager;',context);
  return {context,host:node(),controls,requests,buttons,applied,inflight,setCurrent:value=>{current=value;},getCurrent:()=>current};
}

// An edit made after the explicit restore read starts must survive its response.
{
  const h=harness();let finish;
  h.context.request=()=>new Promise(resolve=>{finish=resolve;});
  const pending=h.context.readProfile(true,{fresh:true,replace:true});
  const newer={schemaVersion:1,data:{...baseline.data,address:'Nově rozepsaná adresa'}};h.setCurrent(newer);
  finish({name:'TEST profil',apps:{'school-identity':{revision:4,config:baseline}}});await pending;
  assert.equal(h.applied.length,0);equalData(h.getCurrent(),newer);
  assert.equal(h.context.needsReload,true);
  assert.match(h.context.message,/nově rozepsané změny/);
}

console.log('An in-flight profile read cannot replace a newer unsaved edit.');
