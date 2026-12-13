import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {test} from 'node:test';

test('holiday layout uses physical segment geometry even in a smaller public browser window',()=>{
 const rootStyle=new Map();
 const bodyStyle=new Map();
 const body={dataset:{},style:{setProperty:(name,value)=>bodyStyle.set(name,value)},classList:{add(){},remove(){},toggle(){}},querySelector:()=>null};
 const document={body,documentElement:{dataset:{},style:{setProperty:(name,value)=>rootStyle.set(name,value)},classList:{toggle(){}}}};
 const window={document,innerWidth:640,innerHeight:480};
 window.EduvizeSegmentProfile={
  resolve:(width,height)=>({width,height,short:Math.min(width,height),ratio:width/height,kind:'landscape'}),
  holidays:geometry=>({geometry,px:{},columns:3,metricsColumns:2,showUpcoming:true,showUpcomingHeading:true})
 };
 runInNewContext(readFileSync(new URL('../holidays-layout.js',import.meta.url),'utf8'),{window,document});
 const layout=window.EduvizeHolidaysLayout;
 layout.present(body,{viewMode:'nsp'},2968,1672);
 assert.equal(rootStyle.get('--ev-canvas-height'),'1672px');
 assert.equal(rootStyle.get('--ev-unit-vmin'),'16.72px');
 assert.equal(layout.geometry().width,640);
 window.EduvizePublishedOutput={metrics:{geometry:{width:2968,height:1672,short:1672,ratio:2968/1672}}};
 assert.equal(layout.geometry().width,2968);
});
