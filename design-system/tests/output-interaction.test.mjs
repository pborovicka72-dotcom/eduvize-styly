import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const source=fs.readFileSync(new URL('../output-modes.js',import.meta.url),'utf8');
function environment(href,{app=''}={}){
 const callbacks=[],intervals=new Map(),nodes=new Map(),saved=new Map();let seq=0;
 class Element{
  constructor(tag){this.tagName=tag.toUpperCase();this.children=[];this.dataset={};this.listeners={};this.value='';this.className='';this.classList={add(){},toggle(){},contains(){return false;}};this.isConnected=true;}
  append(...nodes){this.children.push(...nodes);for(const n of nodes)if(n.id)document.nodes.set(n.id,n);}
  add(option){this.children.push(option);if(!this.value)this.value=option.value;}
  get options(){return this.children;}
  setAttribute(k,v){this[k]=v;}
  closest(){return this;}
  after(node){this.afterNode=node;for(const child of node.children)if(child.id)document.nodes.set(child.id,child);}
  before(node){this.beforeNode=node;}
  addEventListener(k,fn){(this.listeners[k]??=[]).push(fn);}
  dispatchEvent(e){for(const fn of this.listeners[e.type]||[])fn(e);}
 }
 const document={nodes,readyState:'loading',hidden:false,documentElement:{dataset:{kioskApp:app},classList:{add(){}},hasAttribute(){return false;}},createElement:tag=>new Element(tag),createTextNode:text=>({textContent:text}),head:new Element('head'),getElementById:id=>nodes.get(id)||null,querySelectorAll:()=>[],addEventListener:(t,fn)=>callbacks.push(fn)};
 const location=new URL(href),window={location,setInterval:fn=>{intervals.set(++seq,fn);return seq;},clearInterval:id=>intervals.delete(id),setTimeout:fn=>{intervals.set(++seq,fn);return seq;},clearTimeout:id=>intervals.delete(id),dispatchEvent(){},addEventListener(){}};window.parent=window;
 const ctx={window,document,location,URL,URLSearchParams,WeakMap,performance:{now:()=>0},Event:class{constructor(type){this.type=type;}},CustomEvent:class{constructor(type,options){this.type=type;this.detail=options?.detail;}},Option:class{constructor(text,value){this.text=text;this.value=value;}},localStorage:{getItem:k=>saved.get(k),setItem:(k,v)=>saved.set(k,v)},setInterval:fn=>{intervals.set(++seq,fn);return seq;},clearInterval:id=>intervals.delete(id)};
 vm.runInNewContext(source,ctx);return {api:window.EduvizeOutputModes,document,Element,intervals};
}
for(const type of ['web','nsp'])for(const interaction of ['interactive','display']){
 const e=environment('https://example.test/index.html?viewMode='+type+'&interaction='+interaction);assert.equal(e.api.isInteractive(),interaction==='interactive');
}
for(const href of ['https://example.test/?viewMode=kiosk&interaction=display','https://example.test/?output=kiosk&interaction=display'])assert.equal(environment(href).api.interaction(),'interactive');
assert.equal(environment('https://example.test/?viewMode=web&interaction=display',{app:'kiosk'}).api.interaction(),'interactive');
// Legacy URLs preserve deterministic behavior without inspecting hardware.
assert.equal(environment('https://example.test/?viewMode=nsp').api.interaction(),'display');assert.equal(environment('https://example.test/?viewMode=web').api.interaction(),'display');
const e=environment('https://example.test/config.html'),select=new e.Element('select');select.add({value:'nsp',text:'Newline Signage Pro'});select.add({value:'web',text:'Běžná stránka'});select.add({value:'kiosk',text:'Kiosek'});e.api.install(select);
e.api.setInteraction('display');assert.equal(e.api.url('https://example.test/index.html','web').searchParams.get('interaction'),'display');
select.value='kiosk';select.dispatchEvent({type:'change'});assert.equal(e.document.getElementById('edu-output-interaction').disabled,true);assert.equal(e.api.url('https://example.test/index.html?interaction=display','kiosk').searchParams.get('interaction'),'interactive');
select.value='nsp';select.dispatchEvent({type:'change'});assert.equal(e.document.getElementById('edu-output-interaction').value,'display');e.api.setInteraction('interactive');assert.equal(e.api.url('https://example.test/?segment_style=1','nsp').searchParams.get('interaction'),'interactive');
const passive=environment('https://example.test/?viewMode=nsp&interaction=display'),host={isConnected:true};let advances=0;passive.api.autoplay(host,()=>advances++);passive.api.autoplay(host,()=>advances++);assert.equal(passive.intervals.size,1);[...passive.intervals.values()][0]();assert.equal(advances,1);host.isConnected=false;[...passive.intervals.values()][0]();assert.equal(passive.intervals.size,0);
const active=environment('https://example.test/?viewMode=nsp&interaction=interactive');const stopActive=active.api.autoplay({isConnected:true},()=>{throw Error('must not rotate');});assert.equal(active.intervals.size,1);[...active.intervals.values()][0]();stopActive();assert.equal(active.intervals.size,0);
assert.doesNotMatch(source,/matchMedia|navigator\.(?:userAgent|maxTouchPoints)|ontouchstart/);
console.log('Output interaction: explicit URLs, manual NSP, forced kiosk, restored choice and timer lifecycle OK');
// A native accessible switch preserves the established interaction value contract.
const switchControl=e.document.getElementById('edu-output-interaction');
assert.equal(switchControl.type,'checkbox');assert.equal(switchControl.role,'switch');
switchControl.checked=false;switchControl.dispatchEvent({type:'change'});assert.equal(e.api.selection(),'display');
switchControl.checked=true;switchControl.dispatchEvent({type:'change'});assert.equal(e.api.selection(),'interactive');
select.value='kiosk';select.dispatchEvent({type:'change'});assert.equal(switchControl.checked,true);assert.equal(switchControl.disabled,true);
for(const [layout,header] of [['menu','light'],['tiles','dark']]){
 e.api.setKioskLayout(layout);
 const output=e.api.url('https://example.test/display','kiosk');
 assert.equal(output.searchParams.get('kiosk_layout'),layout);assert.equal(output.searchParams.get('kiosk_header'),header);
 assert.equal(e.document.getElementById('edu-output-kiosk-layout').value,layout);
 for(const other of ['web','nsp']){const url=e.api.url(output,other);assert.equal(url.searchParams.has('kiosk_header'),false);assert.equal(url.searchParams.has('kiosk_layout'),false);}
}
assert.equal(environment('https://example.test/display').api.url('https://example.test/display?kiosk_header=light','kiosk').searchParams.get('kiosk_layout'),'menu');
assert.equal(environment('https://example.test/display').api.url('https://example.test/display?kiosk_header=dark','kiosk').searchParams.get('kiosk_layout'),'tiles');
console.log('Accessible switch and menu/light, tiles/dark kiosk output links OK');
