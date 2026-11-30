/* Explicit published-output lifecycle. Applications own rendering and live data adapters. */
(function(root){'use strict';
 const roles={background:'--ev-bg',text:'--ev-text',muted:'--ev-muted',surface:'--ev-surface',primary:'--ev-primary',primaryText:'--ev-primary-text',secondary:'--ev-secondary',secondaryText:'--ev-secondary-text',accent:'--ev-accent',border:'--ev-border'},activePagers=new WeakMap();
 function applyOuterFrame(){
  const html=root.document.documentElement,embedded=html.dataset.kioskEmbedded==='true';
  if(html.dataset.outputMode==='kiosk'&&html.dataset.kioskApp==='kiosk'){
   const host=root.document.querySelector('main.wrap');
   if(host)host.style.setProperty('padding',root.document.body.classList.contains('embedded-subpage')?'0':'24px','important');
  }
  for(const header of root.document.querySelectorAll('.edu-output-header')){
   if(!header.getBoundingClientRect().width)continue;
   const frame=header.closest('.web-shell')||header.closest('.page')||header.closest('#news-stage')||header.closest('main');
   if(!frame||frame.classList.contains('wrap'))continue;
   frame.style.setProperty('padding',embedded?'0':html.dataset.kioskApp==='transport'?'var(--transport-pad,16px)':'24px','important');
   frame.style.setProperty('box-sizing','border-box','important');
   header.style.setProperty('margin','0','important');
   if(frame.classList.contains('web-shell')){
    const inner=header.closest('main');
    if(inner&&inner!==frame){inner.style.setProperty('padding','0','important');inner.style.setProperty('margin','0','important');}
   }
  }
 }
 function applyNspHeader(metrics){
  const html=root.document.documentElement,head=metrics.header,inset=(head.height-head.icon)/2;
  for(const [key,value] of Object.entries({...head,inset,gap:inset}))html.style.setProperty('--edu-header-'+key,value+'px');
  for(const [key,value] of Object.entries(metrics.text))html.style.setProperty('--edu-text-'+key,value+'px');
  applyOuterFrame();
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
 }
 function embeddedSnapshot(snapshot){
  delete root.document.documentElement.dataset.kioskEmbedded;
  if(snapshot.presentation?.mode!=='kiosk'||root.parent===root)return snapshot;
  let context;
  try{if(root.parent.location.origin===root.location.origin)context=root.parent.EduvizeKioskCanonicalRuntime?.embeddedPresentationFor(root);}catch{}
  if(!context)return snapshot;
  root.document.documentElement.dataset.kioskEmbedded='true';
  return {...snapshot,presentation:{...snapshot.presentation,kioskLayout:context.kioskLayout,geometry:context.geometry}};
 }
 function passiveNspSnapshot(snapshot){
  const p=snapshot.presentation,g=p?.geometry;
  if(p?.mode!=='nsp'||!g)return snapshot;
  const rect=root.EduvizeNSPLayouts?.layouts[g.orientation]?.[g.layoutId]?.[g.segmentId-1];
  if(!rect)return snapshot;
  const tiny=g.orientation==='landscape'&&g.layoutId===6&&g.segmentId===3;
  return tiny||rect[0]/rect[1]>=3.3?{...snapshot,presentation:{...p,interaction:'display'}}:snapshot;
 }
 function presentation(snapshot){
  const saved=snapshot.presentation,p=root.document.documentElement.hasAttribute('data-edu-display-only')?{...saved,interaction:'display'}:saved,g=p.geometry,profile=root.EduvizeSegmentProfile;
  if(!p||!['web','nsp','kiosk'].includes(p.mode)||!['display','interactive'].includes(p.interaction))throw Error('Invalid presentation');
  let width=root.innerWidth,height=root.innerHeight;
  if(p.mode==='nsp'){
   if(g?.registryId!=='nsp-4k'||g.registryVersion!==1)throw Error('Unknown geometry');
   const rect=root.EduvizeNSPLayouts?.layouts[g.orientation]?.[g.layoutId]?.[g.segmentId-1];
   if(!rect)throw Error('Unknown segment');[width,height]=rect;
  }else if(p.mode==='kiosk'){
   if(g?.registryId!=='kiosk-viewport'||g.registryVersion!==1||!(g.width>=240&&g.height>=240)||!['menu','tiles'].includes(p.kioskLayout))throw Error('Invalid viewport');
   width=g.width;height=g.height;
  }else if(g!==null)throw Error('Invalid web geometry');
  if(!profile)throw Error('Load shared segment-profile.js before published runtime');
  const geometry=profile.resolve(width,height),metrics=Object.freeze({geometry,header:profile.header(geometry,p.mode),text:profile.text(geometry,p.mode)});
  if(p.mode==='kiosk')root.document.documentElement.dataset.kioskHeader=p.kioskLayout==='menu'?'light':'dark';
  root.document.documentElement.dataset.outputMode=p.mode;
  root.document.documentElement.dataset.outputInteraction=p.interaction;
  root.EduvizePublishedOutput=Object.freeze({id:snapshot.id,presentation:p,metrics});
  if(p.mode==='nsp')applyNspHeader(metrics);
  else if(p.mode==='kiosk')applyOuterFrame();
  // Read-only facade for renderers; it cannot generate URLs or read local preferences.
  function autoplay(host,advance,seconds=12){if(!host||typeof advance!=='function')return()=>{};let timer;const stop=()=>root.clearInterval(timer);timer=root.setInterval(()=>{if(!host.isConnected){stop();return;}if(!root.document.hidden&&p.interaction==='display')advance();},Math.max(3,Math.min(120,Number(seconds)||12))*1000);return stop;}
  function pager(nav,seconds=12){if(p.mode==='web'||!nav)return()=>{};if(activePagers.has(nav))return activePagers.get(nav);const cancel=autoplay(nav,()=>{const buttons=nav.querySelectorAll('button');if(buttons.length<2)return;if(!buttons[buttons.length-1].disabled)buttons[buttons.length-1].click();else{let limit=500;while(!buttons[0].disabled&&limit--)buttons[0].click();}},seconds),stop=()=>{cancel();activePagers.delete(nav);};activePagers.set(nav,stop);return stop;}
  root.EduvizeOutputModes=Object.freeze({mode:()=>p.mode,isKiosk:()=>p.mode==='kiosk',interaction:()=>p.interaction,isInteractive:()=>p.interaction==='interactive',autoplay,pager});
  return metrics;
 }
 function start(options){
  const outputId=options.outputId||new URL(root.location.href).searchParams.get('edu-output');
  if(!/^[a-f0-9]{32}$/.test(outputId||''))throw new TypeError('Published output ID required');
  if(typeof options.render!=='function'||typeof options.clear!=='function')throw new TypeError('render and clear hooks required');
  const origin=root.location.origin;
  if(!['https://test.skola.eduvize.cz',(location.origin+"")].includes(origin))throw new TypeError('Eduvize origin required');
  const controller=new AbortController(),client=root.EduvizeOutputClient.create({origin,signal:controller.signal});
  let stopped=false,running=false,revision=null,lastLayout='',lastSuccess=Date.now(),renderAbort=null,headerFrame=0,bootstrapUsed=false;
  const headerObserver=new MutationObserver(()=>{
   const mode=root.EduvizePublishedOutput?.presentation.mode;
   if(headerFrame||!['nsp','kiosk'].includes(mode))return;
   headerFrame=root.requestAnimationFrame(()=>{headerFrame=0;if(stopped)return;if(mode==='nsp')applyNspHeader(root.EduvizePublishedOutput.metrics);else applyOuterFrame();});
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
    const displayed=passiveNspSnapshot(embeddedSnapshot(snapshot)),layout=JSON.stringify(displayed.presentation);
    if(revision!==snapshot.publishedRevision||layout!==lastLayout){rendering=true;renderAbort?.abort();renderAbort=new AbortController();const metrics=presentation(displayed);await bounded(()=>options.onPresentation?.(displayed.presentation,metrics));await bounded(()=>options.render(displayed,metrics,{signal:renderAbort.signal}));if(displayed.presentation.mode==='nsp')applyNspHeader(metrics);else if(displayed.presentation.mode==='kiosk')applyOuterFrame();revision=snapshot.publishedRevision;lastLayout=layout;rendering=false;}
    else if(displayed.presentation.mode==='nsp')applyNspHeader(root.EduvizePublishedOutput.metrics);
    else if(displayed.presentation.mode==='kiosk')applyOuterFrame();
    lastSuccess=Date.now();options.onReady?.(displayed);
    const themeResult=await themePromise;
    if(stopped)return;
    if(themeResult.error){options.onError?.(themeResult.error);return;}
    const theme=themeResult.value;
    for(const key of Object.keys(roles))if(!/^#[a-f0-9]{6}$/i.test(theme.colors?.[key]||''))throw Error('Invalid theme');
    for(const [key,variable] of Object.entries(roles))root.document.documentElement.style.setProperty(variable,theme.colors[key]);
    for(const [group,key,variable,max] of [['controls','heightPx','--ev-control-height',80],['controls','radiusPx','--ev-control-radius',80],['cards','radiusPx','--ev-card-radius',80],['icons','radiusPx','--ev-icon-radius',24]]){const value=theme[group]?.[key];if(Number.isInteger(value)&&value>=0&&value<=max)root.document.documentElement.style.setProperty(variable,value+'px');}
   }catch(error){
    if(stopped)return;
    if(error.status===401||error.status===404||error.status===410||error.status===403){stop();options.clear(error);}
    // A failed read does not invalidate content that was already verified and rendered.
    // A failed render needs a new generation, while a prolonged outage still clears it.
    else {if(rendering||Date.now()-lastSuccess>300000){renderAbort?.abort();revision=null;lastLayout='';if(!rendering)options.clear(error);}options.onError?.(error);}
   }finally{running=false;}
  }
  const visibility=()=>{if(!root.document.hidden)refresh();};
  const resize=()=>{if(!stopped&&root.parent!==root)void refresh();};
  const timer=root.setInterval(()=>{if(!root.document.hidden)refresh();},60000);
  function stop(){if(stopped)return;stopped=true;root.clearInterval(timer);root.cancelAnimationFrame(headerFrame);headerObserver.disconnect();root.document.removeEventListener('visibilitychange',visibility);root.removeEventListener('resize',resize);controller.abort();renderAbort?.abort();}
  root.document.addEventListener('visibilitychange',visibility);refresh();
  root.addEventListener('resize',resize);
  return Object.freeze({refresh,stop,outputId});
 }
 root.EduvizeOutputRuntime=Object.freeze({start});
})(typeof window==='undefined'?globalThis:window);
