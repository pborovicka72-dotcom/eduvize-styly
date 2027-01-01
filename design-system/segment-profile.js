/* Geometry-first display policy. No template numbers or theme colors belong here. */
(function(root){
 function resolve(width,height){
  if(!(Number.isFinite(width)&&Number.isFinite(height)&&width>0&&height>0))throw Error('Neplatné rozměry segmentu');
  const short=Math.min(width,height),ratio=width/height;
  const kind=ratio>=2.7?'panoramic':short<720?'compact':ratio<.8?'portrait':ratio<1.4?'square':'landscape';
  return Object.freeze({width,height,short,ratio,kind,scale:short/720});
 }
 function canvas(geometry,mode='nsp'){
  if(mode!=='nsp')return null;
  const {width,height,ratio}=geometry;
  return Object.freeze({width:width<=760?'xs':width<=1100?'sm':width<=1280?'md':'wide',
   strip:height<=960&&ratio>=1.5});
 }
 function schoolOverviewAllowed(width,height,mode='nsp'){return mode==='kiosk'||mode==='nsp'&&width>=1200&&height>=1000&&width*height>=1900000&&width/height>=.55&&width/height<=2.65;}
 // Size the embedded application from its actual content viewport. Its kiosk
 // viewport is smaller than the full NSP canvas, but uses the same hierarchy.
 function kiosk(geometry){
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  const body=clamp(geometry.short*.044,30,78),height=clamp(geometry.short*.12,88,192);
  return Object.freeze({body,height,gap:clamp(body*.5,12,36),value:body*2.1,display:body*3.2});
 }
 function header(geometry,mode='nsp'){
  if(mode==='kiosk'){const {height}=kiosk(geometry);return Object.freeze({height,icon:height*.6,title:height*.34,meta:height*.18,padding:height*.1,gap:height*.15});}
  // Every NSP segment is a crop of the same 3840 × 2160 canvas. Keep the
  // physical header scale fixed so adjoining applications align on the panel.
  if(mode==='web'){const height=96;return Object.freeze({height,icon:height*.64,title:height*.36,meta:height*.18,padding:height*.05,gap:height*.08});}
  const height=192,icon=height*.6;
  return Object.freeze({height,icon,title:height*.28,meta:height*.15,padding:height*.05,gap:(height-icon)/2});
 }
 function text(geometry,mode='nsp'){
  if(mode==='kiosk'){const {body,value}=kiosk(geometry);return Object.freeze({body,title:body*1.25,label:body*.85,caption:body*.75,footnote:Math.max(14,body*.6),value});}
  const stripBoost=geometry.ratio>=3&&geometry.short<=600?48:40;
  const body=mode==='web'?18:Math.max(stripBoost,Math.min(112,geometry.short*.052));
  const footnote=mode==='web'?14:Math.max(16,Math.min(40,geometry.short*.02));
  return Object.freeze({footnote,body,title:body*1.35,label:mode==='web'?17:Math.max(32,body*.95),caption:mode==='web'?16:Math.max(28,body*.85),value:body*1.65});
 }
 function textFor(geometry,mode='nsp',app='',styleOne=false){
  if(mode!=='nsp'||app!=='holidays')return text(geometry,mode);
  // NSP segments share one physical canvas. Area changes text size gently;
  // content fitting handles unusually dense cards without filling spare space.
  const physical=styleOne?geometry.ratio<1?resolve(2160,3840):resolve(3840,2160):geometry;
  const area=Math.sqrt(physical.width*physical.height);
  const body=Math.max(52,Math.min(64,52+6*Math.log2(area/650)));
  const shallow=physical.height<=720;
  const description=shallow?30:Math.min(42,body*.66);
  const descriptionHeading=Math.min(48,description*1.12);
  const upcomingName=shallow?Math.min(42,body*.65):physical.ratio<.8?Math.min(74,body*1.25):Math.min(68,body*1.05);
  return Object.freeze({body,title:body*1.25,label:body*.85,caption:body*.75,footnote:24,value:body*1.65,description,'description-heading':descriptionHeading,'upcoming-name':upcomingName});
 }
 function holidays(geometry,options={}){
  const g=geometry,s=g.short,strip=g.kind==='panoramic',compact=g.kind==='compact';
  const requested=6;
  const stripDays=g.ratio<4.5?2:3;
  const upcomingDays=Math.min(requested,compact?0:strip?stripDays:g.width<960&&g.kind==='portrait'?4:6);
  const columns=strip?Math.min(3,upcomingDays):g.kind==='portrait'?2:3;
  const shared=header(g),head=shared.height;
  const px={head,icon:shared.icon,'date-size':shared.title,'date-meta':shared.meta,'head-pad':shared.padding,'head-side':shared.padding,'head-gap':shared.gap,'small-icon':s*.05,subtitle:Math.max(18,s*.035),name:Math.max(32,s*(strip||compact?.26:g.kind==='portrait'?.12:.09)),note:Math.max(14,s*(strip||compact?.04:.028)),'day-label':Math.max(16,s*(strip?.05:.036)),'day-name':Math.max(26,s*(strip?.17:.075)),'day-event':Math.max(14,s*(strip?.045:.032)),'card-pad':s*.022,gap:s*.016,'today-height':s*.18,'name-gap':s*.014,'event-pad':s*.012};
  return Object.freeze({geometry:g,upcomingDays,columns:Math.max(1,Math.min(columns,upcomingDays||1)),minFont:Math.max(10,s*.014),showToday:true,showUpcoming:upcomingDays>0,showUpcomingHeading:!strip,metricsColumns:compact||strip||g.kind==='portrait'?1:2,px:Object.freeze(px)});
 }

 function documentCatalog(width,height,{heading=64,count=1,folder=true}={}){
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const touch=root.EduvizeOutputModes?.mode?.()==='kiosk';
  // Full-viewport Documents tiles share the NSP style1 scale in both orientations.
  const referenceHeading=touch?header(resolve(root.innerWidth,root.innerHeight),'nsp').title:heading;
  const title=clamp(referenceHeading*.48,22,68),label=clamp(title*.55,16,38);
  const gap=clamp(title*.4,12,28),maxWidth=clamp(title*12,300,720);
  let columns=Math.max(1,Math.ceil((width+gap)/(maxWidth+gap))||1);
  const cardWidth=(width-gap*(columns-1))/columns;
  const cardHeight=Math.min(height,clamp(cardWidth*(folder?.62:.95),folder?180:280,folder?440:680));
  const rows=Math.max(1,Math.min(Math.ceil(count/columns),Math.floor((height+gap)/(cardHeight+gap))||1));
  return Object.freeze({columns,rows,title,label,gap,pad:clamp(title*.55,14,36),icon:clamp(title*1.35,40,96),cardHeight,gridWidth:width});
 }
 root.EduvizeSegmentProfile=Object.freeze({resolve,canvas,header,text,textFor,kiosk,holidays,documentCatalog,schoolOverviewAllowed});
})(typeof window==='undefined'?globalThis:window);

/* Text stays application-specific; loading presentation is shared. */
(function (root) {
  'use strict';
  const document = root.document;
  if (!document || !/^\/eduvize-[^/]+\/(?:index\.html|published\.html)?$/.test(root.location.pathname) &&
      !/^\/eduvize-styly\/fotogalerie\/(?:index\.html|published\.html)?$/.test(root.location.pathname)) return;
  const app = root.location.pathname.split('/')[1];
  const labels = {
    'eduvize-dokumenty': 'Načítám dokumenty…',
    'eduvize-fotogalerie': 'Načítám fotogalerii…',
    'eduvize-kiosek': 'Načítám kiosek…',
    'eduvize-skolni-kalendar': 'Načítám školní kalendář…',
    'eduvize-svatky': 'Načítám svátky…',
  };
  const stylesheet = document.createElement('link');
  stylesheet.rel = 'stylesheet';
  stylesheet.href = '/eduvize-styly/design-system/output-loading.css?v=20261203-1';
  document.head.append(stylesheet);
  const loadingText = /^(?:Načítám|Načítání|Připravuji)(?:\s|…|$)/i;
  const tracked = new WeakSet();
  function decorate(node) {
    if (!(node instanceof Element) || tracked.has(node)) return;
    tracked.add(node);
    const update = () => {
      const current = (node.textContent || '').trim();
      const active = loadingText.test(current);
      const gallery = node.classList.contains('gallery-message');
      const screen = node.parentElement === document.body;
      const label = gallery ? 'Načítám fotogalerii…' : labels[app];
      if (active && label && (gallery || screen) &&
          /(?:webovou galerii školy|publikovan(?:ý|ou|é)|Připravuji náhled|Načítám album)/i.test(current) && current !== label) {
        node.textContent = label;
      }
      node.classList.toggle('edu-output-loading', active);
      node.classList.toggle('edu-output-loading--screen', active && screen);
      node.classList.toggle('edu-output-loading--stage', active && gallery);
      node.classList.toggle('edu-output-loading--inline', active && !screen && !gallery);
    };
    update();
    new MutationObserver(update).observe(node, { childList: true, characterData: true, subtree: true });
  }
  function scan(host) {
    host.querySelectorAll('[role="status"], .gallery-message, .gallery-page-loading, #quote, #names, #holiday, #rows .message').forEach(decorate);
  }
  function init() {
    scan(document);
    const header = document.querySelector('.edu-output-header');
    if (header) {
      const position = () => {
        const visible = header.getClientRects().length > 0;
        const bottom = visible ? header.getBoundingClientRect().bottom : 0;
        document.documentElement.style.setProperty('--edu-loading-top', `${Math.max(0, Math.round(bottom))}px`);
      };
      position();
      if (root.ResizeObserver) new ResizeObserver(position).observe(header);
      const shell = header.closest('.web-shell, .shell');
      if (shell) new MutationObserver(position).observe(shell, { attributes: true, attributeFilter: ['hidden'] });
    }
    const stage = document.getElementById('stage');
    if (stage?.classList.contains('gallery-stage')) {
      new MutationObserver(() => scan(stage)).observe(stage, { childList: true });
    }
    const html = document.documentElement;
    if (html.dataset.sisOutputPending) {
      const status = document.createElement('p');
      status.textContent = 'Načítám školní informace…';
      status.setAttribute('role', 'status');
      status.setAttribute('aria-live', 'polite');
      document.body.append(status);
      decorate(status);
      const sync = () => { status.hidden = !html.dataset.sisOutputPending; };
      sync();
      new MutationObserver(sync).observe(html, { attributes: true, attributeFilter: ['data-sis-output-pending'] });
    }
    html.dataset.eduLoadingReady = '1';
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})(typeof window === 'undefined' ? globalThis : window);
