/* One physical header and text scale for equal viewport dimensions. */
(function(root){
 // One loading presentation for live previews and published pages, including
 // applications whose published header is managed by output-runtime.js.
 if(document.documentElement.dataset.kioskApp&&!document.querySelector('script[src*="/output-loading.js"]')){
  const script=document.createElement('script');
  script.src='/eduvize-styly/design-system/output-loading.js?v=20261208-shared-loading-r1';
  document.head.append(script);
 }
 const published=new URLSearchParams(root.location.search).has('edu-output'),publishedMenu=published&&document.documentElement.dataset.menuPublished==='true',publishedWeather=published&&document.documentElement.dataset.kioskApp==='weather',publishedWisdom=published&&document.documentElement.dataset.kioskApp==='wisdom',publishedGallery=published&&document.documentElement.dataset.kioskApp==='gallery',publishedDocuments=published&&document.documentElement.dataset.kioskApp==='documents',publishedNews=published&&document.documentElement.dataset.kioskApp==='news',transport=document.documentElement.dataset.kioskApp==='transport',publishedTransport=published&&transport;
 if(['school-calendar','holidays'].includes(document.documentElement.dataset.kioskApp)||published&&!publishedMenu&&!publishedWeather&&!publishedWisdom&&!publishedTransport&&!publishedGallery&&!publishedDocuments&&!publishedNews)return; // These calendars bind the same physical header tokens in their shared presentation path.
 let parentHeight=null,queued=false,lastParentLayout='',lastDayUpdateKey='';const headerStates=new WeakMap();
 function writeStyle(node,name,value,priority=''){
  value=String(value);if(node.style.getPropertyValue(name)!==value||node.style.getPropertyPriority(name)!==priority)node.style.setProperty(name,value,priority);
 }
 function headerStyle(value){const next=value==='light'?'light':'dark';if(document.documentElement.dataset.kioskHeader!==next)document.documentElement.dataset.kioskHeader=next;}
 if(!published){
  const presentation=root.EduvizePublishedOutput?.presentation;
  headerStyle(presentation?.mode==='kiosk'?(presentation.kioskLayout==='menu'?'light':'dark'):new URLSearchParams(root.location.search).get('kiosk_header'));
 }
 function fitTitles(header){
  for(const node of header.querySelectorAll('.edu-header-title,.edu-header-meta')){
   let available=node.clientWidth;
   if(!available)continue;
   let size=parseFloat(getComputedStyle(node).fontSize);
   // Measure the unwrapped label after flex/grid has reserved the icon and other content.
   for(let attempt=0;attempt<12&&node.scrollWidth>node.clientWidth+1;attempt++){
    available=node.clientWidth;
    size*=available/node.scrollWidth;
    writeStyle(node,'font-size',Math.max(1,size-.2)+'px','important');
   }
  }
 }
 const textAnchors={
  holidays:['.calendar-card .metric-value','.upcoming-day .upcoming-date'],
  weather:['.metric-value','.forecast-card h3','.hour-time','.hour-temp','.forecast-empty'],
  news:['#news .title','#news .content'],
  wisdom:['.wisdom-quotation .quote','.wisdom-quotation'],
  documents:['#browse .tile-title','#browse .doc-title','#browse .tile'],
  transport:['.departure .time','.table-header span:first-child'],
  kiosk:['#schoolContent .school-card h3','#pageContent .page-section h2','#pageContent .page-section p']
 };
 function contentInset(header,app,fallback){
  // Weather pages have different centered/scaled card anchors; keep their common header fixed.
  // News photos can sit beside the copy; the identity stays at the shared left inset.
  if(app==='weather'||app==='news'||app==='holidays'&&document.body.classList.contains('calendar-reading'))return fallback;
  if(app==='kiosk'){
   const card=document.querySelector('#schoolContent .school-card-about'),copy=card?.querySelector('.school-about-copy');
   if(card&&copy&&card.getBoundingClientRect().width)return Math.max(0,card.getBoundingClientRect().left-header.getBoundingClientRect().left+(parseFloat(getComputedStyle(copy).paddingLeft)||fallback));
  }
  for(const selector of textAnchors[app]||[]){
   const target=Array.from(document.querySelectorAll(selector)).find(node=>node.getBoundingClientRect().width>0);
   if(!target)continue;
   const style=getComputedStyle(target),rect=target.getBoundingClientRect();
   const scale=target.offsetWidth?rect.width/target.offsetWidth:1;
   return Math.max(0,rect.left-header.getBoundingClientRect().left+((parseFloat(style.borderLeftWidth)||0)+(parseFloat(style.paddingLeft)||0))*scale);
  }
  return fallback;
 }
 function htmlWeather(){return document.documentElement.dataset.kioskApp==='weather';}
 function update(){
  queued=false;if(publishedDocuments&&!root.EduvizePublishedOutput)return;
  if(published&&!publishedWisdom&&!publishedTransport&&!publishedGallery&&!publishedDocuments&&!publishedNews&&root.EduvizePublishedOutput?.presentation.mode==='nsp')return;
  const api=root.EduvizeSegmentProfile;if(!api||root.innerWidth<1||root.innerHeight<1)return;
  const wisdomPhysical=publishedWisdom?root.EduvizeWisdomPublishedHeaderMetrics:null,transportPhysical=transport?root.EduvizeTransportFrame:null;
  if(transport&&!transportPhysical)return;
  const galleryPhysical=publishedGallery?root.EduvizePublishedOutput?.metrics:null,documentsPhysical=publishedDocuments?root.EduvizePublishedOutput?.metrics:null,newsPhysical=publishedNews?root.EduvizePublishedOutput?.metrics:null,galleryViewport=document.documentElement.dataset.kioskApp==='gallery'?root.EduvizeGalleryViewport:null;
  const geometry=galleryPhysical?.geometry||documentsPhysical?.geometry||newsPhysical?.geometry||root.EduvizeDocumentsFrame?.geometry||(galleryViewport?api.resolve(galleryViewport.width,galleryViewport.height):null)||transportPhysical?.geometry|| (wisdomPhysical?api.resolve(wisdomPhysical.width,wisdomPhysical.height):api.resolve(root.innerWidth,root.innerHeight));
  const verifiedMode=document.documentElement.dataset.kioskApp==='gallery'?document.documentElement.dataset.eduOutputMode||document.documentElement.dataset.outputMode:(publishedWisdom||publishedTransport||publishedDocuments)&&document.documentElement.dataset.outputMode,mode=['web','nsp','kiosk'].includes(verifiedMode)?verifiedMode:root.EduvizeOutputModes?.mode?.()||(root.EduvizeOutputModes?.isKiosk?.()?'kiosk':'nsp');
  let metrics=galleryPhysical?.header||documentsPhysical?.header||newsPhysical?.header||wisdomPhysical?.header||api.header(geometry,mode);
  if(mode==='kiosk'&&parentHeight){const h=Math.min(parentHeight,metrics.height);metrics={...metrics,height:h,icon:h*.6,title:h*.34,meta:h*.18,padding:h*.1,gap:h*.15};}

  const weather=htmlWeather();
  if(weather){
   const low=geometry.ratio>=2.7||(metrics.height<=120&&geometry.width>=700);
   document.documentElement.dataset.weatherHeaderLayout=low?'low':'stacked';
   if(mode==='web')metrics={...metrics,title:metrics.height*(low?.36:.30),meta:metrics.height*(low?.18:.14)};
  }
  const inset=(metrics.height-metrics.icon)/2;
  metrics={...metrics,gap:inset};
  const html=document.documentElement;
  // Day Progress changes its clock every second. Its renderer owns that text;
  // repeating the shared frame calculation makes all fitted content jump.
  const dayPreview=html.dataset.kioskApp==='day-progress'&&!published;
  const dayHeader=dayPreview?document.querySelector('.edu-output-header'):null;
  const dayUpdateKey=dayPreview?JSON.stringify([geometry,metrics,mode,root.innerWidth,root.innerHeight,parentHeight,dayHeader?.clientWidth,dayHeader?.querySelector('.edu-header-title')?.textContent,html.dataset.kioskHeader]):'';
  if(dayPreview&&lastDayUpdateKey===dayUpdateKey)return;
  root.EduvizeOutputFrame?.apply?.({geometry,header:metrics,mode,interaction:root.EduvizePublishedOutput?.presentation.interaction||html.dataset.eduInteraction||root.EduvizeOutputModes?.interaction?.()});
  // Live output measures the actual segment iframe, not its scaled wrapper.
  writeStyle(html,'--edu-footer-physical-short',geometry.short+'px');
  writeStyle(html,'--edu-output-physical-vmin',geometry.short/100+'px');
  if(html.dataset.kioskApp==='gallery'||html.dataset.kioskApp==='documents'||html.dataset.kioskApp==='news'){
   root.EduvizeOutputFooter?.apply({width:geometry.width,height:geometry.height,mode,interaction:root.EduvizePublishedOutput?.presentation.interaction||html.dataset.eduInteraction||root.EduvizeOutputModes?.interaction?.()});
  }
  // Activate common output bindings before slower theme/integrity scripts finish.
  if(html.dataset.kioskApp&&!/\/(?:config(?:\.html)?|editor\.html|ucet\.html)(?:\/|$)/.test(root.location.pathname)){
   html.dataset.outputMode=mode;
   html.classList.toggle('kiosk-output',mode==='kiosk');
  }
  writeStyle(html,'--edu-header-inset',inset+'px');
  for(const [name,value] of Object.entries(metrics))writeStyle(html,'--edu-header-'+name,value+'px');
  // A cached older segment-profile.js still exposes text(); its policy remains
  // valid for all applications that loaded that older profile.
  const text=documentsPhysical?.text||newsPhysical?.text||(typeof api.textFor==='function'?api.textFor(geometry,mode,html.dataset.kioskApp,!!html.dataset.kioskStyleOnePreview):api.text(geometry,mode));
  for(const [name,value] of Object.entries(text))writeStyle(html,'--edu-text-'+name,value+'px');
  document.querySelectorAll('.edu-output-header').forEach(header=>{
   // Hidden source headers must not mutate values observed by alternate views.
   if(!header.getBoundingClientRect().width)return;
   const textInset=mode==='kiosk'?contentInset(header,html.dataset.kioskApp,inset):inset;
   // Day Progress updates its digital clock every second and fits its own title, time and date.
   // The shared header still applies geometry, but must not reset those fitted fonts on each tick.
   const dayOwnsText=html.dataset.kioskApp==='day-progress';
   const state=JSON.stringify([metrics,textInset,mode,header.clientWidth,dayOwnsText?'':header.textContent]);if(headerStates.get(header)===state)return;
   const physicalHeight=metrics.height;
   for(const name of ['height','min-height','max-height'])writeStyle(header,name,physicalHeight+'px','important');
   if(mode==='kiosk'){
    writeStyle(html,'--edu-kiosk-text-inset',textInset+'px');
    const textLeft=header.getBoundingClientRect().left+textInset;
    for(const section of document.querySelectorAll('.section-heading')){
     const rect=section.getBoundingClientRect();
     if(!rect.width||!section.offsetWidth)continue;
     const scale=rect.width/section.offsetWidth;
     writeStyle(section,'--edu-kiosk-section-inset',Math.max(0,(textLeft-rect.left)/scale)+'px');
    }

    if(html.dataset.kioskApp==='holidays')writeStyle(html,'--edu-calendar-text-inset',textInset+'px');
   }
   writeStyle(header,'padding',metrics.padding+'px '+textInset+'px','important');
   writeStyle(header,'gap',metrics.gap+'px','important');
   writeStyle(header,'flex-shrink','0','important');
   if(!dayOwnsText){
    for(const node of header.querySelectorAll('.edu-header-title'))writeStyle(node,'font-size',metrics.title+'px','important');
    for(const node of header.querySelectorAll('.edu-header-meta'))writeStyle(node,'font-size',metrics.meta+'px','important');
   }
   for(const group of header.querySelectorAll('.hero-details')){
    group.hidden=false;
    const nodes=group.querySelectorAll('.feels-like,.hero-meta');
    for(const node of nodes)node.style.fontSize=metrics.meta+'px';

   }
   if(!dayOwnsText&&(mode!=='nsp'||html.dataset.kioskApp==='gallery'||html.dataset.kioskApp==='documents'||html.dataset.kioskApp==='news'))fitTitles(header);
   header.dataset.eduHeader='shared';headerStates.set(header,state);
  });
  if(dayPreview)lastDayUpdateKey=dayUpdateKey;
 }
 function schedule(){if(publishedMenu&&!root.EduvizePublishedOutput)return;if(queued)return;queued=true;requestAnimationFrame(update);}
 root.addEventListener('resize',schedule);
 root.addEventListener('message',event=>{if(event.source!==root.parent||root.parent===root||published||root.EduvizePublishedOutput||!root.EduvizeOutputModes?.isKiosk?.())return;if(event.data?.type==='eduvize-kiosk-layout'){const state=JSON.stringify([event.data.headerStyle,event.data.menuLayout,event.data.parentMode,event.data.headerHeight,event.data.headerInset]);if(state===lastParentLayout)return;lastParentLayout=state;headerStyle(event.data.headerStyle||(event.data.menuLayout?'light':'dark'));if(event.data.parentMode)document.documentElement.classList.toggle('edu-kiosk-header-legacy',event.data.parentMode!=='kiosk');document.documentElement.classList.toggle('edu-menu-app-header',event.data.menuLayout===true);schedule();}const h=Number(event.data?.headerHeight);if(event.data?.type==='eduvize-kiosk-layout'&&Number.isFinite(h)&&h>=44&&h<=root.innerHeight*.4){parentHeight=h;schedule();}});
 function start(){
  if(root.EduvizeOutputModes?.mode?.()==='kiosk'&&document.documentElement.dataset.kioskApp==='weather'){
   const transforms=new WeakMap();
   new MutationObserver(records=>{
    for(const {target} of records){
     if(!target.matches('.weather-page'))continue;
     const key=target.style.transform+'|'+target.style.width+'|'+target.className;
     if(transforms.get(target)!==key){transforms.set(target,key);schedule();}
    }
   }).observe(document.body,{subtree:true,attributes:true,attributeFilter:['style','class']});
  }
  update();new MutationObserver(schedule).observe(document.body,{subtree:true,childList:true,characterData:true});
  root.addEventListener('load',schedule);document.fonts?.ready.then(schedule);}
 if(!publishedMenu){if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();update();}
 root.EduvizeOutputHeader=Object.freeze({update:schedule,applyNow:update,setStyle:headerStyle});
})(window);




/* One physical-segment footer policy for editor previews and publications. */
(function (root) {
 'use strict';
 function isCompact({width,height,mode}) {
  const w=Number(width),h=Number(height);
  return mode==='nsp'&&Number.isFinite(w)&&Number.isFinite(h)&&w>0&&h>0&&
   ((h<=960&&w/h>=1.5)||(w<=1200&&h<=720));
 }
 function apply({width,height,mode,interaction}) {
  const html=root.document.documentElement;
  const compact=isCompact({width,height,mode});
  html.dataset.eduFooterPolicy='physical';
  html.toggleAttribute('data-edu-footer-compact',compact);
  if(['web','nsp','kiosk'].includes(mode))html.dataset.outputMode=mode;
  html.dataset.outputInteraction=interaction==='interactive'?'interactive':'display';
  return compact;
 }
 root.EduvizeOutputFooter=Object.freeze({apply,isCompact});
})(window);

/* A single physical content rectangle for a scaled output and its live preview. */
(function(root){'use strict';
 function pixels(value,fallback){const number=parseFloat(value);return Number.isFinite(number)?number:fallback;}
 const layouts={
  news:['#news-stage','#news-items','#news-footer'],
  gallery:['body.gallery-display>main','.gallery-stage','footer'],
  wisdom:['.edu-wisdom-output #display>.panel','.wisdom-quotation','.edu-output-footer'],
  documents:['main.shell.edu-output-page','section.card',null],
  menu:['#menu-app','#menu-content','#menu-source'],
  transport:['#stage>.panel','.body','[data-edu-output-footer]'],
  holidays:['main.shell','.upcoming',null],
  'day-progress':['#day-app','.day-content',null],
  'school-calendar':['main:has(>.calendar-header)','.calendar-board','.edu-output-footer'],
  'school-systems':['main.sis-screen','.sis-board','.sis-footer'],
  weather:['main.shell','#weather-pages','footer.footer']
 };
 const grouped=new Set(['news','menu','school-calendar','school-systems','weather','day-progress','holidays']);
 let pending=null,observer=null;
 function setVariable(style,name,value,priority=''){if(style.getPropertyValue(name)!==value||style.getPropertyPriority(name)!==priority)style.setProperty(name,value,priority);}
 function footerMetrics(geometry){
  const control=Math.max(44,Math.min(76,Math.min(geometry.width,geometry.height)*.038));
  return {control,height:geometry.width<=1100?96:Math.max(80,control+4)};
 }
 function bind(){
  pending=null;
  const html=root.document.documentElement,definition=layouts[html.dataset.kioskApp];
  if(!definition||html.dataset.outputMode==='web')return;
  const frame=root.document.querySelector(definition[0]);
  if(!frame)return;
  const header=frame.querySelector('.edu-output-header');
  const footer=definition[2]&&frame.querySelector(definition[2]);
  if(!frame.querySelector(definition[1])||!header)return;
  // The school calendar authors its footer inside the board. Give the shared
  // frame direct ownership so content and footer occupy separate flex tracks.
  if(footer&&footer.parentElement!==frame)frame.append(footer);
  let contents;
  if(grouped.has(html.dataset.kioskApp)){
   let middle=frame.querySelector(':scope > .edu-shared-frame-content');
   if(!middle){middle=root.document.createElement('div');middle.className='edu-shared-frame-content';middle.dataset.eduFrameMiddle='true';header.after(middle);}
   // Existing holiday reading rules address the content shell directly.
   if(html.dataset.kioskApp==='holidays')middle.classList.add('shell');
   for(let node=header.nextElementSibling;node&&node!==middle;){const next=node.nextElementSibling;middle.append(node);node=next;}
   for(let node=middle.nextElementSibling;node&&node!==footer;){const next=node.nextElementSibling;middle.append(node);node=next;}
   contents=[middle];
  }else contents=frame.querySelectorAll(definition[1]);
  frame.classList.add('edu-shared-frame');
  if(frame.style.getPropertyValue('height')!=='var(--edu-frame-physical-height)'||frame.style.getPropertyPriority('height')!=='important')frame.style.setProperty('height','var(--edu-frame-physical-height)','important');
  header.classList.add('edu-shared-frame-header');
  for(const content of contents)content.classList.add('edu-shared-frame-content');
  if(footer){
   footer.classList.add('edu-shared-frame-footer');
   for(const name of ['height','min-height','max-height'])footer.style.setProperty(name,'var(--edu-frame-footer-height)','important');
   footer.style.setProperty('flex','0 0 var(--edu-frame-footer-height)','important');
   footer.style.setProperty('margin','var(--edu-content-footer-gap,12px) 0 0','important');
   const visible=Array.from(footer.children).some(child=>!child.hidden&&root.getComputedStyle(child).display!=='none'&&(child.textContent.trim()||child.querySelector('button:not([hidden]),a:not([hidden]),input:not([hidden])')));
   const empty=!(visible||footer.childElementCount===0&&footer.textContent.trim());
   footer.dataset.eduSharedEmpty=empty?'true':'false';
   if(empty){footer.dataset.eduFrameHidden='true';footer.style.setProperty('display','none','important');footer.style.setProperty('margin','0','important');}
   else if(footer.dataset.eduFrameHidden==='true'){delete footer.dataset.eduFrameHidden;footer.style.removeProperty('display');footer.style.removeProperty('margin');}
  }
 }
 function scheduleBind(){if(pending!==null)return;pending=root.requestAnimationFrame(bind);}
 function apply({geometry,header,mode,interaction}){
  if(!geometry||!header||mode==='web')return;
  const html=root.document.documentElement;
  setVariable(html.style,'--edu-frame-physical-height',geometry.height+'px');
  setVariable(html.style,'--edu-frame-physical-width',geometry.width+'px');
  setVariable(html.style,'--edu-frame-header-height',header.height+'px');
  const footer=footerMetrics(geometry);
  setVariable(html.style,'--edu-footer-control-size',footer.control+'px','important');
  setVariable(html.style,'--edu-frame-footer-height',footer.height+'px');
  html.dataset.eduFrameInteraction=interaction==='interactive'?'interactive':'display';
  bind();
  if(!observer&&root.document.body){
   // The Day clock changes text every second, but never changes the frame
   // structure. Rebinding that structure on each tick repaints its siblings.
   const dayClock='day-progress'===html.dataset.kioskApp;
   const liveTime='#clock,#main-now,#count,#elapsed,#flow-now';
   observer=new MutationObserver(records=>{
    if(dayClock&&records.every(record=>{
     const element=record.target.nodeType===1?record.target:record.target.parentElement;
     return element?.closest(liveTime);
    }))return;
    scheduleBind();
   });
   observer.observe(root.document.body,{childList:true,characterData:true,attributes:true,attributeFilter:['hidden'],subtree:true});
  }
 }
 function contentRect({geometry,header,mode,interaction,footer=true}){
  const html=root.document.documentElement,style=root.getComputedStyle(html);
  const compact=root.EduvizeOutputFooter?.apply({width:geometry.width,height:geometry.height,mode,interaction});
  const showFooter=footer&&!(compact&&interaction==='display');
  const frame=mode==='web'?0:pixels(style.getPropertyValue('--edu-output-frame'),24);
  const headerGap=pixels(style.getPropertyValue('--edu-header-following-gap'),12);
  const footerHeight=showFooter?pixels(style.getPropertyValue('--edu-frame-footer-height'),footerMetrics(geometry).height):0;
  const footerGap=showFooter?pixels(style.getPropertyValue('--edu-content-footer-gap'),12):0;
  return Object.freeze({width:Math.max(1,geometry.width-2*frame),height:Math.max(1,geometry.height-2*frame-header.height-headerGap-footerHeight-footerGap),frame,headerGap,footerGap,footerHeight,showFooter});
 }
 root.EduvizeOutputFrame=Object.freeze({contentRect,apply});
 // A published renderer may load the shared header after the output runtime.
 const current=root.EduvizePublishedOutput;
 if(current?.metrics?.geometry&&current?.metrics?.header)apply({geometry:current.metrics.geometry,header:current.metrics.header,mode:current.presentation.mode,interaction:current.presentation.interaction});
})(window);

/* One physical catalogue geometry for document folders and gallery albums. */
(function(root){'use strict';
 const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
 function calculate(width,height,{heading=64,count=1,folder=true,mode='nsp',referenceHeading=heading}={}){
  const gap=clamp(Math.min(width,height)*.018,12,24);
  const compact=height<540;
  const minWidth=folder?300:360,preferredWidth=folder?640:520;
  let columns=clamp(Math.floor((width+gap)/(preferredWidth+gap)),1,Math.min(count,6));
  if(!folder&&count>1&&width>=minWidth*2+gap&&columns===1)columns=2;
  if(folder&&count>4&&width>=minWidth*2+gap&&columns===1)columns=2;
  const maxRows=folder?4:3,minHeight=folder?260:compact?150:Math.ceil(minWidth*1.42);
  const rows=clamp(Math.floor((height+gap)/(minHeight+gap)),1,Math.min(maxRows,Math.ceil(count/columns)));
  const slotWidth=(width-gap*(columns-1))/columns,slotHeight=(height-gap*(rows-1))/rows;
  let cardWidth,cardHeight;
  if(folder){cardWidth=Math.min(slotWidth,width<height*.9?Math.max(preferredWidth,Math.min(width,1000)):preferredWidth);cardHeight=Math.min(slotHeight,Math.max(270,cardWidth*.7),420);}
  else if(compact){cardWidth=Math.min(slotWidth,900);cardHeight=Math.min(slotHeight,240);}
  else{cardWidth=Math.min(slotWidth,preferredWidth,slotHeight/1.42);cardHeight=cardWidth*1.42;}
  const titleBase=folder&&mode!=='web'?clamp(heading*.75,30,48):clamp(referenceHeading*.65,36,46);
  const title=Math.min(titleBase,Math.max(compact?22:28,cardHeight*(folder?.17:.16)));
  const gridWidth=Math.min(width,columns*cardWidth+gap*(columns-1));
  return {columns,rows,title,label:clamp(title*.6,16,30),gap,pad:clamp(title*.46,12,28),icon:clamp(title*1.12,38,64),cardHeight,gridWidth};
 }
 function apply(host,policy,visibleRows=policy.rows){
  const values={columns:policy.columns,rows:visibleRows,gap:policy.gap+'px',pad:policy.pad+'px',title:policy.title+'px',label:policy.label+'px',icon:policy.icon+'px','card-height':policy.cardHeight+'px','grid-width':policy.gridWidth+'px'};
  for(const [key,value] of Object.entries(values))host.style.setProperty('--edu-catalog-'+key,value);
  return values;
 }
 root.EduvizeCatalogLayout=Object.freeze({calculate,apply});
})(window);
