import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source=fs.readFileSync(new URL('../design-system/admin-navigation.js',import.meta.url),'utf8');
const handlers=new Map(),assigned=[];
let dialog;
function element(tag){
 const node={tag,children:[],listeners:{},style:{},open:false,isConnected:true,
  addEventListener(type,handler){this.listeners[type]=handler;},
  append(...children){this.children.push(...children);},remove(){this.isConnected=false;},
  close(){this.open=false;},showModal(){this.open=true;},focus(){},setAttribute(){},
  matches(){return false;},hasAttribute(){return false;}};
 if(tag==='dialog')dialog=node;
 return node;
}
const document={body:{append(){}},documentElement:{},activeElement:null,readyState:'loading',
 querySelectorAll:()=>[],getElementById:()=>null,createElement:element,
 addEventListener(type,handler){const list=handlers.get(type)||[];list.push(handler);handlers.set(type,list);}};
const location=Object.assign(new URL('https://skola.eduvize.cz/aktuality/config'),{assign:url=>assigned.push(url)});
const window={location,open:()=>{throw Error('Unexpected popup');},addEventListener(){}};
vm.runInNewContext(source,{window,document,location,URL,MutationObserver:class{observe(){}}});

const choice=window.EduvizeAdminNavigation.departureChoice();
assert.equal(dialog.open,true);
dialog.children[2].children[2].onclick();
assert.equal(await choice,'cancel');
assert.equal(dialog.open,false);

const home={href:'https://skola.eduvize.cz/eduvize-styly/aplikace.html'};
async function click(){
 let prevented=false;
 const event={target:{closest:selector=>selector.startsWith('a.edu-page-header__home')?home:null},button:0,defaultPrevented:false,
  preventDefault(){prevented=true;},stopImmediatePropagation(){}};
 await handlers.get('click')[0](event);
 return prevented;
}
window.EduvizeProfileBeforeSwitch=async()=>false;
assert.equal(await click(),true);
assert.equal(assigned.length,0,'cancelled profile departure keeps the editor open');
window.EduvizeProfileBeforeSwitch=async()=>true;
assert.equal(await click(),true);
assert.equal(assigned.length,1,'confirmed departure navigates once');
home.href='https://skola.eduvize.cz/aktuality/config#sources';
assert.equal(await click(),false,'in-page navigation stays native');
delete window.EduvizeProfileBeforeSwitch;
home.href='https://skola.eduvize.cz/eduvize-styly/aplikace.html';
assert.equal(await click(),false,'without an edit guard navigation stays native');
console.log('Shared departure choice and profile guard preserve edits and navigate only after approval.');
