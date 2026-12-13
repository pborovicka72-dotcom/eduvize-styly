const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const design=path.resolve(__dirname,'..');
const documents=path.resolve(design,'../../eduvize-dokumenty');
const source=fs.readFileSync(path.join(design,'documents-layout.js'),'utf8');
function render(viewportWidth,viewportHeight,published){
 const values=new Map(),frame=new Map(),bodyValues=new Map(),calls=[];
 const style=map=>({setProperty:(name,value)=>map.set(name,value),removeProperty:name=>map.delete(name)});
 const html={style:style(values),dataset:{},classList:{toggle(){}}};
 const body={style:style(bodyValues)};
 const stage={style:style(frame),ownerDocument:{documentElement:html,body}};
 const root={innerWidth:viewportWidth,innerHeight:viewportHeight,document:stage.ownerDocument,
  EduvizeSegmentProfile:{resolve:(width,height)=>({width,height,short:Math.min(width,height)}),header:()=>({title:54})},
  EduvizeOutputHeader:{update:()=>calls.push('header')},EduvizeOutputFooter:{apply:options=>calls.push(options)},
  addEventListener(){},removeEventListener(){}};
 root.window=root;vm.runInNewContext(source,root);
 const presentation={mode:'nsp',interaction:'display'};
 const metrics=published?{geometry:{width:2968,height:1672,short:1672}}:undefined;
 const layout=root.EduvizeDocumentsLayout.create(stage);
 layout.apply(presentation,metrics);
 return {values,frame,calls,policy:root.EduvizeDocumentsLayout.catalog(1200,1100,{heading:54,count:6,folder:true,mode:'nsp',geometry:layout.geometry()})};
}
const preview=render(2968,1672,false),publicOutput=render(1440,900,true);
assert.equal(preview.values.get('--edu-output-physical-vmin'),'16.72px');
assert.equal(preview.values.get('--edu-output-physical-vmin'),publicOutput.values.get('--edu-output-physical-vmin'));
assert.equal(preview.frame.get('width'),publicOutput.frame.get('width'));
assert.equal(preview.frame.get('height'),publicOutput.frame.get('height'));
assert.deepEqual(JSON.parse(JSON.stringify(preview.policy)),JSON.parse(JSON.stringify(publicOutput.policy)));
assert.deepEqual(JSON.parse(JSON.stringify(preview.calls[0])),JSON.parse(JSON.stringify(publicOutput.calls[0])));
for(const name of ['index.html','published.html']){
 const html=fs.readFileSync(path.join(documents,name),'utf8');
 assert.match(html,/design-system\/documents-layout\.js\?v=20261213-shared-documents-r1/);
 assert.match(html,/design-system\/output-header\.js\?v=20261213-shared-documents-r1/);
 assert.match(html,/class="shell edu-output-page"/);
}
assert.doesNotMatch(fs.readFileSync(path.join(documents,'published.html'),'utf8'),/EduvizeDocumentsPublishedPresentation/);
assert.doesNotMatch(fs.readFileSync(path.join(documents,'documents-view.js'),'utf8'),/function documentCatalogLayout\(/);
console.log('Documents preview and publication share physical frame and catalogue policy.');
