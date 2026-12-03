import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const source=readFileSync(new URL('../configuration-profiles.js',import.meta.url),'utf8');
const start=source.indexOf('    async function readProfile(');
const end=source.indexOf('    async function list(',start);
assert.ok(start>0&&end>start,'shared profile reader must be present');

const schoolA='a'.repeat(32),schoolB='b'.repeat(32),profileA='1'.repeat(32),profileB='2'.repeat(32);
let active={schoolId:schoolA,profileId:profileA},form={schemaVersion:1,values:{layout:'nsp',sound:false}};
const stored={
  [profileA]:{id:profileA,name:'První profil',apps:{documents:{revision:1,config:{schemaVersion:1,values:{layout:'web',sound:true}}}}},
  [profileB]:{id:profileB,name:'Druhý profil',apps:{}}
};
let failRead=false;
const authClient={status:()=>({connected:true,...active,scopes:['configurations']}),getToken:()=> 'test-token'};
const ctx={
  auth:()=>authClient,authSignature:state=>JSON.stringify([state.schoolId,state.profileId]),activeId:()=>active.profileId,
  request:async path=>{if(failRead)throw Error('Read failed');return structuredClone(stored[path.slice(1)]);},
  adapter:{app:'documents',read:()=>structuredClone(form),apply:async config=>{form={...form,values:{...form.values,...config.values}};}},
  initialConfiguration:structuredClone(form),profileId:profileA,renderedProfileScope:null,
  profileApplyFailed:false,manualLoad:false,outputReadGeneration:0,outputReadPending:false,outputApplyTail:Promise.resolve(),
  SCHOOL_CARD_CACHE_TTL:600000,CACHE_TTL:90000,profilePicker:null,pickerListLoaded:false,
  fingerprint:JSON.stringify,dirty:()=>false,userChanged:false,resetEditState:()=>{},backup:null,undo:{hidden:true},
  identityVerified:false,profileTitle:'',revision:0,tracked:'',needsReload:false,loaded:false,baseline:'',outputProfileSchoolId:'',
  say:()=>{},statusMessages:{loaded:'loaded',dirty:'dirty',saved:()=> 'saved'},root:{dispatchEvent:()=>{}},
  location:{reload:()=>{throw Error('profile switch must not reload the page');}}
};
const readProfile=new Function('ctx',`with(ctx){${source.slice(start,end)}return readProfile;}`)(ctx);

await readProfile(true);
assert.deepEqual(form.values,{layout:'web',sound:true});
assert.equal(ctx.tracked,profileA);

active={schoolId:schoolA,profileId:profileB};ctx.profileId=profileB;ctx.manualLoad=true;
await readProfile(true);
assert.deepEqual(form.values,{layout:'nsp',sound:false},'empty profile must show defaults, not previous profile settings');
assert.equal(ctx.tracked,profileB);

stored[profileB].apps.documents={revision:1,config:{schemaVersion:1,values:{layout:'kiosk'}}};
active={schoolId:schoolA,profileId:profileA};ctx.profileId=profileA;await readProfile(true);
active={schoolId:schoolA,profileId:profileB};ctx.profileId=profileB;await readProfile(true);
assert.deepEqual(form.values,{layout:'kiosk',sound:false},'missing keys in saved settings must not retain old profile values');

active={schoolId:schoolB,profileId:profileA};ctx.profileId=profileA;await readProfile(true);
assert.equal(ctx.renderedProfileScope.schoolId,schoolB,'school scope must follow the selected school');

active={schoolId:schoolB,profileId:profileB};ctx.profileId=profileB;failRead=true;
await assert.rejects(readProfile(true),/Read failed/);
assert.equal(ctx.needsReload,true,'failed switch must block saving');
assert.equal(ctx.identityVerified,false,'failed switch must not confirm old form as the new profile');
console.log('PASS: profile settings switch in place, reset incomplete and empty settings, and block failed reads.');
