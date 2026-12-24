(async()=>{
 const G=EduvizeGallery,L=EduvizeGalleryLayout,p=new URLSearchParams(location.search),$=id=>document.getElementById(id);
 const finishInitial=()=>{document.documentElement.removeAttribute('data-gallery-pending');document.documentElement.removeAttribute('data-gallery-error');document.documentElement.removeAttribute('data-gallery-preview-pending');$('gallery-initial-status').hidden=true;};
 const initialError=text=>{const status=$('gallery-initial-status');status.className='edu-output-message edu-output-message--canvas';status.dataset.eduOutputState='error';status.textContent=text;status.hidden=false;document.documentElement.removeAttribute('data-gallery-pending');document.documentElement.setAttribute('data-gallery-error','');};
 const segmentMode=(window.EduvizeOutputModes?.mode?.()||p.get('viewMode'))==='nsp';
 if(segmentMode&&p.has('segment_style')){
  const orientation=p.get('segment_orientation')||p.get('orientation')||'landscape',style=Number(p.get('segment_style')||p.get('style')||1),block=Number(p.get('segment_block')||p.get('block')||1);
  const rect=window.EduvizeNSPLayouts?.layouts?.[orientation]?.[style]?.[block-1];
  if(!rect||!G.segmentAllowed(...rect,orientation,style,block)){
   initialError('Tento segment je pro galerii příliš malý nebo úzký.');
   document.documentElement.removeAttribute('data-edu-output-loading');
   return;
  }
  if(p.get('ev_inner')!=='1')return;
 }
 let webMode=p.get('viewMode')==='web';
 let smallSegment=p.get('segment_orientation')==='landscape'&&p.get('segment_style')==='6'&&p.get('segment_block')==='3'&&p.get('ev_inner')==='1';
 let catalogEnabled=false;
 function usePresentation(value,kioskMode=value?.mode==='kiosk'){catalogEnabled=!!kioskMode;if(value){webMode=value.mode==='web';document.documentElement.dataset.outputMode=value.mode;for(const mode of ['web','nsp','kiosk'])document.documentElement.classList.toggle(mode+'-output',value.mode===mode);}if(value)smallSegment=value.mode==='nsp'&&value.geometry?.orientation==='landscape'&&Number(value.geometry.layoutId)===6&&Number(value.geometry.segmentId)===3;}
 void window.EduvizePageTiming?.load();
 let album=null,items=[],pages=[],page=0,firstPage=true,paused=false,elapsed=0,last=performance.now(),minSeconds=8,generation=0,activeVideos=[],soundGranted=false,music=null,fadeFrame=0,loading=false,pendingMedia=false,currentFrame=null,previewContent='',draftSerial=0,musicGeneration=0,zoom=1;
 let browse=null,browserObserver=null,selectedPhoto=null,selectedGroup=null;
 const interactive=()=>document.documentElement.dataset.eduInteraction==='interactive';
 const kioskCatalog=()=>catalogEnabled&&interactive();
 const albumPlayback=()=>kioskCatalog()&&(selectedGroup!==null||browse?.level==='album');
 const autoplay=()=>!kioskCatalog()||albumPlayback();
 function kioskWebsite(){try{return parent!==window&&parent.location.origin===location.origin&&parent.document.documentElement.dataset.kioskApp==='kiosk';}catch{return false;}}
 function websiteRequest(path,params){const url=new URL(G.API+'/api/gallery/'+encodeURIComponent(album.website.albumId)+'/website'+path);for(const [key,value] of Object.entries(params))if(value)url.searchParams.set(key,value);return url;}
 async function browserCatalog(pageUrl){
  const site=album.website,url=websiteRequest('/catalog',{token:site.token,source:site.source,page:pageUrl});
  const response=await fetch(url);const data=await response.json().catch(()=>({}));
  if(!response.ok)throw Error(typeof data.detail==='string'?data.detail:'Seznam alb nyní není dostupný.');
  return data;
 }
 const prefetched=new Map();let prefetchEpoch=0;
 function ensurePublicHeader(){
  const heading=$('heading');
  if(!heading)throw Error('Společná hlavička galerie není dostupná.');
  const icon=heading.querySelector('[data-edu-app-icon]');
  const mount=()=>window.EduvizeAppIcons?.mount?.(icon,'gallery');
  mount();
  if(!window.EduvizeAppIcons)document.addEventListener('DOMContentLoaded',mount,{once:true});
 }
 function stateNode(t,kind='error'){
  const e=document.createElement('p');e.className='gallery-message '+(kind==='loading'?'edu-output-loading edu-output-loading--stage':'edu-output-message edu-output-message--stage')+(kind==='hint'?' gallery-message--hint':'');
  e.dataset.eduOutputState=kind;e.textContent=t;return e;
 }
 const message=(t,kind='error')=>{$('message')?.remove();const e=stateNode(t,kind);e.id='message';$('stage').append(e);};
 function config(){const s={...G.defaults,...album.settings};s.count=Math.max(1,Math.min(6,Number(s.count)||4));s.seconds=Math.max(3,Math.min(120,Number(s.seconds)||8));s.videoMaxSeconds=Math.max(0,Math.min(3600,Number(s.videoMaxSeconds)||0));s.crop=Math.max(0,Math.min(15,Number(s.crop)||0));return s;}
 async function hydrateWebsite(next,browseInitially=false){
  if(!next.settings?.websiteUrl||next.preview)return next;
  if((kioskWebsite()||browseInitially)&&next.website&&!next.website.browse)return next;
  const site=next.website||{albumId:next.id,token:next.token,source:next.settings.websiteUrl,albums:next.settings.websiteAlbumUrls?.length?next.settings.websiteAlbumUrls:[next.settings.websiteAlbumUrl].filter(Boolean)};
  const url=new URL(G.API+'/api/gallery/'+encodeURIComponent(site.albumId)+'/website');
  url.searchParams.set('token',site.token);url.searchParams.set('source',site.source);for(const selected of site.albums||[])url.searchParams.append('album',selected);
  if(site.browse){url.searchParams.set('browse','1');if(site.parent)url.searchParams.set('parent',site.parent);}
  if(next.profile)url.searchParams.set('edu-profile',next.profile);
  const response=await fetch(url);const data=await response.json().catch(()=>({}));
  if(!response.ok)throw Error(typeof data.detail==='string'?data.detail:'Webovou galerii školy nelze načíst.');
  next.items=G.websiteOutputItems(data.albums);
  return next;
 }
 function stopMedia(media){if(!media)return;media.onplay=media.onpause=media.onended=media.onerror=media.onloadedmetadata=null;media.pause();media.removeAttribute('src');media.load();media.remove();}
 function stopMusic(){musicGeneration++;cancelAnimationFrame(fadeFrame);const old=music;music=null;stopMedia(old);}
 function playMusic(){const current=music;if(!current||paused||!soundGranted)return;current.play().catch(()=>{if(music!==current||!album||paused)return;soundGranted=false;soundButton();});}
 function playVideo(video){if(paused||!album||video.dataset.done==='1'||!activeVideos.includes(video))return;video.play().catch(()=>{if(paused||!album||video.dataset.done==='1'||!activeVideos.includes(video))return;video.muted=true;video.play().catch(()=>{if(activeVideos.includes(video))video.dataset.done='1';});soundGranted=false;soundButton();});}
 function audioVolume(){if(!music||!album)return;const current=music,s=config(),duck=s.videoSound&&activeVideos.some(v=>!v.ended&&!v.paused&&!v.muted);const target=(paused?0:(Number(s.volume)||0)/100)*(duck?.08:1);cancelAnimationFrame(fadeFrame);const start=current.volume,t0=performance.now();const step=()=>{if(music!==current||!album)return;const f=Math.min(1,(performance.now()-t0)/500);current.volume=start+(target-start)*f;if(f<1)fadeFrame=requestAnimationFrame(step);};step();}
 function soundButton(){if(!album)return;let button=document.querySelector('.gallery-sound');const s=config(),wanted=s.music||s.videoSound;if(!wanted||soundGranted){button?.remove();return;}if(!button){button=document.createElement('button');button.className='gallery-sound';button.textContent='Zapnout zvuk';button.onclick=()=>{if(!album)return;soundGranted=true;for(const v of activeVideos){v.muted=!config().videoSound;playVideo(v);}playMusic();button.remove();audioVolume();};$('stage').append(button);}}
 async function setupMusic(){stopMusic();if(webMode||kioskCatalog()&&!albumPlayback())return;const ticket=musicGeneration,sourceAlbum=album,s=config(),item=sourceAlbum.items.find(i=>i.id===s.music&&i.mime.startsWith('audio/'));if(!item)return;try{const url=await G.mediaUrl(sourceAlbum,item);if(ticket!==musicGeneration||album!==sourceAlbum)return;music=new Audio(url);music.hidden=true;music.className='gallery-music';music.loop=true;music.volume=0;$('stage').append(music);playMusic();}catch{if(ticket!==musicGeneration||album!==sourceAlbum)return;soundGranted=false;}audioVolume();}
 function prepare(){clearPrefetched();const s=config();items=album.items.filter(i=>!i.mime.startsWith('audio/')&&(s.videos||!i.mime.startsWith('video/'))&&(s.websiteUrl||i.uploadedAlbumId&&i.uploadedAlbumId!==s.uploadedAlbumIds?.[0]||s.whole||s.selection.includes(i.id)));if(!s.websiteUrl)items.sort((a,b)=>{const albums=s.uploadedAlbumIds||[],rank=albums.indexOf(a.uploadedAlbumId)-albums.indexOf(b.uploadedAlbumId);return rank|| (s.sort==='name'?a.name.localeCompare(b.name,'cs'):(a.date||'').localeCompare(b.date||''));});const n=s.style==='single'||smallSegment?1:s.count,visible=visibleItems();pages=[];if(kioskCatalog()&&!albumPlayback())pages=visible.map(item=>[item]);else if(s.websiteUrl){for(const name of [...new Set(visible.map(item=>item.websiteAlbumName))]){const group=visible.filter(item=>item.websiteAlbumName===name);for(let i=0;i<group.length;i+=n)pages.push(group.slice(i,i+n));}}else if(s.uploadedAlbumIds?.length>1){for(const id of s.uploadedAlbumIds){const group=visible.filter(item=>item.uploadedAlbumId===id);for(let i=0;i<group.length;i+=n)pages.push(group.slice(i,i+n));}}else for(let i=0;i<visible.length;i+=n)pages.push(visible.slice(i,i+n));page=Math.min(page,Math.max(0,pages.length-1));}
 function startAlbumPlayback(){page=0;firstPage=true;elapsed=0;paused=false;prepare();void show().then(()=>{if(albumPlayback())return setupMusic();});}
 function updateHeading(override){if(!album)return;if(override){$('title').textContent=override;$('title').title=override;window.EduvizeGalleryPublishedView?.fitTitle?.();return;}if(webMode){const title=String(config().displayName||'').trim()||album.name||'Fotogalerie školy';$('title').textContent=title;$('title').title=title;window.EduvizeGalleryPublishedView?.fitTitle?.();return;}const s=config(),website=!!s.websiteUrl||album.previewSourceType==='website',name=pages[page]?.[0]?.websiteAlbumName||pages[page]?.[0]?.uploadedAlbumName||(website?'Fotogalerie školy':album.name),multiple=website&&new Set(items.map(item=>item.websiteAlbumName)).size>1||!website&&new Set(items.map(item=>item.uploadedAlbumId).filter(Boolean)).size>1,custom=String(s.displayName||'').trim(),title=website&&album.preview&&!pages.length?name:multiple?name:custom&&(!website||custom!==album.name)?custom:name;$('title').textContent=title;$('title').title=title;window.EduvizeGalleryPublishedView?.fitTitle?.();}
 function updateControls(){$('pause').textContent=paused?'Pokračovat':'Pozastavit';$('pause').setAttribute('aria-label',paused?'Pokračovat v přehrávání':'Pozastavit přehrávání');const count=pages.length?(page+1)+' / '+pages.length+(p.get('local')==='1'?' · místní album':''):'';$('page-info').textContent=count;const canTurn=pages.length>1;$('previous').disabled=$('next').disabled=!canTurn;updateZoomControls();}
 function updateZoomControls(){const available=kioskCatalog()&&!!currentFrame;$('gallery-zoom-in').hidden=$('gallery-zoom-out').hidden=!available;$('gallery-zoom-in').disabled=!available||zoom>=3;$('gallery-zoom-out').disabled=!available||zoom<=1;}
 function changeZoom(delta){if(!currentFrame||!kioskCatalog())return;zoom=Math.max(1,Math.min(3,Math.round((zoom+delta)*100)/100));currentFrame.style.scale=String(zoom);currentFrame.style.transformOrigin='center center';updateZoomControls();}
 function resetZoom(){zoom=1;if(currentFrame)currentFrame.style.scale='';updateZoomControls();}
 for(const [id,label,mark,delta] of [['gallery-zoom-out','Zmenšit obrázek','−',-.25],['gallery-zoom-in','Zvětšit obrázek','+',.25]]){const button=document.createElement('button');button.id=id;button.type='button';button.textContent=mark;button.setAttribute('aria-label',label);button.title=label;button.hidden=true;button.onclick=()=>changeZoom(delta);$('fullscreen').before(button);}
 function renderChrome({title,header=true,footer=true}={}){updateHeading(title);$('heading').hidden=!header;document.querySelector('.gallery-display footer').hidden=!footer;updateControls();$('pause').hidden=kioskCatalog()&&!albumPlayback();}
 async function showBrowser(){
  if(!browse||browse.level==='album')return;
  browserObserver?.disconnect();browserObserver=null;
  const ticket=++generation,host=$('stage'),site=album.website;
  $('gallery-browser-return').hidden=true;
  loading=true;pendingMedia=true;host.replaceChildren();message('Načítám alba…','loading');currentFrame=null;
  for(const video of activeVideos)stopMedia(video);activeVideos=[];stopMusic();
  const pageUrl=browse.level==='root'?site.source:browse.year;
  try{
   const data=await browserCatalog(pageUrl);
   if(ticket!==generation)return;
   const panel=document.createElement('div');panel.className='gallery-browser';
   if(browse.level==='year'){
    const back=document.createElement('button');back.type='button';back.className='gallery-browser-back edu-navigation-button';back.textContent='← Školní roky';back.onclick=()=>{browse={level:'root'};void show();};panel.append(back);
   }
   const grid=document.createElement('div');grid.className='gallery-browser-grid edu-catalog-grid';
   for(const entry of data.entries||[]){
    const year=data.kind==='years',card=document.createElement('button');card.type='button';card.className='gallery-browser-card edu-catalog-card';
    const icon=document.createElement('span');icon.className='gallery-browser-icon edu-catalog-icon';icon.setAttribute('aria-hidden','true');icon.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M3 6a2 2 0 0 1 2-2h5l2 3h7a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>';
    const title=document.createElement('strong');title.className='edu-catalog-title';title.textContent=entry.title;
    const action=document.createElement('span');action.className='gallery-browser-action edu-catalog-foot';action.append(Object.assign(document.createElement('span'),{textContent:year?'Alba':''}),Object.assign(document.createElement('span'),{className:'arrow',textContent:'→'}));card.append(icon,title,action);
    card.onclick=async()=>{
     if(year){browse={level:'year',year:entry.url,title:entry.title};void show();return;}
     const parentUrl=browse.level==='year'?browse.year:'';
     grid.querySelectorAll('button').forEach(button=>button.disabled=true);
     const selected={level:'album',year:parentUrl,url:entry.url,title:entry.title};browse=selected;
     const original=album;album={...album,website:{...site,albums:[entry.url],browse:true,parent:parentUrl}};
     message('Načítám album…','loading');
     try{const hydrated=await hydrateWebsite(album);if(browse!==selected)return;album=hydrated;startAlbumPlayback();}
     catch(error){if(browse!==selected)return;album=original;browse=parentUrl?{level:'year',year:parentUrl}:{level:'root'};await show();message(error.message);}
    };
    grid.append(card);
   }
   const nav=document.createElement('nav');nav.className='gallery-browser-pagination edu-kiosk-pagination';nav.setAttribute('aria-label','Stránkování alb');nav.hidden=true;
   const previous=document.createElement('button'),position=document.createElement('span'),next=document.createElement('button');
   previous.type=next.type='button';previous.className=next.className='edu-pagination-button';position.className='edu-pagination-status';previous.textContent='← Předchozí';next.textContent='Další →';nav.append(previous,position,next);
   panel.append(grid,nav);host.replaceChildren(panel);renderChrome({title:data.title||String(config().displayName||'').trim()||album.name||'Fotogalerie školy',footer:false});
   let catalogPage=0;
   const layoutBrowser=()=>{
    if(!panel.isConnected)return;
    const width=panel.clientWidth,height=panel.clientHeight-(browse.level==='year'?(panel.querySelector('.gallery-browser-back')?.offsetHeight||0)+12:0);
    if(!width||!height)return;
    const heading=parseFloat(getComputedStyle($('title')).fontSize)||64;
    let policy=EduvizeCatalogLayout.calculate(width,height,{heading,count:grid.children.length,folder:true,mode:document.documentElement.dataset.outputMode});
    let capacity=policy.columns*policy.rows,pages=Math.ceil(grid.children.length/capacity);
    nav.hidden=pages<=1;
    if(!nav.hidden)policy=EduvizeCatalogLayout.calculate(width,Math.max(1,height-nav.offsetHeight-12),{heading,count:grid.children.length,folder:true,mode:document.documentElement.dataset.outputMode});
    capacity=policy.columns*policy.rows;pages=Math.ceil(grid.children.length/capacity);catalogPage=Math.min(catalogPage,Math.max(0,pages-1));nav.hidden=pages<=1;
    EduvizeCatalogLayout.apply(panel,policy,Math.ceil(Math.min(capacity,grid.children.length-catalogPage*capacity)/policy.columns));
    [...grid.children].forEach((card,index)=>{card.hidden=index<catalogPage*capacity||index>=(catalogPage+1)*capacity;});
    previous.disabled=catalogPage===0;next.disabled=catalogPage===pages-1;position.textContent=(catalogPage+1)+' / '+pages;
   };
   previous.onclick=()=>{catalogPage--;layoutBrowser();};next.onclick=()=>{catalogPage++;layoutBrowser();};
   browserObserver=new ResizeObserver(layoutBrowser);browserObserver.observe(panel);requestAnimationFrame(layoutBrowser);
   loading=false;pendingMedia=false;
  }catch(error){if(ticket!==generation)return;message(error.message);loading=false;pendingMedia=false;}
 }
 function groupId(item){return item.websiteAlbumUrl||item.uploadedAlbumId||'';}
 function albumGroups(){return [...new Set(items.map(groupId).filter(Boolean))].map(id=>{const photos=items.filter(item=>groupId(item)===id);return {id,title:photos[0]?.websiteAlbumName||photos[0]?.uploadedAlbumName||'Album',count:photos.length,cover:photos.find(item=>item.mime.startsWith('image/'))||null};});}
 function visibleItems(){return selectedGroup?items.filter(item=>groupId(item)===selectedGroup):items;}
 async function showCatalog(){
  browserObserver?.disconnect();browserObserver=null;
  const ticket=++generation,host=$('stage');
  selectedPhoto=null;loading=false;pendingMedia=false;currentFrame=null;
  const groups=albumGroups(),grouped=!browse&&selectedGroup===null&&(groups.length>1||album.previewSourceType==='website'&&groups.length>0),entries=grouped?groups:visibleItems();
  for(const video of activeVideos)stopMedia(video);activeVideos=[];stopMusic();
  $('gallery-browser-return').hidden=true;
  if(!entries.length){host.replaceChildren(stateNode('Nejsou k dispozici žádné fotografie','hint'));renderChrome({title:'Fotogalerie',footer:false});return;}
  const panel=document.createElement('div');panel.className='gallery-browser gallery-photo-catalog';
  if(browse?.level==='album'||selectedGroup!==null){const back=document.createElement('button');back.type='button';back.className='gallery-browser-back edu-navigation-button edu-gallery-albums-button';back.setAttribute('aria-label','Alba');back.innerHTML=$('gallery-browser-return').innerHTML;back.onclick=()=>{$('gallery-browser-return').click();};panel.append(back);}
  const grid=document.createElement('div');grid.className='gallery-browser-grid edu-catalog-grid';
  const covers=grouped?await Promise.all(entries.map(async item=>{if(!item.cover)return null;try{const url=await G.mediaUrl(album,item.cover),image=new Image();image.src=url;await image.decode();return url;}catch{return null;}})):[];
  if(ticket!==generation)return;
  entries.forEach((item,index)=>{
   const card=document.createElement('button');card.type='button';card.className='gallery-browser-card edu-catalog-card'+(grouped?' gallery-album-card':' gallery-photo-card');
   const thumbnail=document.createElement('span');thumbnail.className=grouped?'gallery-browser-icon edu-catalog-icon':'gallery-photo-thumbnail';
   if(grouped)thumbnail.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M3 6a2 2 0 0 1 2-2h5l2 3h7a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>';
   else if(item.mime.startsWith('image/')){
    const image=document.createElement('img');image.alt='';image.loading='lazy';image.decoding='async';
    void G.mediaUrl(album,item).then(url=>{if(ticket===generation)image.src=url;}).catch(()=>{});
    thumbnail.append(image);
   }else thumbnail.textContent='▶';
   const title=document.createElement('strong');title.className='edu-catalog-title';title.textContent=grouped?item.title:G.caption(album,item,index)||item.name||'Fotografie '+(index+1);
   const action=document.createElement('span');action.className='gallery-browser-action edu-catalog-foot';action.append(Object.assign(document.createElement('span'),{textContent:grouped?item.count+' fotografií':''}),Object.assign(document.createElement('span'),{className:'arrow',textContent:'→'}));
   if(grouped&&covers[index]){const cover=document.createElement('img');cover.className='gallery-album-background';cover.alt='';cover.src=covers[index];card.append(cover);}
   card.append(thumbnail,title,action);
   card.onclick=()=>{if(grouped){selectedGroup=item.id;selectedPhoto=null;startAlbumPlayback();}else{selectedPhoto=item.id;page=index;void show();}};
   grid.append(card);
  });
  const nav=document.createElement('nav');nav.className='gallery-browser-pagination edu-kiosk-pagination';nav.setAttribute('aria-label','Stránkování fotografií');nav.hidden=true;
  const previous=document.createElement('button'),position=document.createElement('span'),next=document.createElement('button');
  previous.type=next.type='button';previous.className=next.className='edu-pagination-button';position.className='edu-pagination-status';previous.textContent='← Předchozí';next.textContent='Další →';nav.append(previous,position,next);
  panel.append(grid,nav);host.replaceChildren(panel);renderChrome({title:grouped?'Fotogalerie':undefined,footer:false});
  let catalogPage=0;
  const layout=()=>{
   if(!panel.isConnected)return;
   const width=panel.clientWidth,height=panel.clientHeight-(panel.querySelector('.gallery-browser-back')?.offsetHeight||0)-12;
   if(!width||!height)return;
   const heading=parseFloat(getComputedStyle($('title')).fontSize)||64;
   let policy=EduvizeCatalogLayout.calculate(width,height,{heading,count:grid.children.length,folder:grouped,mode:document.documentElement.dataset.outputMode});
   let capacity=policy.columns*policy.rows,total=Math.ceil(grid.children.length/capacity);
   nav.hidden=total<=1;
   if(!nav.hidden)policy=EduvizeCatalogLayout.calculate(width,Math.max(1,height-nav.offsetHeight-12),{heading,count:grid.children.length,folder:grouped,mode:document.documentElement.dataset.outputMode});
   capacity=policy.columns*policy.rows;total=Math.ceil(grid.children.length/capacity);catalogPage=Math.min(catalogPage,Math.max(0,total-1));nav.hidden=total<=1;
   EduvizeCatalogLayout.apply(panel,policy,Math.ceil(Math.min(capacity,grid.children.length-catalogPage*capacity)/policy.columns));
   [...grid.children].forEach((card,index)=>{card.hidden=index<catalogPage*capacity||index>=(catalogPage+1)*capacity;});
   previous.disabled=catalogPage===0;next.disabled=catalogPage===total-1;position.textContent=(catalogPage+1)+' / '+total;
  };
  previous.onclick=()=>{catalogPage--;layout();};next.onclick=()=>{catalogPage++;layout();};
  browserObserver=new ResizeObserver(layout);browserObserver.observe(panel);requestAnimationFrame(layout);
 }
 function clearPrefetched(){prefetchEpoch++;for(const entry of prefetched.values())entry.image.removeAttribute('src');prefetched.clear();}
 function prepareImage(item){
  const cached=prefetched.get(item.id);if(cached)return cached;
  const image=typeof Image==='function'?new Image():document.createElement('img');image.decoding='async';
  const entry={image,url:null,ready:false,promise:null},epoch=prefetchEpoch,sourceAlbum=album;
  entry.promise=G.mediaUrl(sourceAlbum,item).then(async url=>{
   if(epoch!==prefetchEpoch||prefetched.get(item.id)!==entry)return;
   for(let attempt=0;attempt<3;attempt++){
    if(epoch!==prefetchEpoch||prefetched.get(item.id)!==entry)return;
    const source=attempt?url+(url.includes('?')?'&':'?')+'gallery-retry='+attempt:url;
    try{
     if(typeof image.decode==='function'){image.src=source;await image.decode();}
     else if('onload' in image)await new Promise((resolve,reject)=>{image.onload=resolve;image.onerror=reject;image.src=source;});
     else image.src=source;
     if('naturalWidth' in image&&!image.naturalWidth)throw Error('Prázdný obrázek');
     if(epoch!==prefetchEpoch||prefetched.get(item.id)!==entry)return;
     entry.url=source;entry.ready=true;item.width=image.naturalWidth||item.width;item.height=image.naturalHeight||item.height;return;
    }catch{if(attempt===2)throw Error('Soubor není dostupný: '+item.name);}
   }
  }).catch(error=>{if(prefetched.get(item.id)===entry)prefetched.delete(item.id);throw error;});
  prefetched.set(item.id,entry);
  while(prefetched.size>24){const [oldId,old]=prefetched.entries().next().value;prefetched.delete(oldId);old.image.removeAttribute('src');}
  return entry;
 }
 function prefetchFollowing(){
  if(pages.length<2)return;
  for(const item of pages[(page+1)%pages.length]){
   if(item.mime.startsWith('image/'))void prepareImage(item).promise.catch(()=>{});
  }
 }
 async function show(){
  if(!album)return;
  if(browse&&browse.level!=='album'){await showBrowser();return;}
  if(kioskCatalog()&&!albumPlayback()&&selectedPhoto===null){await showCatalog();return;}
  browserObserver?.disconnect();browserObserver=null;
  $('gallery-browser-return').hidden=!(browse||kioskCatalog());
  if(webMode){await showWeb();return;}
  const ticket=++generation,requestedPage=page,host=$('stage'),s=config(),group=pages[page];loading=true;pendingMedia=true;
  for(const video of activeVideos)video.pause();
  if(!group?.length){for(const video of activeVideos)stopMedia(video);activeVideos=[];currentFrame?.remove();currentFrame=null;message('Nejsou k dispozici žádné fotografie','hint');renderChrome({header:interactive()||!!s.header});loading=false;pendingMedia=false;return;}
  const candidates=group.map(item=>{
   const candidate={item,ready:false,failed:false,url:null,entry:null,promise:null};
   if(item.mime.startsWith('image/')){candidate.entry=prepareImage(item);candidate.promise=candidate.entry.promise.then(()=>{candidate.ready=!!candidate.entry.ready;}).catch(()=>{candidate.failed=true;});}
   else candidate.promise=G.mediaUrl(album,item).then(url=>{candidate.url=url;candidate.ready=true;}).catch(()=>{candidate.failed=true;});
   return candidate;
  });
  // Compose one complete page. A partial first pass changed the tile layout
  // when the remaining images arrived and made the public output flash.
  await Promise.allSettled(candidates.map(candidate=>candidate.promise));
  if(ticket!==generation)return;
  const ready=candidates.filter(candidate=>candidate.ready);
  const box={width:host.clientWidth,height:host.clientHeight},cells=L.compose(ready.map(candidate=>candidate.item),box.width,box.height,s);
  const backdrops=new Map();
  await Promise.all(cells.filter(cell=>cell.fit==='contain'&&cell.item.mime.startsWith('image/')).map(async cell=>{
   const entry=ready.find(candidate=>candidate.item===cell.item).entry;
   const backdrop=typeof Image==='function'?new Image():document.createElement('img');
   backdrop.className='gallery-backdrop';backdrop.alt='';backdrop.decoding='async';
   try{
    if(typeof backdrop.decode==='function'){backdrop.src=entry.url;await backdrop.decode();}
    else if('onload' in backdrop)await new Promise((resolve,reject)=>{backdrop.onload=resolve;backdrop.onerror=reject;backdrop.src=entry.url;});
    else backdrop.src=entry.url;
    backdrops.set(cell.item.id,backdrop);
   }catch{backdrop.removeAttribute('src');}
  }));
  if(ticket!==generation)return;
  renderReady();
  function renderReady(){
  const frame=document.createElement('div');frame.className='gallery-page';frame.setAttribute('aria-label','Stránka '+(requestedPage+1));frame.dataset.pageIndex=String(requestedPage);
  frame.galleryItems=ready.map(candidate=>candidate.item);
  const nextVideos=[];
  for(const c of cells){
   const tile=document.createElement('div');tile.className='gallery-tile';tile.dataset.item=c.item.id;Object.assign(tile.style,{left:c.x+'px',top:c.y+'px',width:c.w+'px',height:c.h+'px'});
   const candidate=ready.find(value=>value.item===c.item),video=c.item.mime.startsWith('video/'),entry=candidate.entry;
   if(entry)prefetched.delete(c.item.id);
   const media=video?document.createElement('video'):entry.image;media.className='gallery-media';media.style.objectFit=c.fit;
   if(video){media.muted=autoplay()?!s.videoSound||!soundGranted:false;media.controls=interactive();media.playsInline=true;media.preload='auto';media.dataset.done='0';media.dataset.time='-1';media.dataset.progress=String(performance.now());media.onloadedmetadata=()=>{if(media.videoWidth&&media.videoHeight){c.item.width=media.videoWidth;c.item.height=media.videoHeight;relayout();}};media.onended=()=>{media.dataset.done='1';audioVolume();};media.onplay=audioVolume;media.onpause=audioVolume;nextVideos.push(media);}else{media.alt=c.item.name;media.decoding='async';}
   const failure=()=>{if(ticket!==generation)return;media.dataset.done='1';const note=stateNode('Soubor není dostupný: '+c.item.name);note.classList.remove('edu-output-message--stage');note.classList.add('edu-output-message--inline');tile.replaceChildren(note);audioVolume();};if(video)media.onerror=failure;
   if(video)media.src=candidate.url;
   if(!video&&c.fit==='contain'&&backdrops.has(c.item.id))tile.append(backdrops.get(c.item.id));
   tile.append(media);const caption=G.caption(album,c.item,items.indexOf(c.item));if(caption){const label=document.createElement('div');label.className='gallery-caption';label.textContent=caption;tile.append(label);}frame.append(tile);
  }
  if(!ready.length){frame.append(stateNode(candidates.every(candidate=>candidate.failed)?'Média na této stránce nejsou dostupná.':'Připravuji galerii…',candidates.every(candidate=>candidate.failed)?'error':'loading'));firstPage=false;}
  for(const video of activeVideos)stopMedia(video);activeVideos=nextVideos;host.querySelector('#message')?.remove();
  renderChrome({header:interactive()||!!s.header});
  const old=currentFrame;currentFrame=frame;frame.style.scale=String(zoom);frame.style.transformOrigin='center center';updateZoomControls();
  if(s.transition==='fade')frame.classList.add('gallery-fade');if(s.transition==='slide')frame.classList.add('gallery-slide');
  if(host.querySelector('.gallery-browser'))host.replaceChildren(frame);else{host.prepend(frame);old?.remove();}relayout();
  elapsed=0;last=performance.now();minSeconds=ready.length?s.seconds:Math.min(s.seconds,2);pendingMedia=false;loading=false;
  if(autoplay()){for(const video of activeVideos)playVideo(video);soundButton();audioVolume();prefetchFollowing();}
  }
 }
 async function showWeb(){
  const ticket=++generation,host=$('stage'),grid=document.createElement('div');
  grid.className='gallery-web-grid';loading=true;pendingMedia=true;
  for(const video of activeVideos)stopMedia(video);activeVideos=[];stopMusic();
  const cards=await Promise.all(items.map(async(item,index)=>{
   const card=document.createElement('figure');card.className='gallery-web-tile';
   try{
    const source=await G.mediaUrl(album,item),video=item.mime.startsWith('video/');
    const media=document.createElement(video?'video':'img');media.className='gallery-web-media';media.src=source;
    if(video){media.controls=true;media.preload='metadata';media.playsInline=true;}else{media.loading='lazy';media.decoding='async';media.alt=item.name||'Fotografie';}
    card.append(media);
    const caption=G.caption(album,item,index);if(caption){const label=document.createElement('figcaption');label.textContent=caption;card.append(label);}
   }catch{const note=stateNode('Soubor není dostupný: '+item.name);note.classList.remove('edu-output-message--stage');note.classList.add('edu-output-message--inline');card.append(note);}
   return card;
  }));
  if(ticket!==generation)return;
  grid.replaceChildren(...cards);host.replaceChildren(items.length?grid:stateNode('Nejsou k dispozici žádné fotografie','hint'));currentFrame=null;
  renderChrome({footer:false});
  loading=false;pendingMedia=false;
 }
 function advance(delta){if(pages.length<2)return;firstPage=false;resetZoom();page=(page+delta+pages.length)%pages.length;if(kioskCatalog()&&!albumPlayback())selectedPhoto=pages[page]?.[0]?.id||null;void show();}
 $('gallery-browser-return').onclick=()=>{
  if(kioskCatalog()&&selectedPhoto!==null){selectedPhoto=null;void show();return;}
  if(kioskCatalog()&&selectedGroup!==null){selectedGroup=null;prepare();void show();return;}
  if(!browse)return;
  const site=album.website;
  album={...album,items:[],website:{...site,browse:false,albums:[]}};
  browse=browse.year?{level:'year',year:browse.year}:{level:'root'};
  page=0;prepare();void show();
 };
 $('next').onclick=()=>advance(1);$('previous').onclick=()=>advance(-1);$('pause').onclick=()=>{paused=!paused;for(const v of activeVideos)if(paused)v.pause();else playVideo(v);if(music){if(paused)music.pause();else playMusic();}audioVolume();updateControls();};$('fullscreen').onclick=()=>{let target=document;try{if(window.parent!==window&&window.parent.document.documentElement.dataset.kioskApp==='kiosk')target=window.parent.document;}catch{}if(target.fullscreenElement){void target.exitFullscreen();return;}const request=target.documentElement.requestFullscreen||target.documentElement.webkitRequestFullscreen;if(!request)return;Promise.resolve(request.call(target.documentElement)).catch(error=>{console.warn('Galerii nelze zobrazit na celé obrazovce.',error);});};
 setInterval(()=>{const now=performance.now(),dt=(now-last)/1000;last=now;if(webMode||window.EduvizePageTiming?.visible?.()===false||!autoplay()||paused||loading||pendingMedia||!pages.length)return;elapsed+=Math.min(dt,1);const limit=config().videoMaxSeconds;for(const v of activeVideos){if(v.dataset.done==='1')continue;if(limit>0&&v.currentTime>=limit){v.dataset.done='1';v.pause();audioVolume();continue;}if(v.currentTime!==Number(v.dataset.time)){v.dataset.time=String(v.currentTime);v.dataset.progress=String(now);}else if(now-Number(v.dataset.progress||now)>30000){v.dataset.done='1';v.pause();audioVolume();}}const videosDone=activeVideos.every(v=>v.ended||v.dataset.done==='1');if(elapsed>=minSeconds+(firstPage?(window.EduvizePageTiming?.extra()??5):0)&&videosDone&&pages.length>1)advance(1);},250);
 const refreshWebsiteAlbum=async()=>{if(!album?.settings?.websiteUrl||album.preview||loading)return;const current=album;try{const updated=await hydrateWebsite({...current,items:[]});if(album!==current)return;const oldIds=current.items.map(i=>i.id).join(','),newIds=updated.items.map(i=>i.id).join(',');if(oldIds!==newIds){current.items=updated.items;page=0;if(kioskCatalog())selectedPhoto=null;prepare();await show();}}catch{}};window.EduvizeRefreshPolicy?.every('gallery',refreshWebsiteAlbum,300000)??setInterval(refreshWebsiteAlbum,300000);
 function relayout(){if(!currentFrame||!album)return;const host=$('stage'),box={width:host.clientWidth,height:host.clientHeight};for(const c of L.compose(currentFrame.galleryItems||[],box.width,box.height,config())){const tile=[...currentFrame.children].find(e=>e.dataset.item===c.item.id);if(!tile)continue;Object.assign(tile.style,{left:c.x+'px',top:c.y+'px',width:c.w+'px',height:c.h+'px'});const media=tile.querySelector('.gallery-media');if(media)media.style.objectFit=c.fit;}}
 let resizeTimer;new ResizeObserver(()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(relayout,80);}).observe($('stage'));
 function legacyPresentation(){const mode=['web','nsp','kiosk'].includes(p.get('viewMode'))?p.get('viewMode'):'web';if(mode==='nsp')return {mode,geometry:{registryId:'nsp-4k',registryVersion:1,orientation:p.get('segment_orientation')||p.get('orientation')||'landscape',layoutId:Number(p.get('segment_style')||p.get('style')||1),segmentId:Number(p.get('segment_block')||p.get('block')||1)},interaction:p.get('interaction')==='interactive'?'interactive':'display'};if(mode==='kiosk')return {mode,geometry:{registryId:'kiosk-viewport',registryVersion:1,width:innerWidth,height:innerHeight},kioskLayout:p.get('kiosk_layout')==='menu'?'menu':'tiles',interaction:p.get('interaction')==='interactive'?'interactive':'display'};return {mode:'web',geometry:null,interaction:'interactive'};}
 async function load(){try{if(p.get('demo')==='1')album=await G.demo();else if(p.get('local')==='1'){album=await G.op('albums','get',p.get('album'));if(!album)throw Error('Místní album v tomto prohlížeči není dostupné.');}else{const id=p.get('album'),token=p.get('token');if(!id||!token)throw Error('Vyberte album v administraci Fotogalerie.');const url=new URL(G.API+'/api/gallery/'+encodeURIComponent(id));url.searchParams.set('token',token);if(p.get('edu-profile'))url.searchParams.set('edu-profile',p.get('edu-profile'));const response=await fetch(url);const data=await response.json();if(!response.ok)throw Error(typeof data.detail==='string'?data.detail:'Album není dostupné.');album={...data,token,profile:p.get('edu-profile')||''};}await presentAlbum(album,legacyPresentation());finishInitial();}catch(e){initialError(e.message);}}
 // Preview and publication adapt their data separately, then use this one
 // preparation and rendering path for geometry, header, media and footer.
 async function presentAlbum(next,presentation,isCurrent=()=>true,kioskMode=presentation?.mode==='kiosk'){
  generation++;loading=false;pendingMedia=false;clearPrefetched();
  document.documentElement.removeAttribute('data-gallery-error');
  if(!currentFrame&&!$('stage').querySelector('.gallery-browser,.gallery-web-grid')){
   const status=$('gallery-initial-status');status.className='edu-output-loading edu-output-loading--canvas';status.dataset.eduOutputState='loading';status.textContent='Načítám fotogalerii…';status.hidden=false;
   document.documentElement.setAttribute('data-gallery-pending','');
  }
  usePresentation(presentation,kioskMode);
  resetZoom();
  const hydrated=await hydrateWebsite(G.normalizeOutputAlbum(next),kioskMode&&presentation?.interaction==='interactive');
  if(!isCurrent())return;
  album=hydrated;selectedPhoto=null;selectedGroup=null;browse=kioskMode&&presentation?.interaction==='interactive'&&hydrated.website?{level:'root'}:null;
  ensurePublicHeader();
  if(presentation)EduvizeGalleryPublishedView.apply(presentation);
  prepare();
  await setupMusic();
  if(!isCurrent())return;
  await show();
 }
 if(p.has('edu-output')){
  if(!window.EduvizeOutputRuntime){initialError('Publikovaný výstup nyní není dostupný.');return;}
  EduvizeOutputRuntime.start({appId:'gallery',outputId:p.get('edu-output'),
   async render(snapshot,metrics,{signal}){
    await presentAlbum(EduvizeGalleryPublishedView.album(snapshot),snapshot.presentation,()=>!signal.aborted);
   },
   clear(){generation++;loading=false;pendingMedia=false;clearPrefetched();stopMusic();for(const video of activeVideos)stopMedia(video);activeVideos=[];album=null;browse=null;selectedPhoto=null;selectedGroup=null;currentFrame=null;pages=[];$('stage').replaceChildren();if($('heading'))$('heading').hidden=true;$('page-info').textContent='';initialError('Tento výstup nyní není dostupný.');},
   onReady(){finishInitial();},
   onError(){if(!currentFrame&&!$('stage').querySelector('.gallery-browser,.gallery-web-grid'))initialError('Publikovanou galerii se nepodařilo načíst. Obnovte stránku.');}
  });
  return;
 }
 async function receiveDraft(next,presentation){
  try{
  const kioskMode=presentation?.mode==='kiosk';
  if(p.get('kiosk_style_one')==='1'&&presentation?.mode==='kiosk'){
   const params=new URLSearchParams(location.search),requested=params.get('segment_orientation');
   const orientation=['landscape','portrait'].includes(presentation.geometry?.orientation)?presentation.geometry.orientation:requested;
   const layout=['menu','tiles'].includes(presentation.kioskLayout)?presentation.kioskLayout:params.get('kiosk_layout')==='menu'?'menu':'tiles';
   document.documentElement.dataset.kioskStyleOnePreview=layout;
   document.documentElement.dataset.kioskHeader=layout==='menu'?'light':'dark';
   presentation={mode:'nsp',geometry:{registryId:'nsp-4k',registryVersion:1,orientation,layoutId:1,segmentId:1},interaction:presentation.interaction};
  }
  const serial=++draftSerial;
  if(!window.EduvizeOutputRuntime?.preparePresentation)throw Error('Společná příprava výstupu není dostupná.');
  window.EduvizeOutputRuntime.preparePresentation({id:next.id,appId:'gallery',presentation});
  await presentAlbum(next,presentation,()=>serial===draftSerial,kioskMode);
  if(serial!==draftSerial)return;
  finishInitial();
  if(next.previewNotice)message(next.previewNotice,'hint');
  }catch(error){initialError(error?.message||'Náhled galerie se nepodařilo zobrazit.');}
 }
 if(p.get('preview')==='1'&&p.has('draft-preview')){
  window.EduvizeGalleryDraftPreview.receive(p.get('draft-preview'),receiveDraft,initialError);return;
 }
 if(p.get('preview')==='1'){addEventListener('message',async e=>{if(e.source!==parent||e.origin!==location.origin||e.data?.type!=='eduvize-gallery-preview')return;const next=e.data.album;const visualSettings={...next.settings};delete visualSettings.segment;delete visualSettings.viewMode;const signature=JSON.stringify({id:next.id,name:next.name,items:next.items,settings:visualSettings,previewNotice:next.previewNotice,presentation:e.data.presentation});if(signature===previewContent)return;previewContent=signature;await receiveDraft(next,e.data.presentation);});}else await load();
})();
