import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const outputModes=fs.readFileSync(new URL('../output-modes.js',import.meta.url),'utf8');
const begin=outputModes.indexOf(' const previewParams=new URLSearchParams(root.location.search);');
const end=outputModes.indexOf(' const defaultMode=',begin);
assert.ok(begin>0&&end>begin);
for(const app of ['transport','documents','holidays','school-systems','gallery','kiosk','day-progress']){
 let href=`https://test.skola.eduvize.cz/${app}/index.html?preview=1&ev_inner=1&edu-profile=abc&segment_orientation=landscape&segment_style=1&segment_block=1&kiosk_layout=menu`;
 const events=[],html={dataset:{kioskApp:app}},root={parent:{location:{origin:'https://test.skola.eduvize.cz'}},location:{get href(){return href},get search(){return new URL(href).search},origin:'https://test.skola.eduvize.cz'},history:{replaceState(_a,_b,next){href=next.href}},dispatchEvent(event){events.push(event.type)}};
 const context={root,document:{documentElement:html},URL,URLSearchParams,Event:class{constructor(type){this.type=type}}};
 vm.runInNewContext(outputModes.slice(begin,end),context);
 const next=new URL(href);next.searchParams.set('segment_orientation','portrait');next.searchParams.set('segment_style','3');next.searchParams.set('segment_block','2');next.searchParams.set('kiosk_layout','tiles');next.searchParams.set('kiosk_header','dark');next.searchParams.set('kiosk_style_one','1');
 // The data identity stays fixed; only presentation parameters may change.
 next.searchParams.set('kiosk_style_one','1');
 const current=new URL(href);current.searchParams.set('kiosk_style_one','1');href=current.href;
 assert.equal(root.EduvizePreviewApplyContext(next.href),true,app+' should update the current document');
 assert.equal(href,next.href);assert.deepEqual(events,['eduvize-preview-presentation-change','resize']);
 assert.equal(html.dataset.kioskStyleOnePreview,'tiles');
 const changedData=new URL(next);changedData.searchParams.set('edu-profile','different');
 assert.equal(root.EduvizePreviewApplyContext(changedData.href),false,app+' must reject a different data identity');
}
const segments=fs.readFileSync(new URL('../nsp-segments.js',import.meta.url),'utf8');
const start=segments.indexOf('function setKioskGeometry(next){');
const finish=segments.indexOf('\nfunction choose(',start);
assert.ok(start>0&&finish>start);
let redraws=0,geometryMessages=0;
const context={kioskViewport:{width:3840,height:2160,orientation:'landscape'},outputMode:'kiosk',draw(){redraws++},options:{onKioskGeometryChange:()=>geometryMessages++},q:()=>({}) ,Number};
vm.runInNewContext(segments.slice(start,finish)+'\nsetKioskGeometry({width:2160,height:3840,orientation:"portrait"})',context);
assert.equal(redraws,1,'orientation uses the same preview draw path');
assert.equal(geometryMessages,1,'application renderer receives the new geometry');
assert.equal(context.kioskViewport.orientation,'portrait');
console.log('PASS: segment, kiosk orientation and layout update the existing preview; changed data identity is rejected.');
