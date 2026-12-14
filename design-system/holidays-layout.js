/* Holiday-specific binding of the shared geometry policy to presentation tokens. */
(function(root){
 function applyOutputMode(mode){
  if(!['web','nsp','kiosk'].includes(mode))throw new TypeError('Invalid Holidays output mode');
  const html=document.documentElement;
  html.dataset.outputMode=mode;
  for(const name of ['web','nsp','kiosk'])html.classList.toggle(name+'-output',mode===name);
  document.body.classList.toggle('web-mode',mode==='web');
  if(mode==='web')root.EduvizeBrand?.mount('web');
 }
 function applyPublished(main,mode,metrics){
  if(!main||!metrics?.geometry||!metrics?.header||!metrics?.text)throw new TypeError('Invalid Holidays presentation');
  applyOutputMode(mode);
  const {width:w,height:h}=metrics.geometry;
  main.style.cssText='';
  main.style.setProperty('--published-height',h+'px');
  document.documentElement.dataset.secondarySources=(mode!=='web'&&(w/h>=2.7||(w<=1200&&h<=720)))?'hidden':'visible';
  if(mode!=='web'){
   const placement=root.EduvizeNSPViewportFit?.placement?.(root.innerWidth,root.innerHeight,w,h);
   if(!placement)throw new Error('Shared output viewport unavailable');
   Object.assign(main.style,{width:w+'px',height:h+'px',minHeight:'0',position:'absolute',left:placement.left+'px',top:placement.top+'px',transform:placement.transform,transformOrigin:placement.transformOrigin});
  }
  root.EduvizeOutputFrame?.apply?.({geometry:metrics.geometry,header:metrics.header,mode,interaction:root.EduvizePublishedOutput?.presentation?.interaction});
  // Header and text tokens are bound once in present() for both entry points.
 }
 function apply(body,options,width,height){
  const policy=root.EduvizeSegmentProfile.holidays(root.EduvizeSegmentProfile.resolve(width,height),options);
  body.classList.add('ev-modern');body.dataset.segmentLayout=policy.geometry.kind;
  body.dataset.showUpcoming=String(policy.showUpcoming);body.dataset.upcomingHeading=String(policy.showUpcomingHeading);
  for(const [key,value] of Object.entries(policy.px))body.style.setProperty('--ev-'+key,value+'px');
  body.style.setProperty('--ev-columns',String(policy.columns));body.style.setProperty('--calendar-metrics-columns',String(policy.metricsColumns));
  const date=body.querySelector('#date'),year=body.querySelector('#year');
  if(date&&year&&!date.parentElement.classList.contains('calendar-date-year')){const row=document.createElement('div');row.className='calendar-date-year';date.before(row);row.append(date,year);}
  return policy;
 }
 function present(body,options,width,height){
  applyOutputMode(options.viewMode);
  const geometry=root.EduvizeSegmentProfile.resolve(width,height);
  const html=document.documentElement;
  html.style.setProperty('--ev-canvas-height',geometry.height+'px');
  html.style.setProperty('--ev-unit-vmin',geometry.short/100+'px');
  html.style.setProperty('--ev-unit-vh',geometry.height/100+'px');
  html.style.setProperty('--ev-unit-vw',geometry.width/100+'px');
  html.style.setProperty('--edu-output-physical-vmin',geometry.short/100+'px');
  const styleOne=options.viewMode==='nsp'&&(html.dataset.kioskStyleOne==='true'||Boolean(html.dataset.kioskStyleOnePreview));
  const headerGeometry=styleOne?root.EduvizeSegmentProfile.resolve(...(geometry.ratio<1?[2160,3840]:[3840,2160])):geometry;
  const header=root.EduvizeSegmentProfile.header(headerGeometry,options.viewMode);
  const inset=(header.height-header.icon)/2;
  for(const [key,value] of Object.entries({...header,inset,gap:inset}))html.style.setProperty('--edu-header-'+key,value+'px');
  const text=typeof root.EduvizeSegmentProfile.textFor==='function'?root.EduvizeSegmentProfile.textFor(geometry,options.viewMode,'holidays',styleOne):root.EduvizeSegmentProfile.text(styleOne?headerGeometry:geometry,options.viewMode);
  for(const [key,value] of Object.entries(text))html.style.setProperty('--edu-text-'+key,value+'px');
  root.EduvizeOutputFrame?.apply?.({geometry,header:root.EduvizeSegmentProfile.header(geometry,options.viewMode),mode:options.viewMode,interaction:html.dataset.outputInteraction});
  body.dataset.holidaysNarrow=String(geometry.ratio<=.75);
  body.dataset.holidaysWide=String(geometry.ratio>=3);
  body.dataset.holidaysCompactPortrait=String(geometry.width<=1000&&geometry.height>geometry.width);
  if(options.viewMode==='web'){
   body.classList.remove('ev-modern');
   body.dataset.segmentLayout='web';
   body.dataset.showUpcoming='true';
   body.dataset.upcomingHeading='true';
   return {upcomingDays:6,columns:3,minFont:12};
  }
  return apply(body,options,width,height);
 }
 function geometry(){
  return root.EduvizePublishedOutput?.metrics?.geometry||root.EduvizeSegmentProfile.resolve(root.innerWidth,root.innerHeight);
 }
function fit(body,minFont){
 fitWordColumns(body);
 body.querySelectorAll(".upcoming-date,.metric-name,.metric-note").forEach(el=>el.style.fontSize="");
 body.querySelectorAll(".upcoming-event,.upcoming-name,.metric-value").forEach(el=>{
  el.style.fontSize="";
  const parent=el.closest(".upcoming-day,.calendar-card");
  if(!parent)return;
  const base=parseFloat(getComputedStyle(el).fontSize);
  const min=minFont;
  // Measure the longest complete word using the actual rendered font.
  const canvas=document.createElement("canvas"),ctx=canvas.getContext("2d");
  const cs=getComputedStyle(el);
  ctx.font=[cs.fontStyle,cs.fontWeight,base+"px",cs.fontFamily].join(" ");
  const available=el.clientWidth-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight)-parseFloat(cs.borderLeftWidth)-parseFloat(cs.borderRightWidth);
  const words=el.textContent.trim().split(/[ \t\r\n]+/);
  const longest=Math.max(0,...words.map(w=>ctx.measureText(w).width));
  if(available>0&&longest>available){
   const target=Math.max(min,Math.floor(base*available/longest*0.96));
   el.style.setProperty("font-size",target+"px","important");
  }
  // Extremely narrow containers: prevent painting into neighboring cards.

 });
 fitCardText(body,minFont);
 fitHierarchy(body);
 for(const role of ['.upcoming-date','.upcoming-name','.upcoming-event']){
  const elements=[...body.querySelectorAll(role)];if(!elements.length)continue;
  const size=Math.min(...elements.map(e=>parseFloat(getComputedStyle(e).fontSize)));
  elements.forEach(e=>e.style.setProperty('font-size',size+'px','important'));
 }
}

function fitWordColumns(body){
 const grid=body.querySelector('.upcoming-grid');if(!grid||!grid.clientWidth)return;
 grid.style.removeProperty('grid-template-columns');grid.style.removeProperty('grid-template-rows');
 const cards=[...grid.querySelectorAll('.upcoming-day')];if(!cards.length)return;
 // The panoramic reading panel has one shallow row for its three next days.
 // Measuring words at their initial display size can otherwise collapse it
 // to two or three rows before the text fitter has a chance to reduce type.
 if(body.classList.contains('calendar-reading')&&body.dataset.segmentLayout==='panoramic'&&cards.length<=3){
  grid.style.setProperty('grid-template-columns','repeat('+cards.length+',minmax(0,1fr))','important');
  grid.style.setProperty('grid-template-rows','minmax(0,1fr)','important');
  return;
 }
 const style=getComputedStyle(grid),gap=parseFloat(style.columnGap)||0;
 const desired=Math.max(1,style.gridTemplateColumns.split(/\s+/).length);
 const ctx=document.createElement('canvas').getContext('2d');let minimum=0;
 for(const card of cards){
  const cardStyle=getComputedStyle(card);const padding=(parseFloat(cardStyle.paddingLeft)||0)+(parseFloat(cardStyle.paddingRight)||0)+2;
  for(const el of card.querySelectorAll('.upcoming-date,.upcoming-name,.upcoming-event')){
   const cs=getComputedStyle(el);ctx.font=[cs.fontStyle,cs.fontWeight,cs.fontSize,cs.fontFamily].join(' ');
   const inner=(parseFloat(cs.paddingLeft)||0)+(parseFloat(cs.paddingRight)||0);
   for(const word of el.textContent.trim().split(/[ \t\r\n]+/))minimum=Math.max(minimum,ctx.measureText(word).width+padding+inner+4);
  }
 }
 const columns=Math.max(1,Math.min(desired,Math.floor((grid.clientWidth+gap)/(minimum+gap))));
 grid.style.setProperty('grid-template-columns','repeat('+columns+',minmax(0,1fr))','important');
 if(body.classList.contains('ev-modern'))grid.style.setProperty('grid-template-rows','repeat('+Math.ceil(cards.length/columns)+',minmax(0,1fr))','important');
}

function fitCardText(body,minFont){
 body.querySelectorAll('.upcoming-day,.calendar-card').forEach(card=>{
  if(!card.clientHeight)return;
  const elements=[...card.querySelectorAll('.upcoming-date,.upcoming-name,.upcoming-event,.metric-name,.metric-value,.metric-note')].filter(el=>el.offsetHeight>0);
  for(let attempt=0;attempt<24&&card.scrollHeight>card.clientHeight+1;attempt++){
   let changed=false;
   for(const el of elements){const size=parseFloat(getComputedStyle(el).fontSize),next=Math.max(minFont,size*.9);if(next<size-.1){el.style.setProperty('font-size',next+'px','important');changed=true;}}
   if(!changed)break;
  }
 });
}

 // Refit after text wrapping, asynchronous typefaces and subsequent calendar updates.
 function observe(body,getMinFont){
  let queued=false;
  function schedule(){if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;fit(body,getMinFont());});}
  const observer=new MutationObserver(schedule);
  const shell=body.querySelector('.shell');
  if(shell)observer.observe(shell,{subtree:true,childList:true,characterData:true});
  document.fonts?.ready.then(schedule);document.fonts?.addEventListener('loadingdone',schedule);
  return ()=>{observer.disconnect();document.fonts?.removeEventListener('loadingdone',schedule);};
 }
 // Compare actual sizes after content fitting, including unusually long today's names.
 function fitHierarchy(body){
  if(body.classList?.contains('calendar-reading'))return;
  const today=[body.querySelector('.holiday-feature-title'),body.querySelector('#names')].find(el=>el&&el.offsetHeight);
  if(!today)return;
  const ceiling=Math.min(72,parseFloat(getComputedStyle(today).fontSize)*.8);
  body.querySelectorAll('.upcoming-name,.upcoming-event,.upcoming-date').forEach(element=>{
   if(parseFloat(getComputedStyle(element).fontSize)>ceiling)element.style.setProperty('font-size',ceiling+'px','important');
  });
 }
 root.EduvizeHolidaysLayout=Object.freeze({apply,present,geometry,applyOutputMode,applyPublished,fit,observe,fitHierarchy});
})(window);
