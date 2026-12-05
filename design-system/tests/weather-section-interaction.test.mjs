import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const source=readFileSync(new URL('../kiosk-output.js',import.meta.url),'utf8');
for(const interactive of [false,true]){
 let mounted;
 const host={};
 const window={
  location:{search:'?page_seconds=12'},
  EduvizeOutputModes:{mode:()=> 'nsp',isInteractive:()=>interactive},
  EduvizeSectionPager:{mount:(target,options)=>{mounted={target,options};}},
 };
 const document={readyState:'complete',documentElement:{dataset:{kioskApp:'weather'},classList:{contains:()=>false}},querySelector:selector=>selector==='#weather-pages'?host:null};
 vm.runInNewContext(source,{window,document,location:window.location,URLSearchParams});
 assert.equal(mounted.target,host);
 assert.equal(mounted.options.automatic,!interactive);
 assert.equal(mounted.options.seconds,'12');
}
console.log('Weather section paging follows the selected NSP interaction mode.');
