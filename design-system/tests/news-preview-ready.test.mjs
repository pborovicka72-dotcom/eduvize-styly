import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import test from 'node:test';

const source=readFileSync(new URL('../news-preview.js',import.meta.url),'utf8');

test('Documents preview stays behind the shared loading status until its catalog is ready',async()=>{
 const profile='a'.repeat(32);
 const native=`https://test.skola.eduvize.cz/display?preview=1&edu-profile=${profile}`;
 const href=`https://test.skola.eduvize.cz/eduvize-styly/design-system/news-preview.html?app=documents&width=3840&height=2160&profile=${profile}&native=${encodeURIComponent(native)}`;
 const status={hidden:false,textContent:''},host={hidden:true,append(node){this.frame=node;}},listeners={};
 const frame={contentWindow:{location:{href:native}},contentDocument:{documentElement:{dataset:{}}},addEventListener(name,handler){listeners[name]=handler;},remove(){}};
 let fits=0;
 const root={location:new URL(href),document:{title:'',getElementById(id){return id==='preview-status'?status:host;},createElement(tag){assert.equal(tag,'iframe');return frame;}},EduvizePreviewViewport:{mount(){return {fit(){fits++;},destroy(){}};}},setTimeout(callback){setImmediate(callback);}};
 vm.runInNewContext(source,{window:root,URL,URLSearchParams,Date,Promise,Error,Number,String});
 assert.equal(status.textContent,'Připravuji náhled Dokumentů…');
 const loaded=listeners.load();
 assert.equal(host.hidden,true);
 assert.equal(status.hidden,false);
 frame.contentDocument.documentElement.dataset.eduPreviewReady='true';
 await loaded;
 assert.equal(host.hidden,false);
 assert.equal(status.hidden,true);
 assert.equal(fits,1);
});
