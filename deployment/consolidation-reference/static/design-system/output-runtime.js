/* Explicit published-output lifecycle. Applications own rendering and live data adapters. */
(function(root){'use strict';
 // Every published output uses the same Czech line-breaking rules. Pages that
 // already include the shared typography assets keep their existing load.
 for(const [file,tag,attribute] of [['typography.css','link','href'],['typography.js','script','src']]){
  if(file.endsWith('.js')&&root.EduvizeTypography)continue;
  const path='/eduvize-styly/design-system/'+file;
  if([...root.document.querySelectorAll(tag+'['+attribute+']')].some(node=>{
   try{return new URL(node.getAttribute(attribute),root.location.href).pathname===path;}catch{return false;}
  }))continue;
  const node=root.document.createElement(tag);
  if(tag==='link'){node.rel='stylesheet';node.href=path+'?v=20261215-all-outputs-r1';}
  else{node.src=path+'?v=20261215-all-outputs-r1';node.async=false;}
  root.document.head.append(node);
 }
 // Published pages without output-header.js still use the same loading state.
 if(root.document.documentElement.dataset.kioskApp&&!root.document.querySelector('script[src*="/output-loading.js"]')){
  const script=root.document.createElement('script');
  script.src='/eduvize-styly/design-system/output-loading.js?v=20261208-shared-loading-r1';
  root.document.head.append(script);
 }
 // Data checks use one operator policy across all schools. If the policy service
 // is temporarily unavailable, each application keeps its existing safe default.
 const refreshPolicy=root.EduvizeRefreshPolicy||(root.EduvizeRefreshPolicy=(()=>{
  let values={},lastLoad=0,inflight=null;
  const listeners=new Set();
  const ms=(key,fallback)=>{const seconds=values[key];return Number.isInteger(seconds)&&seconds>=15&&seconds<=7200?seconds*1000:fallback;};
  const load=()=>{
   if(inflight)return inflight;
   if(Date.now()-lastLoad<60000)return Promise.resolve(values);
   lastLoad=Date.now();
   inflight=root.fetch('/api/design-system/refresh-intervals',{cache:'no-store',credentials:'same-origin'}).then(response=>response.ok?response.json():null).then(data=>{
    if(!data||typeof data.intervals!=='object')return values;
    values=data.intervals;
    for(const listener of listeners)listener();
    return values;
   }).catch(()=>values).finally(()=>{inflight=null;});
   return inflight;
  };
  function every(key,callback,fallback){
   let timer=0,stopped=false,delay=0;
   const arm=()=>{if(stopped)return;const next=ms(key,fallback);if(next===delay)return;root.clearInterval(timer);delay=next;timer=root.setInterval(callback,next);};
   listeners.add(arm);arm();void load();
   return()=>{stopped=true;listeners.delete(arm);root.clearInterval(timer);};
  }
  root.setInterval(()=>{if(!root.document.hidden)void load();},60000);
  return Object.freeze({ms,load,every});
 })());
 void refreshPolicy.load();
 const pageTiming=root.EduvizePageTiming||(root.EduvizePageTiming=(()=>{let extra=5,configured=false,loading=null;const used=new Set(),usedHosts=new WeakSet();const visible=()=>{try{const frame=root.frameElement;return !frame?.classList?.contains('kiosk-cached-frame')||frame.classList.contains('is-active');}catch{return true;}};const set=value=>{if(Number.isInteger(value)&&value>=0&&value<=120){extra=value;configured=true;}};const load=()=>configured?Promise.resolve():loading||(loading=root.fetch('/api/public/v1/outputs/00000000000000000000000000000000/theme',{cache:'no-store',credentials:'same-origin'}).then(r=>r.ok?r.json():null).then(v=>set(v?.firstPageExtraSeconds)).catch(()=>{}));function firstInterval(callback,ms,key){
  let timeout=0,interval=0,observer=null,stopped=false,started=false,first=true;
  let frame=null;
  try{frame=root.frameElement;}catch{}
  const cachedFrame=frame?.classList?.contains('kiosk-cached-frame')?frame:null;
  const clear=()=>{root.clearTimeout(timeout);root.clearInterval(interval);timeout=interval=0;};
  function start(){
   if(stopped||!visible())return;
   if(!started){
    started=true;
    if(key){const hosts=typeof key==='object'?usedHosts:used;if(hosts.has(key))first=false;else hosts.add(key);}
   }
   clear();
   timeout=root.setTimeout(()=>{
    timeout=0;
    if(stopped||!visible())return;
    callback();
    if(!stopped)interval=root.setInterval(()=>{if(visible())callback();},ms);
   },ms+(first?extra:0)*1000);
   first=false;
  }
  load().then(()=>{
   if(stopped)return;
   if(cachedFrame){
    observer=new MutationObserver(()=>{if(visible()){if(!timeout&&!interval)start();}else clear();});
    observer.observe(cachedFrame,{attributes:true,attributeFilter:['class']});
   }
   start();
  });
  return()=>{stopped=true;observer?.disconnect();clear();};
 }return Object.freeze({load,set,extra:()=>extra,visible,firstInterval});})());
 const roles={background:'--ev-bg',text:'--ev-text',muted:'--ev-muted',surface:'--ev-surface',primary:'--ev-primary',primaryText:'--ev-primary-text',secondary:'--ev-secondary',secondaryText:'--ev-secondary-text',accent:'--ev-accent',border:'--ev-border'},activePagers=new WeakMap();
 function applyOuterFrame(){
  const html=root.document.documentElement,embedded=html.dataset.kioskEmbedded==='true';
  // Gallery's shared output CSS owns its physical outer frame in preview and publication.
  if(html.dataset.kioskApp==='gallery')return;
  if(html.dataset.outputMode==='kiosk'&&html.dataset.kioskApp==='kiosk'){
   const host=root.document.querySelector('main.wrap');
   if(host)host.style.setProperty('padding',root.document.body.classList.contains('embedded-subpage')?'0':'24px','important');
  }
  for(const header of root.document.querySelectorAll('.edu-output-header')){
   if(!header.getBoundingClientRect().width)continue;
   const frame=header.closest('.web-shell')||header.closest('.page')||header.closest('#news-stage')||header.closest('main');
   if(!frame||frame.classList.contains('wrap'))continue;
   const physical=header.closest('.edu-shared-frame')||(header.parentElement?.querySelector(':scope > .edu-output-footer')?header.parentElement:null);
   const nested=html.dataset.outputMode!=='web'&&physical&&physical!==frame&&frame.contains(physical);
   if(html.dataset.kioskApp!=='transport')frame.style.setProperty('padding',embedded||nested?'0':'var(--edu-output-frame,24px)','important');
   frame.style.setProperty('box-sizing','border-box','important');
   if(frame.classList.contains('web-shell')){
    const inner=header.closest('main');
    if(inner&&inner!==frame){inner.style.setProperty('padding','0','important');inner.style.setProperty('margin','0','important');}
   }
  }
 }
 function applyNspHeader(metrics){
  const html=root.document.documentElement,head=metrics.header,inset=(head.height-head.icon)/2;
  if(html.hasAttribute('data-edu-viewport-shell'))return;
  for(const [key,value] of Object.entries({...head,inset,gap:inset}))html.style.setProperty('--edu-header-'+key,value+'px');
  for(const [key,value] of Object.entries(metrics.text))html.style.setProperty('--edu-text-'+key,value+'px');
  applyOuterFrame();
  // Wisdom uses the same shared header binder in its preview and publication.
  // Both calendars bind their headers through their shared presentation paths.
  if(['school-calendar','holidays','wisdom'].includes(html.dataset.kioskApp))return;
  for(const header of root.document.querySelectorAll('.edu-output-header')){
   if(!header.getBoundingClientRect().width)continue;
   for(const property of ['height','min-height','max-height'])header.style.setProperty(property,head.height+'px','important');
   header.style.setProperty('padding',head.padding+'px '+inset+'px','important');
   header.style.setProperty('gap',inset+'px','important');
   header.style.setProperty('font-family','var(--edu-admin-font,system-ui)','important');
   header.style.setProperty('flex-shrink','0','important');
   for(const title of header.querySelectorAll('.edu-header-title')){
    title.style.setProperty('font-size',head.title+'px','important');
    title.style.setProperty('margin','0','important');
    title.style.setProperty('white-space','normal','important');
    title.style.setProperty('overflow-wrap','anywhere','important');
    title.style.setProperty('line-height','1.12','important');
   }
   for(const meta of header.querySelectorAll('.edu-header-meta')){
    meta.style.setProperty('font-size',head.meta+'px','important');
    meta.style.setProperty('margin','0','important');
   }
   for(const meta of header.querySelectorAll('.hero-details .feels-like,.hero-details .hero-meta'))meta.style.setProperty('font-size',head.meta+'px','important');
   for(const icon of header.querySelectorAll('.edu-app-icon,[data-edu-app-icon],.header-icon,.head-icon')){
    icon.style.setProperty('width',head.icon+'px','important');
    icon.style.setProperty('height',head.icon+'px','important');
    icon.style.setProperty('min-width',head.icon+'px','important');
    icon.style.setProperty('flex','0 0 '+head.icon+'px','important');
    icon.style.setProperty('box-sizing','border-box','important');
    icon.style.setProperty('padding','0','important');
    icon.style.setProperty('display','inline-grid','important');
    icon.style.setProperty('place-items','center','important');
    icon.style.setProperty('background','var(--ev-secondary)','important');
    icon.style.setProperty('color','var(--ev-secondary-text)','important');
    icon.style.setProperty('border-radius','var(--ev-icon-radius,10px)','important');
   }
   header.dataset.eduHeader='shared';
  }
  root.EduvizeGalleryPublishedView?.fitTitle?.();
 }
 async function embeddedSnapshot(snapshot){
  delete root.document.documentElement.dataset.kioskEmbedded;
  if(root.parent===root)return snapshot;
  // The kiosk's own full-screen viewport is an iframe inside its verified
  // publication wrapper. It is not a content button and has no contentFrame.
  const params=new URLSearchParams(root.location.search);
  if(root.document.documentElement.dataset.kioskApp==='kiosk'&&params.get('edu-kiosk-viewport')==='1'&&!params.has('embedded_page'))return snapshot;
  let host;
  try{if(root.parent.location.origin===root.location.origin)host=root.parent.EduvizeKioskCanonicalRuntime;}catch{}
  if(!host?.embeddedPresentationFor)return snapshot;
  // The Kiosk menu can lay out its content iframe after the child has fetched
  // its publication. Wait for the real viewport before selecting typography.
  let context=host.embeddedPresentationFor(root);
  const deadline=root.performance.now()+5000;
  while(!context&&root.performance.now()<deadline){
   await new Promise(resolve=>root.setTimeout(resolve,50));
   context=host.embeddedPresentationFor(root);
  }
  if(!context)throw Error('Kiosk viewport unavailable');
  root.document.documentElement.dataset.kioskEmbedded='true';
  return {...snapshot,presentation:{...snapshot.presentation,mode:'kiosk',interaction:context.interaction,kioskLayout:context.kioskLayout,geometry:context.geometry}};
 }
 function kioskStyleOne(snapshot){
  const p=snapshot.presentation,g=p?.geometry;
  if(p?.mode!=='kiosk'||snapshot.appId==='kiosk'||snapshot.appId==='player'||root.document.documentElement.dataset.kioskEmbedded==='true'&&['school-systems','gallery'].includes(snapshot.appId)){
   delete root.document.documentElement.dataset.kioskStyleOne;
   return snapshot;
  }
  if(!g||!['landscape','portrait'].includes(g.orientation)||!['menu','tiles'].includes(p.kioskLayout))throw Error('Invalid kiosk presentation');
  // Keep the publication and its source settings intact. Only the displayed
  // presentation uses the already established NSP Style 1 layout.
  const presentation={mode:'nsp',geometry:{registryId:'nsp-4k',registryVersion:1,orientation:g.orientation,layoutId:1,segmentId:1},interaction:p.interaction};
  const html=root.document.documentElement;
  html.dataset.kioskStyleOne='true';
  html.dataset.kioskHeader=p.kioskLayout==='menu'?'light':'dark';
  let viewport=g;
  try{
   if(root.parent!==root&&root.parent.location.origin===root.location.origin&&root.parent.EduvizePublishedOutput?.id===snapshot.id&&root.parent.document.documentElement.dataset.kioskStyleOne==='true'){
    const parent=root.parent.EduvizePublishedOutput.metrics.geometry;
    viewport={...g,width:parent.width,height:parent.height};
   }
  }catch{}
  return {...snapshot,presentation,kioskViewport:viewport};
 }
 function effectiveInteraction(snapshot){
  const p=snapshot.presentation;
  let display=root.document.documentElement.hasAttribute('data-edu-display-only');
  if(p?.mode==='nsp'&&!display){
   const g=p.geometry,rect=root.EduvizeNSPLayouts?.layouts?.[g?.orientation]?.[g?.layoutId]?.[g?.segmentId-1];
   if(rect)display=!root.EduvizeNSPLayouts.interactionAllowed(...rect,snapshot.appId,'nsp');
  }
  return display&&p?.interaction!=='display'?{...snapshot,presentation:{...p,interaction:'display'}}:snapshot;
 }
 function presentation(snapshot){
  const saved=snapshot.presentation,p=root.document.documentElement.hasAttribute('data-edu-display-only')?{...saved,interaction:'display'}:saved,g=p.geometry,profile=root.EduvizeSegmentProfile;
  if(!p||!['web','nsp','kiosk'].includes(p.mode)||!['display','interactive'].includes(p.interaction))throw Error('Invalid presentation');
  let width=root.innerWidth,height=root.innerHeight;
  if(p.mode==='nsp'){
   if(g?.registryId!=='nsp-4k'||g.registryVersion!==1)throw Error('Unknown geometry');
   const rect=root.EduvizeNSPLayouts?.layouts[g.orientation]?.[g.layoutId]?.[g.segmentId-1];
   if(!rect)throw Error('Unknown segment');[width,height]=rect;
   if(root.document.documentElement.dataset.kioskStyleOne==='true'){
    const source=snapshot.kioskViewport;
    if(source?.width>=240&&source?.height>=240){
     // Keep the Style 1 design scale and its card capacity. Adapt only its
     // canvas aspect ratio to the kiosk's real content rectangle.
     if(g.orientation==='landscape')height=width*source.height/source.width;
     else width=height*source.width/source.height;
    }
   }
  }else if(p.mode==='kiosk'){
   if(g?.registryId!=='kiosk-viewport'||g.registryVersion!==1||!(g.width>=240&&g.height>=240)||!['menu','tiles'].includes(p.kioskLayout))throw Error('Invalid viewport');
   width=g.width;height=g.height;
  }else if(g!==null)throw Error('Invalid web geometry');
  if(!profile)throw Error('Load shared segment-profile.js before published runtime');
  const geometry=profile.resolve(width,height);
  if(p.mode!=='web')root.document.documentElement.style.setProperty('--edu-output-physical-vmin',geometry.short/100+'px');
  const styleOne=p.mode==='nsp'&&root.document.documentElement.dataset.kioskStyleOne==='true';
  let header=profile.header(geometry,p.mode);
  if(p.mode==='nsp'&&root.document.documentElement.dataset.kioskStyleOne==='true'){
   const base=root.EduvizeNSPLayouts.layouts[g.orientation][1][0],reference=profile.resolve(base[0],base[1]);
   header=profile.header(reference,'nsp');
  }
  // Older published pages can retain a cached segment-profile.js. Its text()
  // policy is identical for applications that predate textFor().
  const legacyGeometry=styleOne?profile.resolve(...root.EduvizeNSPLayouts.layouts[g.orientation][1][0]):geometry;
  const text=typeof profile.textFor==='function'?profile.textFor(geometry,p.mode,snapshot.appId,styleOne):profile.text(legacyGeometry,p.mode);
  const metrics=Object.freeze({geometry,header,text});
  const html=root.document.documentElement;
  // Publication uses the same physical segment length as the live iframe.
  html.style.setProperty('--edu-footer-physical-short',geometry.short+'px');
  // NSP output is a fixed physical segment in both the editor and public URL.
  // Its shared footer rules must not depend on the viewer's browser viewport.
  if(snapshot.appId!=='transport'&&p.mode==='nsp'){
   const w=geometry.width,h=geometry.height;
   html.dataset.eduCanvasWidth=w<=760?'xs':w<=1100?'sm':w<=1280?'md':'wide';
   html.dataset.eduCanvasStrip=h<=960&&w/h>=1.5?'true':'false';
  }else if(snapshot.appId!=='transport'){
   delete html.dataset.eduCanvasWidth;
   delete html.dataset.eduCanvasStrip;
  }
  if(!html.dataset.kioskApp)html.dataset.kioskApp=snapshot.appId;
  for(const mode of ['web','nsp','kiosk'])html.classList.toggle(mode+'-output',p.mode===mode);
  if(p.mode==='kiosk')for(const name of ['output-integrity.css','kiosk-reading.css']){
   if(root.document.querySelector('link[href*="/'+name+'"]'))continue;
   const style=root.document.createElement('link');style.rel='stylesheet';
   style.href='/eduvize-styly/design-system/'+name+'?v=20261215-gallery-display-r4';
   root.document.head.append(style);
  }
  if(p.mode==='kiosk')root.document.documentElement.dataset.kioskHeader=p.kioskLayout==='menu'?'light':'dark';
  html.classList.toggle('edu-menu-app-header',html.dataset.kioskHeader==='light'&&(styleOne||p.mode==='kiosk'));
  root.document.documentElement.dataset.outputMode=p.mode;
  root.document.documentElement.dataset.outputInteraction=p.interaction;
  root.document.documentElement.dataset.eduInteraction=p.interaction;
  const previousGeometry=root.EduvizePublishedOutput?.metrics?.geometry;
  root.EduvizePublishedOutput=Object.freeze({id:snapshot.id,presentation:p,metrics});
  if(previousGeometry&&(previousGeometry.width!==geometry.width||previousGeometry.height!==geometry.height))root.dispatchEvent(new Event('eduvize-output-presentation-change'));
  root.EduvizeOutputFrame?.apply?.({geometry,header,mode:p.mode,interaction:p.interaction});
  if(p.mode==='nsp')applyOutputHeader(metrics);
  else if(p.mode==='kiosk')applyOuterFrame();
  // Read-only facade for renderers; it cannot generate URLs or read local preferences.
  function autoplay(host,advance,seconds=12){if(!host||typeof advance!=='function')return()=>{};const stop=pageTiming.firstInterval(()=>{if(!host.isConnected){stop();return;}if(!root.document.hidden&&p.interaction==='display')advance();},Math.max(3,Math.min(120,Number(seconds)||12))*1000,host);return stop;}
  function pager(nav,seconds=12){if(p.mode==='web'||!nav)return()=>{};if(activePagers.has(nav))return activePagers.get(nav);const cancel=autoplay(nav,()=>{const buttons=nav.querySelectorAll('button');if(buttons.length<2)return;if(!buttons[buttons.length-1].disabled)buttons[buttons.length-1].click();else{let limit=500;while(!buttons[0].disabled&&limit--)buttons[0].click();}},seconds),stop=()=>{cancel();activePagers.delete(nav);};activePagers.set(nav,stop);return stop;}
  root.EduvizeOutputModes=Object.freeze({mode:()=>p.mode,isKiosk:()=>p.mode==='kiosk',interaction:()=>p.interaction,isInteractive:()=>p.interaction==='interactive',autoplay,pager});
  return metrics;
 }
 function applyOutputHeader(metrics){
  if(['gallery','documents','news'].includes(root.document.documentElement.dataset.kioskApp)&&root.EduvizeOutputHeader?.applyNow)root.EduvizeOutputHeader.applyNow();
  else if(root.document.documentElement.dataset.kioskApp==='transport'&&root.EduvizeOutputHeader?.update)root.EduvizeOutputHeader.update();
  else applyNspHeader(metrics);
 }
 function start(options){
  const outputId=options.outputId||new URL(root.location.href).searchParams.get('edu-output');
  if(!/^[a-f0-9]{32}$/.test(outputId||''))throw new TypeError('Published output ID required');
  if(typeof options.render!=='function'||typeof options.clear!=='function')throw new TypeError('render and clear hooks required');
  const origin=root.location.origin;
  if(!['https://test.skola.eduvize.cz',(location.origin+"")].includes(origin))throw new TypeError('Eduvize origin required');
  const controller=new AbortController(),client=root.EduvizeOutputClient.create({origin,signal:controller.signal});
  // A loaded iframe can still be fetching publication, theme, or application data.
  // The enclosing Player only reveals it once this shared render path finishes.
  const readiness=root.document.documentElement;
  readiness.dataset.eduOutputContentReady='0';
  let stopped=false,running=false,viewportPending=false,revision=null,lastLayout='',lastSuccess=Date.now(),renderAbort=null,headerFrame=0,bootstrapUsed=false;
  function markViewportShell(snapshot){root.document.documentElement.toggleAttribute('data-edu-viewport-shell',options.viewportShell?.(snapshot)===true);}
  const headerObserver=new MutationObserver(records=>{
   // The day clock changes text every second. Those changes do not alter its
   // header geometry, and reapplying the full NSP header on each tick forces
   // needless layout work in the player WebView.
   if(root.document.documentElement.dataset.kioskApp==='day-progress'&&records.every(record=>{
    const target=record.target.nodeType===1?record.target:record.target.parentElement;
    return target?.closest?.('#day-app')&&target.id!=='title';
   }))return;
   const mode=root.EduvizePublishedOutput?.presentation.mode;
   if(headerFrame||!['nsp','kiosk'].includes(mode))return;
   headerFrame=root.requestAnimationFrame(()=>{headerFrame=0;if(stopped)return;if(mode==='nsp')applyOutputHeader(root.EduvizePublishedOutput.metrics);else applyOuterFrame();});
  });
  headerObserver.observe(root.document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['hidden','class']});
  async function bounded(callback){let timer;try{return await Promise.race([Promise.resolve().then(callback),new Promise((_,reject)=>{timer=root.setTimeout(()=>reject(Error("Renderer deadline exceeded")),10000);})]);}finally{root.clearTimeout(timer);}}
  async function refresh(){
   if(stopped||running)return;running=true;
   let rendering=false;
   try{
    // Start both reads together, but publication alone is enough to render.
    // Keep the theme promise handled while the publication check is pending.
    const boot=!bootstrapUsed&&options.appId==='school-systems'&&root.EduvizeSchoolPublicBootstrap?.id===outputId?root.EduvizeSchoolPublicBootstrap:null;
    bootstrapUsed=true;
    const themePromise=boot?boot.theme:client.getPublicTheme(outputId).then(value=>({value}),error=>({error}));
    const publication=boot?await boot.snapshot:{value:await client.getPublicOutput(outputId)};
    if(publication.error)throw publication.error;
    const snapshot=publication.value;
    if(snapshot.id!==outputId||snapshot.schemaVersion!==1||!Number.isInteger(snapshot.publishedRevision)||snapshot.appId!==options.appId)throw Error('Unexpected publication');
    const expected='/api/public/v1/outputs/'+outputId+'/theme';
    if(snapshot.theme?.mode!=='profile-active'||snapshot.theme.url!==expected||snapshot.theme.refreshSeconds!==60)throw Error('Invalid theme descriptor');
    if(stopped)return;
    const themeResult=await themePromise;
    if(stopped)return;
    if(!themeResult.error){
     const theme=themeResult.value;
     pageTiming.set(theme.paginationFirstPageExtraSeconds);
     for(const key of Object.keys(roles))if(!/^#[a-f0-9]{6}$/i.test(theme.colors?.[key]||''))throw Error('Invalid theme');
     for(const [key,variable] of Object.entries(roles))root.document.documentElement.style.setProperty(variable,theme.colors[key]);
     for(const [group,key,variable,max] of [['controls','heightPx','--ev-control-height',80],['controls','radiusPx','--ev-control-radius',80],['cards','radiusPx','--ev-card-radius',80],['icons','radiusPx','--ev-icon-radius',24]]){const value=theme[group]?.[key];if(Number.isInteger(value)&&value>=0&&value<=max)root.document.documentElement.style.setProperty(variable,value+'px');}
     try{root.localStorage.setItem('eduvize-public-theme:'+outputId,JSON.stringify(theme));}catch(_){}
    }
    const embedded=await embeddedSnapshot(snapshot);
    const displayed=effectiveInteraction(kioskStyleOne(embedded));
    markViewportShell(displayed);
    const layout=JSON.stringify([displayed.presentation,displayed.kioskViewport]);
    if(revision!==snapshot.publishedRevision||layout!==lastLayout){rendering=true;renderAbort?.abort();renderAbort=new AbortController();const metrics=presentation(displayed);await bounded(()=>options.onPresentation?.(displayed.presentation,metrics));await bounded(()=>options.render(displayed,metrics,{signal:renderAbort.signal}));if(displayed.presentation.mode==='nsp')applyOutputHeader(metrics);else if(displayed.presentation.mode==='kiosk')applyOuterFrame();revision=snapshot.publishedRevision;lastLayout=layout;rendering=false;}
    else if(displayed.presentation.mode==='nsp')applyOutputHeader(root.EduvizePublishedOutput.metrics);
    else if(displayed.presentation.mode==='kiosk')applyOuterFrame();
    lastSuccess=Date.now();options.onReady?.(displayed);
    readiness.dataset.eduOutputContentReady='1';
    if(themeResult.error)options.onError?.(themeResult.error);
   }catch(error){
    if(stopped)return;
    if(error.status===401||error.status===404||error.status===410||error.status===403){stop();options.clear(error);}
    // A failed read does not invalidate content that was already verified and rendered.
    // A failed render needs a new generation, while a prolonged outage still clears it.
    else {if(rendering||Date.now()-lastSuccess>300000){renderAbort?.abort();revision=null;lastLayout='';if(!rendering)options.clear(error);}options.onError?.(error);}
   }finally{running=false;if(viewportPending&&!stopped){viewportPending=false;root.setTimeout(()=>void refresh(),0);}}
  }
  const visibility=()=>{if(!root.document.hidden)refresh();};
  const resize=()=>{
   if(stopped||root.parent===root||root.document.documentElement.dataset.weatherDraftPreview==='true')return;
   // The school renderer in a physical iframe has fixed presentation geometry.
   // Its viewport is fitted by the parent; a resize must not refetch the
   // publication. Some players emit repeated resize events at identical sizes.
   if(options.appId==='school-systems'&&['nsp','kiosk'].includes(root.EduvizePublishedOutput?.presentation.mode))return;
   if(running){viewportPending=true;return;}
   void refresh();
  };
  const publicationKey=['documents','wisdom','kiosk'].includes(options.appId)?options.appId:null;
  const poll=()=>{if(!root.document.hidden)refresh();};
  const cancelPoll=publicationKey?refreshPolicy.every(publicationKey,poll,60000):(()=>{const timer=root.setInterval(poll,60000);return()=>root.clearInterval(timer);})();
  function stop(){if(stopped)return;stopped=true;cancelPoll();root.cancelAnimationFrame(headerFrame);headerObserver.disconnect();root.document.removeEventListener('visibilitychange',visibility);root.removeEventListener('resize',resize);controller.abort();renderAbort?.abort();}
  function updatePreviewPresentation(snapshot){
   if(stopped||(root.location.search.indexOf('preview=1')<0&&root.document.documentElement.dataset.weatherDraftPreview!=='true')||outputId!=='00000000000000000000000000000000'||snapshot?.id!==outputId||snapshot.appId!==options.appId||!options.onPreviewPresentation)throw Error('Preview presentation unavailable');
   const displayed=effectiveInteraction(kioskStyleOne(snapshot));
   markViewportShell(displayed);
   const metrics=presentation(displayed);
   options.onPreviewPresentation(displayed,metrics);
   revision=displayed.publishedRevision;lastLayout=JSON.stringify([displayed.presentation,displayed.kioskViewport]);
   lastSuccess=Date.now();
  }
  root.document.addEventListener('visibilitychange',visibility);refresh();
  root.addEventListener('resize',resize);
  return Object.freeze({refresh,stop,outputId,updatePreviewPresentation});
 }
 // A draft preview has its own data transport, but must enter the same
 // presentation pipeline as a published snapshot before the app renders.
 root.EduvizeOutputRuntime=Object.freeze({start,preparePresentation:snapshot=>presentation(effectiveInteraction(snapshot))});
})(typeof window==='undefined'?globalThis:window);
