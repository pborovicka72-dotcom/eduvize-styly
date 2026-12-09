import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const source=readFileSync(new URL('../editorial-output.js',import.meta.url),'utf8');
const css=readFileSync(new URL('../wisdom-output.css',import.meta.url),'utf8');
const editorialCss=readFileSync(new URL('../editorial-output.css',import.meta.url),'utf8');
const headerCss=readFileSync(new URL('../output-header.css',import.meta.url),'utf8');
const integrityCss=readFileSync(new URL('../output-integrity.css',import.meta.url),'utf8');
const runtime=readFileSync(new URL('../output-runtime.js',import.meta.url),'utf8');
const previewViewport=readFileSync(new URL('../preview-viewport.js',import.meta.url),'utf8');
const kioskCss=readFileSync(new URL('../kiosk-output.css',import.meta.url),'utf8');
const kioskReadingCss=readFileSync(new URL('../kiosk-reading.css',import.meta.url),'utf8');
const cardsCss=readFileSync(new URL('../card-layout.css',import.meta.url),'utf8');
function context(){
 const vars=new Map(),attributes=new Map(),classes=new Map(),shellValues=new Map();
 const html={dataset:{},toggleAttribute:(key,on)=>attributes.set(key,on),classList:{toggle:(key,on)=>classes.set(key,on)},style:{setProperty:(key,value)=>vars.set(key,value),removeProperty:key=>vars.delete(key)}};
 const shell={style:{setProperty:(key,value)=>shellValues.set(key,value),removeProperty:key=>shellValues.delete(key)},querySelector:()=>null};
 const nodes=new Map();
 for(const name of ['display','quote','author','topic','work','footer','footer-source','wisdom-loading'])nodes.set(name,{textContent:'',hidden:false,dataset:{}});
 const document={documentElement:html,readyState:'loading',hidden:false,addEventListener(){},getElementById:id=>nodes.get(id),querySelector:()=>shell};
 const window={document,location:{search:'?viewMode=nsp&segment_orientation=landscape&segment_style=6&segment_block=4'},innerWidth:3072,innerHeight:1800,addEventListener(){},setInterval:()=>1,clearInterval(){},EduvizeOutputHeader:{update(){}},EduvizeNSPLayouts:{layouts:{landscape:{6:[[2968,488],[2968,488],[2968,488],[2968,488]]}}},EduvizeWisdomSelection:{choose:payload=>payload.quotes[0]||null}};
 vm.runInNewContext(previewViewport,{window});
 vm.runInNewContext(source,{window,document,Number,Math,Object,URLSearchParams,MutationObserver(){},ResizeObserver(){}});
 return {api:window.EduvizeWisdomLayout,view:window.EduvizeWisdomView,vars,attributes,classes,shellValues,shell,html,nodes,window};
}
test('same physical short side gives live and published Wisdom the same compact typography',()=>{
 const live=context(),published=context();
 live.api.setGeometry({mode:'nsp',width:2968,height:488,short:488});
 published.api.applyPublished({shell:published.shell,presentation:{mode:'nsp'},metrics:{geometry:{width:2968,height:488,short:488},header:{height:70},text:{body:24}}});
 assert.equal(live.vars.get('--wisdom-segment-vmin'),'4.88px');
 assert.equal(published.vars.get('--wisdom-segment-vmin'),live.vars.get('--wisdom-segment-vmin'));
 assert.equal(published.vars.get('--edu-output-physical-vmin'),live.vars.get('--edu-output-physical-vmin'));
 assert.equal(published.html.dataset.wisdomWide,live.html.dataset.wisdomWide);
 assert.equal(published.html.dataset.wisdomLarge,live.html.dataset.wisdomLarge);
 assert.equal(live.attributes.get('data-edu-footer-compact'),true);
 assert.equal(published.attributes.get('data-edu-footer-compact'),true);
 assert.equal(published.classes.get('nsp-output'),true);
 assert.equal(published.shellValues.get('--edu-text-body'),'24px');
 assert.match(published.shell.style.transform,/scale\(/);
});
test('portrait NSP keeps the footer; only tiny and long strips hide it',()=>{
 const output=context();
 output.api.setGeometry({mode:'nsp',width:872,height:1672,short:872});
 assert.equal(output.attributes.get('data-edu-footer-compact'),false);
 output.api.setGeometry({mode:'nsp',width:872,height:488,short:488});
 assert.equal(output.attributes.get('data-edu-footer-compact'),true);
 output.api.setGeometry({mode:'nsp',width:2968,height:488,short:488});
 assert.equal(output.attributes.get('data-edu-footer-compact'),true);
 output.api.setGeometry({mode:'nsp',width:2968,height:1672,short:1672});
 assert.equal(output.attributes.get('data-edu-footer-compact'),false);
 output.api.setGeometry({mode:'web',width:500,height:400,short:400});
 assert.equal(output.attributes.get('data-edu-footer-compact'),false);
});
test('published NSP aligns its top edge with the live preview when the viewport has spare height',()=>{
 const output=context();
 output.api.applyPublished({shell:output.shell,presentation:{mode:'nsp'},metrics:{geometry:{width:2968,height:1672,short:1672},header:{height:120},text:{body:24}}});
 assert.equal(output.shell.style.left,'0px');
 assert.equal(output.shell.style.top,'0px');
 assert.equal(output.shell.style.transformOrigin,'top left');
 assert.equal(output.shell.style.transform,output.window.EduvizePreviewViewport.fitGeometry(2968,1672,3072,1800).transform);
 assert.equal((previewViewport.match(/fitGeometry\(renderWidth,renderHeight,host\.clientWidth,host\.clientHeight\)/g)||[]).length,2);
});
test('Wisdom layout uses the physical canvas instead of the browser viewport',()=>{
 assert.match(css,/--edu-output-physical-vmin/);
 assert.match(css,/data-wisdom-wide="true"/);
 assert.match(css,/data-wisdom-large="true"/);
 assert.doesNotMatch(editorialCss,/wisdom/i);
 assert.match(runtime,/frame\.style\.setProperty\('padding',embedded\?'0':'var\(--edu-output-frame,24px\)'/);
 assert.match(headerCss,/html\[data-kiosk-app="wisdom"\]\[data-output-mode="web"\]\{--edu-output-frame:24px\}/);
 assert.match(headerCss,/margin-block-end:var\(--edu-header-following-gap,0px\)!important/);
 assert.match(headerCss,/html\[data-kiosk-app\]\[data-output-mode\]\{--edu-header-following-gap:12px\}/);
 assert.doesNotMatch(css,/--edu-header-following-gap/);
 assert.doesNotMatch(kioskReadingCss,/\.calendar-header\{[^}]*margin-bottom/);
 assert.doesNotMatch(runtime,/header\.style\.setProperty\('margin'/);
 assert.match(integrityCss,/padding:var\(--edu-output-frame,clamp\(16px,3vw,36px\)\)!important/);
});
test('Wisdom formatting is supplied by the shared stylesheet',()=>{
 assert.match(css,/\[data-wisdom-compact\].*\.wisdom-quotation/);
 assert.match(integrityCss,/font-family:var\(--edu-admin-font,system-ui\)/);
 assert.doesNotMatch(css,/\.head\.edu-output-header\{display:flex/);
 assert.doesNotMatch(css,/\.edu-output-header \.edu-header-title\{font-weight/);
 assert.match(css,/\.edu-wisdom-output \[hidden\]\{display:none!important\}/);
 assert.doesNotMatch(css,/\.web-shell\{padding:0!important\}/);
 assert.doesNotMatch(kioskCss,/data-kiosk-app="wisdom"/);
 assert.doesNotMatch(kioskReadingCss,/data-kiosk-app="wisdom"/);
 assert.match(integrityCss,/html\.web-output:not\(\[data-kiosk-app="wisdom"\]\) #display \.quote/);
 assert.match(cardsCss,/html body\.edu-wisdom-output \.content/);
 assert.doesNotMatch(css,/\.content\{[^}]*border:/);
});
test('one shared view renders preview and publication from normalized data',()=>{
 const quote={text:'Citát dne',author:'Autorka',topic:'Myšlenka',work_title:'Kniha',source:'Archiv školy',license:'CC BY'};
 const payload={settings:{dailyCount:1},quotes:[quote]};
 for(const mode of ['web','nsp','kiosk']){
  const preview=context(),published=context();
  preview.window.location.search='?viewMode='+mode+'&segment_orientation=landscape&segment_style=6&segment_block=4';
  preview.view.mount({payload,presentation:preview.view.previewPresentation(),shell:preview.shell});
  published.view.mount({payload,presentation:{mode},metrics:{geometry:{width:2968,height:488,short:488},header:{height:70},text:{body:24}},shell:published.shell});
  for(const name of ['quote','author','topic','work','footer-source'])assert.equal(preview.nodes.get(name).textContent,published.nodes.get(name).textContent);
  assert.equal(preview.nodes.get('footer').hidden,false);
  assert.equal(published.nodes.get('footer').hidden,false);
  assert.equal(preview.nodes.get('footer-source').textContent,'Původ citátu: Archiv školy');
  if(mode==='nsp')assert.equal(preview.vars.get('--wisdom-segment-vmin'),published.vars.get('--wisdom-segment-vmin'));
  preview.view.renderQuote({...quote,source:''});
  assert.equal(preview.nodes.get('footer').hidden,true);
 }
});
