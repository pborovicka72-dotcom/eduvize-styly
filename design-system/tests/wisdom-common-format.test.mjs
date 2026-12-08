import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const source=readFileSync(new URL('../editorial-output.js',import.meta.url),'utf8');
const css=readFileSync(new URL('../wisdom-output.css',import.meta.url),'utf8');
function context(){
 const vars=new Map(),attributes=new Map(),classes=new Map(),shellValues=new Map();
 const html={dataset:{},toggleAttribute:(key,on)=>attributes.set(key,on),classList:{toggle:(key,on)=>classes.set(key,on)},style:{setProperty:(key,value)=>vars.set(key,value),removeProperty:key=>vars.delete(key)}};
 const shell={style:{setProperty:(key,value)=>shellValues.set(key,value),removeProperty:key=>shellValues.delete(key)},querySelector:()=>null};
 const document={documentElement:html,readyState:'loading',addEventListener(){}};
 const window={document,innerWidth:3072,innerHeight:1800,addEventListener(){},EduvizeOutputHeader:{update(){}}};
 vm.runInNewContext(source,{window,document,Number,Math,Object,MutationObserver(){},ResizeObserver(){}});
 return {api:window.EduvizeWisdomLayout,vars,attributes,classes,shellValues,shell,html};
}
test('same physical short side gives live and published Wisdom the same compact typography',()=>{
 const live=context(),published=context();
 live.api.setGeometry({mode:'nsp',short:488});
 published.api.applyPublished({shell:published.shell,presentation:{mode:'nsp'},metrics:{geometry:{width:2968,height:488,short:488},header:{height:70},text:{body:24}}});
 assert.equal(live.vars.get('--wisdom-segment-vmin'),'4.88px');
 assert.equal(published.vars.get('--wisdom-segment-vmin'),live.vars.get('--wisdom-segment-vmin'));
 assert.equal(published.classes.get('nsp-output'),true);
 assert.equal(published.shellValues.get('--edu-text-body'),'24px');
 assert.match(published.shell.style.transform,/scale\(/);
});
test('Wisdom formatting is supplied by the shared stylesheet',()=>{
 assert.match(css,/\[data-wisdom-compact\].*\.wisdom-quotation/);
 assert.match(css,/font-family:var\(--edu-admin-font,system-ui\)/);
 assert.match(css,/\.edu-wisdom-output \[hidden\]\{display:none!important\}/);
});
