/* Geometry-first display policy. No template numbers or theme colors belong here. */
(function(root){
 function resolve(width,height){
  if(!(Number.isFinite(width)&&Number.isFinite(height)&&width>0&&height>0))throw Error('Neplatné rozměry segmentu');
  const short=Math.min(width,height),ratio=width/height;
  const kind=ratio>=2.7?'panoramic':short<720?'compact':ratio<.8?'portrait':ratio<1.4?'square':'landscape';
  return Object.freeze({width,height,short,ratio,kind,scale:short/720});
 }
 function schoolOverviewAllowed(width,height,mode='nsp'){return mode==='kiosk'||mode==='nsp'&&width>=1200&&height>=1000&&width*height>=1900000&&width/height>=.55&&width/height<=2.65;}
 // A touch screen is read nearby. Size by viewport, never by item count or empty space.
 function kiosk(geometry){
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  const body=clamp(geometry.short*.03,24,40),height=clamp(geometry.short*.12,88,160);
  return Object.freeze({body,height,gap:clamp(body*.6,12,24),value:body*2.4,display:body*4});
 }
 function header(geometry,mode='nsp'){
  if(mode==='kiosk'){const {height}=kiosk(geometry);return Object.freeze({height,icon:height*.6,title:height*.34,meta:height*.18,padding:height*.1,gap:height*.15});}
  const height=mode==='web'?96:geometry.short<=720?192:geometry.short<=1200?288:Math.round(geometry.short*.22/32)*32;
  return Object.freeze({height,icon:height*.64,title:height*.36,meta:height*.18,padding:height*.05,gap:height*.08});
 }
 function text(geometry,mode='nsp'){
  if(mode==='kiosk'){const {body,value}=kiosk(geometry);return Object.freeze({body,title:body*1.25,label:body*.85,caption:body*.75,footnote:Math.max(14,body*.6),value});}
  const stripBoost=geometry.ratio>=3&&geometry.short<=600?48:40;
  const body=mode==='web'?18:Math.max(stripBoost,Math.min(112,geometry.short*.052));
  const footnote=mode==='web'?14:Math.max(16,Math.min(40,geometry.short*.02));
  return Object.freeze({footnote,body,title:body*1.35,label:mode==='web'?17:Math.max(32,body*.95),caption:mode==='web'?16:Math.max(28,body*.85),value:body*1.65});
 }
 function holidays(geometry,options={}){
  const g=geometry,s=g.short,strip=g.kind==='panoramic',compact=g.kind==='compact';
  const requested=Math.max(0,Math.min(6,Math.trunc(Number(options.days)||0)));
  const stripDays=g.ratio<4.5?2:3;
  const upcomingDays=Math.min(requested,compact?0:strip?stripDays:g.width<960&&g.kind==='portrait'?4:6);
  const columns=strip?Math.min(3,upcomingDays):g.kind==='portrait'?2:3;
  const shared=header(g),head=shared.height;
  const px={head,icon:shared.icon,'date-size':shared.title,'date-meta':shared.meta,'head-pad':shared.padding,'head-side':shared.padding,'head-gap':shared.gap,'small-icon':s*.05,subtitle:Math.max(18,s*.035),name:Math.max(32,s*(strip||compact?.26:g.kind==='portrait'?.12:.09)),note:Math.max(14,s*(strip||compact?.04:.028)),'day-label':Math.max(16,s*(strip?.05:.036)),'day-name':Math.max(26,s*(strip?.17:.075)),'day-event':Math.max(14,s*(strip?.045:.032)),'card-pad':s*.022,gap:s*.016,'today-height':s*.18,'name-gap':s*.014,'event-pad':s*.012};
  return Object.freeze({geometry:g,upcomingDays,columns:Math.max(1,Math.min(columns,upcomingDays||1)),minFont:Math.max(10,s*.014),showToday:true,showUpcoming:upcomingDays>0,showUpcomingHeading:!strip,metricsColumns:compact||strip||g.kind==='portrait'?1:2,px:Object.freeze(px)});
 }

 function documentCatalog(width,height,{heading=64,count=1,folder=true}={}){
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const mode=root.document?.documentElement?.dataset?.outputMode||root.EduvizeOutputModes?.mode?.();
  // NSP category cards should use the available segment, including the shallow strip.
  if(mode==='nsp'&&folder){
   const geometry=resolve(width,height);
   const title=clamp(heading*1.25,44,82),label=clamp(title*.52,22,44);
   const gap=clamp(title*.3,16,30),minWidth=clamp(geometry.short*.8,500,900);
   const columns=Math.max(1,Math.min(count,Math.ceil((width+gap)/(minWidth+gap))));
   const rows=Math.max(1,Math.min(Math.ceil(count/columns),Math.floor((height+gap)/(Math.max(300,title*5)+gap))||1));
   const cardWidth=(width-gap*(columns-1))/columns;
   const cardHeight=Math.min((height-gap*(rows-1))/rows,clamp(cardWidth*1.5,320,1400));
   return Object.freeze({columns,rows,title,label,gap,pad:clamp(title*.6,24,52),icon:clamp(title*1.6,64,128),cardHeight,gridWidth:width});
  }
  const touch=mode==='kiosk';
  const body=touch?kiosk(resolve(root.innerWidth,root.innerHeight)).body:0;
  const title=touch?body:clamp(heading*.48,22,68),label=touch?Math.max(14,body*.7):clamp(title*.55,16,38);
  const gap=clamp(title*.4,12,28),maxWidth=clamp(title*12,300,720);
  let columns=Math.max(1,Math.ceil((width+gap)/(maxWidth+gap))||1);
  const cardWidth=(width-gap*(columns-1))/columns;
  const cardHeight=Math.min(height,clamp(cardWidth*(folder?.62:.95),folder?180:280,folder?440:680));
  const rows=Math.max(1,Math.min(Math.ceil(count/columns),Math.floor((height+gap)/(cardHeight+gap))||1));
  return Object.freeze({columns,rows,title,label,gap,pad:clamp(title*.55,14,36),icon:clamp(title*1.35,40,96),cardHeight,gridWidth:width});
 }
 root.EduvizeSegmentProfile=Object.freeze({resolve,header,text,kiosk,holidays,documentCatalog,schoolOverviewAllowed});
})(typeof window==='undefined'?globalThis:window);
