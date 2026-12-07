/* Presentation comes exclusively from the server snapshot; metrics remain shared. */
(function(root){
 let presentation=null,titleBaseSize=0;
 function fitTitle(){
  const title=document.querySelector('.edu-output-header .edu-header-title');
  if(!title||!titleBaseSize)return;
  title.style.setProperty('font-size',titleBaseSize+'px','important');
  const available=title.clientWidth;
  if(!available||title.scrollWidth<=available+1)return;
  const minimum=Math.max(14,titleBaseSize*.72);
  const fitted=Math.max(minimum,Math.floor(titleBaseSize*available/title.scrollWidth)-1);
  title.style.setProperty('font-size',fitted+'px','important');
 }
 function inKiosk(){
  try{return root.parent!==root&&root.parent.location.origin===root.location.origin&&root.parent.document.documentElement.dataset.kioskApp==='kiosk';}
  catch{return false;}
 }
 function resize(){
  if(!presentation)return;
  const {mode,geometry:g,interaction}=presentation,main=document.querySelector('main'),profile=root.EduvizeSegmentProfile;
  if(mode==='nsp'){
   const rect=root.EduvizeNSPLayouts?.layouts?.[g?.orientation]?.[g?.layoutId]?.[g?.segmentId-1];
   if(!rect||!root.EduvizeGallery.segmentAllowed(...rect,g.orientation,g.layoutId,g.segmentId))throw Error('Tento segment je pro galerii příliš malý nebo úzký.');
  }
  const projected=document.documentElement.dataset.kioskStyleOne==='true'||!!document.documentElement.dataset.kioskStyleOnePreview,embedded=inKiosk(),displayMode=embedded&&!projected?'kiosk':mode;
  const previewOrientation=document.documentElement.dataset.kioskStyleOnePreview?new URLSearchParams(root.location.search).get('segment_orientation'):null;
  const geometry=['landscape','portrait'].includes(previewOrientation)?{...g,orientation:previewOrientation}:g;
  let width=root.innerWidth,height=root.innerHeight;
  if(projected&&root.EduvizePublishedOutput?.metrics.geometry){const size=root.EduvizePublishedOutput.metrics.geometry;width=size.width;height=size.height;}
  else if(!embedded&&mode==='nsp'){
   const size=root.EduvizeNSPLayouts.layouts[geometry.orientation]?.[geometry.layoutId]?.[geometry.segmentId-1];
   if(!size)throw Error('Nepodporovaný segment publikace.');[width,height]=size;
  }else if(!embedded&&mode==='kiosk'){width=g.width;height=g.height;}
  const geo=profile.resolve(width,height),shared=projected?root.EduvizePublishedOutput?.metrics:null,header=shared?.header||profile.header(geo,displayMode),text=shared?.text||profile.text(geo,displayMode),style=main.style;
  style.setProperty('--gallery-vmin',Math.min(width,height)/100+'px');style.setProperty('--gallery-vw',width/100+'px');
  // The shared footer uses viewport units by default. Published output is
  // scaled into the browser viewport, so resolve those units from the segment.
  if(mode==='web'){
   document.documentElement.style.removeProperty('--edu-footer-control-size');
   document.documentElement.style.removeProperty('--edu-footer-text-size');
  }else{
   const vmin=Math.min(width,height)/100;
   document.documentElement.style.setProperty('--edu-footer-control-size',Math.max(48,Math.min(76,3.8*vmin))+'px');
   document.documentElement.style.setProperty('--edu-footer-text-size',Math.max(18,Math.min(28,1.5*vmin))+'px');
  }
  // The public page scales a physical segment into the browser viewport. Keep
  // its outer inset tied to that segment, as in the draft preview.
  style.setProperty('--edu-output-frame','clamp(8px, calc(var(--gallery-vmin, 1vmin) * 1.2), 24px)');
  if(mode==='web'||embedded&&!projected){style.position='';style.width='';style.height='';style.transform='';style.left='';style.top='';}
  else {Object.assign(style,{position:'absolute',left:'50%',top:'50%',width:width+'px',height:height+'px',transform:'translate(-50%,-50%) scale('+Math.min(root.innerWidth/width,root.innerHeight/height)+')',transformOrigin:'center'});}
  for(const [key,value] of Object.entries(header))style.setProperty('--edu-header-'+key,value+'px');
  for(const [key,value] of Object.entries(text))style.setProperty('--edu-text-'+key,value+'px');
  const heading=document.querySelector('.edu-output-header'),title=document.querySelector('.edu-header-title');
  // Match the established preview's shared output-header metrics exactly.
  const inset=(header.height-header.icon)/2;
  for(const name of ['height','min-height','max-height'])heading.style.setProperty(name,header.height+'px','important');
  heading.style.setProperty('padding',header.padding+'px '+inset+'px','important');heading.style.setProperty('gap',inset+'px','important');heading.style.setProperty('flex-shrink','0','important');
  titleBaseSize=header.title;
  fitTitle();
  if(document.documentElement.dataset.kioskStyleOnePreview)document.documentElement.dataset.kioskHeader=document.documentElement.dataset.kioskStyleOnePreview==='menu'?'light':'dark';
  else if(document.documentElement.dataset.kioskStyleOne!=='true')document.documentElement.dataset.kioskHeader=displayMode==='kiosk'&&presentation.kioskLayout==='menu'?'light':'dark';
  document.documentElement.dataset.eduOutputMode=displayMode;document.documentElement.dataset.eduInteraction=interaction;
  const controls=document.querySelector('.gallery-controls'),readOnly=interaction!=='interactive';
  controls.hidden=readOnly;
  document.querySelector('#page-info-static').hidden=!readOnly;
  for(const button of controls.querySelectorAll('button'))button.hidden=readOnly;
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
