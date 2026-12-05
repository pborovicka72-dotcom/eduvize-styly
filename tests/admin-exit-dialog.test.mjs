import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source=fs.readFileSync(new URL('../design-system/admin-navigation.js',import.meta.url),'utf8');
const handlers={},assigned=[];
let dialog;
function element(tag){
 const node={tag,children:[],listeners:{},style:{},open:false,
  addEventListener(type,handler){this.listeners[type]=handler;},
  append(...children){this.children.push(...children);},
  setAttribute(){},remove(){},close(){this.open=false;},
  showModal(){this.open=true;},focus(){},matches(){return false;},hasAttribute(){return false;}};
 if(tag==='dialog')dialog=node;
 return node;
}
const document={body:{append(){}},documentElement:{},readyState:'complete',
 getElementById:()=>null,querySelector:()=>null,querySelectorAll:()=>[],
 createElement:element,addEventListener:(type,handler)=>(handlers[type]??=[]).push(handler)};
const window={location:{href:'https://skola.eduvize.cz/aktuality/config',
 origin:'https://skola.eduvize.cz',pathname:'/aktuality/config',assign:url=>assigned.push(url)},
 open:()=>{throw Error('Unexpected popup');},addEventListener:()=>{}};
vm.runInNewContext(source,{window,document,location:window.location,URL,MutationObserver:class{observe(){}}});

const first=window.EduvizeAdminNavigation.departureChoice();
assert.equal(await window.EduvizeAdminNavigation.departureChoice(),'cancel',
 'Only one departure dialog can be open');
dialog.children[2].children[2].onclick();
assert.equal(await first,'cancel','Stay keeps the editor open');

const discard=window.EduvizeAdminNavigation.departureChoice();
dialog.children[2].children[1].onclick();
assert.equal(await discard,'discard');
const save=window.EduvizeAdminNavigation.departureChoice();
dialog.children[2].children[0].onclick();
assert.equal(await save,'save');

const link={href:'https://skola.eduvize.cz/eduvize-styly/aplikace.html',
 target:'_self',matches:()=>false,hasAttribute:()=>false};
let prevented=0;
const event={target:{closest:selector=>selector.includes('edu-page-header__home')?link:null},
 button:0,defaultPrevented:false,preventDefault(){prevented++;},stopImmediatePropagation(){}};
window.EduvizeProfileBeforeSwitch=async()=>false;
await handlers.click[0](event);
assert.equal(prevented,1);
assert.equal(assigned.length,0,'Cancelled profile exit stays in the editor');
window.EduvizeProfileBeforeSwitch=async()=>true;
await handlers.click[0](event);
assert.equal(assigned.length,1,'Approved profile exit navigates once');
assert.equal(assigned[0],link.href);
