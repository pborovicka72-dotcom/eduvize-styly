/* One output shell for preview, publication and kiosk. */
(function(){
 document.body.insertAdjacentHTML('beforeend',`<main class="edu-output-page"><p id="gallery-initial-status" class="edu-output-loading edu-output-loading--canvas" data-edu-output-state="loading" role="status" aria-live="polite">Načítám fotogalerii…</p><div class="gallery-web-brand edu-output-page-brand"><img src="/eduvize-styly/design-system/assets/eduvize-logo-compact-animated.svg" alt="Eduvize"></div>
<header id="heading" class="edu-output-header edu-output-header--primary"><span class="edu-app-icon" data-edu-app-icon="gallery" aria-hidden="true"></span><h1 id="title" class="edu-header-title"></h1></header>
<section id="stage" class="gallery-stage" aria-label="Fotografie a videa"></section>
<footer class="edu-output-footer"><button id="gallery-browser-return" type="button" class="edu-pagination-button edu-gallery-albums-button" aria-label="Alba" hidden><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="6" width="17" height="14" rx="2"/><path d="M6 3h14a2 2 0 0 1 2 2v12"/><circle cx="8" cy="10" r="1"/><path d="m4 17 5-5 4 4 2-2 5 5"/></svg><span class="edu-gallery-albums-label">Alba</span></button><nav class="edu-pagination gallery-controls" aria-label="Stránkování galerie"><button id="previous" type="button" class="edu-pagination-button">← Předchozí</button><span id="page-info" class="edu-pagination-status" aria-live="polite"></span><button id="next" type="button" class="edu-pagination-button">Další →</button><button id="pause" type="button" class="edu-pagination-button" aria-label="Pozastavit přehrávání">Pozastavit</button><button id="fullscreen" type="button" class="edu-pagination-button">Celá obrazovka</button></nav></footer>
</main>`);
})();

/* Presentation comes exclusively from the server snapshot; metrics remain shared. */
(function(root){
 let presentation=null;
 function fitTitle(){root.EduvizeOutputHeader?.applyNow?.();}
 function inKiosk(){
  try{return root.parent!==root&&root.parent.location.origin===root.location.origin&&root.parent.document.documentElement.dataset.kioskApp==='kiosk';}
  catch{return false;}
 }
 function resize(){
  if(!presentation)return;
  const {mode,geometry:g,interaction}=presentation,main=document.querySelector('main');
  if(mode==='nsp'){
   const rect=root.EduvizeNSPLayouts?.layouts?.[g?.orientation]?.[g?.layoutId]?.[g?.segmentId-1];
   if(!rect||!root.EduvizeGallery.segmentAllowed(...rect,g.orientation,g.layoutId,g.segmentId))throw Error('Tento segment je pro galerii příliš malý nebo úzký.');
  }
  const projected=document.documentElement.dataset.kioskStyleOne==='true'||!!document.documentElement.dataset.kioskStyleOnePreview,embedded=inKiosk(),displayMode=embedded&&!projected?'kiosk':mode;
  const previewOrientation=document.documentElement.dataset.kioskStyleOnePreview?new URLSearchParams(root.location.search).get('segment_orientation'):null;
  const geometry=['landscape','portrait'].includes(previewOrientation)?{...g,orientation:previewOrientation}:g;
  let width=root.innerWidth,height=root.innerHeight;
  const publishedGeometry=root.EduvizePublishedOutput?.metrics.geometry;
  if((!embedded||projected)&&publishedGeometry){width=publishedGeometry.width;height=publishedGeometry.height;}
  else if(!embedded&&mode==='nsp'){
   const size=root.EduvizeNSPLayouts.layouts[geometry.orientation]?.[geometry.layoutId]?.[geometry.segmentId-1];
   if(!size)throw Error('Nepodporovaný segment publikace.');[width,height]=size;
  }else if(!embedded&&mode==='kiosk'){width=g.width;height=g.height;}
  root.EduvizeGalleryViewport=Object.freeze({width,height});
  const html=document.documentElement;
  if(mode==='nsp'){
   html.dataset.eduCanvasWidth=width<=760?'xs':width<=1100?'sm':width<=1280?'md':'wide';
   html.dataset.eduCanvasStrip=height<=960&&width/height>=1.5?'true':'false';
  }else{delete html.dataset.eduCanvasWidth;delete html.dataset.eduCanvasStrip;}
  html.style.setProperty('--edu-footer-physical-short',Math.min(width,height)+'px');
  html.style.setProperty('--edu-output-physical-vmin',Math.min(width,height)/100+'px');
  const style=main.style;
  style.setProperty('--gallery-vmin',Math.min(width,height)/100+'px');style.setProperty('--gallery-vw',width/100+'px');
  document.documentElement.dataset.galleryPresentationReady='true';
  // The shared output stylesheet owns the outer inset for every NSP segment.
  style.removeProperty('--edu-output-frame');
  if(mode==='web'||embedded&&!projected){style.position='';style.width='';style.height='';style.transform='';style.left='';style.top='';}
  else {
   // Keep the frame at the exact physical segment size used by the shared
   // geometry. The viewer may scale that frame, but cannot resize its content.
   const native=root.EduvizeNSPViewportFit.native(root.innerWidth,root.innerHeight,width,height);
   const scale=root.EduvizeNSPViewportFit.scale(root.innerWidth,root.innerHeight,width,height);
   Object.assign(style,{position:'absolute',left:native?'0':'50%',top:native?'0':'50%',width:width+'px',height:height+'px',transform:native?'none':'translate(-50%,-50%) scale('+scale+')',transformOrigin:'center'});
  }
  if(document.documentElement.dataset.kioskStyleOnePreview)document.documentElement.dataset.kioskHeader=document.documentElement.dataset.kioskStyleOnePreview==='menu'?'light':'dark';
  else if(document.documentElement.dataset.kioskStyleOne!=='true')document.documentElement.dataset.kioskHeader=displayMode==='kiosk'&&presentation.kioskLayout==='menu'?'light':'dark';
  html.dataset.eduOutputMode=displayMode;html.dataset.eduInteraction=interaction;html.dataset.outputInteraction=interaction;
  if(!root.EduvizeOutputHeader?.applyNow)throw Error('Společná hlavička galerie není dostupná.');
  root.EduvizeOutputHeader.applyNow();
  const controls=document.querySelector('.gallery-controls'),readOnly=interaction!=='interactive';
  controls.hidden=false;
  for(const button of controls.querySelectorAll('button'))button.hidden=readOnly||button.id==='pause';
 }
 function album(snapshot){
  const scope='/api/public/v1/outputs/'+snapshot.id+'/media/',media=new Map(snapshot.media.map(i=>[i.id,i])),content=snapshot.payload;
  if(content.settings?.websiteUrl){
   if(!content.webToken||!content.albumId)throw Error('Webová galerie nemá platný odkaz.');
   return {id:snapshot.id,published:true,name:content.name,settings:content.settings,items:[],profile:content.profileId||'',website:{albumId:content.albumId,token:content.webToken,source:content.settings.websiteUrl,albums:content.settings.websiteAlbumUrls?.length?content.settings.websiteAlbumUrls:[content.settings.websiteAlbumUrl].filter(Boolean)}};
  }
  return {id:snapshot.id,published:true,name:content.name,settings:content.settings,items:content.items.map(item=>{
   const asset=media.get(item.mediaId);
   if(!asset||asset.url!==scope+item.mediaId||asset.mime!==item.mime)throw Error('Neplatný publikovaný soubor.');
   return {...item,src:asset.url};
  })};
 }
 root.EduvizeGalleryPublishedView=Object.freeze({album,fitTitle,apply(value){presentation=value;resize();}});
 root.addEventListener('resize',resize);
})(window);
