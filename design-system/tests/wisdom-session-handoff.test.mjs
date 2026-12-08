import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const memory=()=>{const values=new Map();return {getItem:key=>values.get(key)||null,setItem:(key,value)=>values.set(key,value),removeItem:key=>values.delete(key)};};
const local=memory(),tab=memory(),requests=[];
const expiresAt=Math.floor(Date.now()/1000)+3600;
const parent={token:'edu_root',schoolId:'trutnov',profileId:'trutnov-profile',scopes:['documents','styles'],expiresAt};
const child={...parent,token:'edu_wisdom',scopes:['configurations']};
local.setItem('eduvize-admin-session-v1',JSON.stringify(parent));
const response=data=>({ok:true,status:200,json:async()=>data});
const scope={
 window:{addEventListener(){},dispatchEvent(){}},
 location:{origin:'https://test.skola.eduvize.cz',pathname:'/eduvize-moudrost-dne/config.html',href:'https://test.skola.eduvize.cz/eduvize-moudrost-dne/config.html?edu-profile=trutnov-profile',protocol:'https:',hostname:'test.skola.eduvize.cz'},
 history:{replaceState(){}},document:{body:null,readyState:'complete',currentScript:{dataset:{eduAuthUi:'none'}},documentElement:{dataset:{}},createElement:()=>({dataset:{}}),head:{append(){}}},
 sessionStorage:tab,localStorage:local,URL,URLSearchParams,AbortController,CustomEvent:class{},setTimeout:()=>1,clearTimeout(){},
 fetch:async(url,options={})=>{requests.push({url,options});if(url.endsWith('/handoff'))return response({code:'one-use-code'});if(url.endsWith('/redeem'))return response(child);return response(options.headers?.Authorization==='Bearer edu_wisdom'?child:parent);}
};
vm.runInNewContext(fs.readFileSync(new URL('../admin-auth.js',import.meta.url),'utf8'),scope);
const auth=scope.window.EduvizeAdminAuth;
await auth.ready;
assert.equal(auth.getToken('configurations'),'edu_wisdom');
assert.equal(JSON.parse(local.getItem('eduvize-admin-session-v1')).token,'edu_root');
assert.equal(requests.find(x=>x.url.endsWith('/handoff')).options.headers.Authorization,'Bearer edu_root');
assert.equal(JSON.parse(requests.find(x=>x.url.endsWith('/handoff')).options.body).returnTo,scope.location.href);
await auth.refresh();
assert.equal(auth.getToken('configurations'),'edu_wisdom');
console.log('Wisdom editor exchanges the same-school root session for a scoped tab session and keeps it after refresh.');
