import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const source=readFileSync(new URL('../web-brand.js',import.meta.url),'utf8');
const css=readFileSync(new URL('../web-brand.css',import.meta.url),'utf8');
const integrity=readFileSync(new URL('../output-integrity.css',import.meta.url),'utf8');
const wisdom=readFileSync(new URL('../wisdom-output.css',import.meta.url),'utf8');

test('ordinary output uses one shared logo above its content header',()=>{
 const children=[];
 const header={classList:{add(){}},replaceChildren(...nodes){children.splice(0,children.length,...nodes)}};
 const document={
  currentScript:{src:'https://example.test/eduvize-styly/design-system/web-brand.js'},
  documentElement:{dataset:{kioskApp:'wisdom'}},readyState:'complete',
  querySelector:()=>header,
  createElement:tag=>({tagName:tag.toUpperCase()}),
 };
 const window={EduvizeOutputModes:{mode:()=> 'web'}};
 vm.runInNewContext(source,{window,document,location:{pathname:'/eduvize-moudrost-dne/index.html'},URL});
 assert.equal(children.length,1);
 assert.equal(children[0].tagName,'IMG');
 assert.equal(children[0].alt,'Eduvize');
 assert.match(css,/justify-content:flex-start/);
 assert.match(css,/\.web-shell,\.shell\)>.edu-web-header\{[^}]*margin:0 0 24px/);
 assert.doesNotMatch(integrity,/html\.web-output \.edu-web-header\{/);
 assert.doesNotMatch(wisdom,/\.edu-wisdom-output \.web-header\{display:none/);
});
