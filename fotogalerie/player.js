(async()=>{
 const G=EduvizeGallery,L=EduvizeGalleryLayout,p=new URLSearchParams(location.search),$=id=>document.getElementById(id);
 const segmentMode=(window.EduvizeOutputModes?.mode?.()||p.get('viewMode'))==='nsp';
 if(segmentMode&&p.has('segment_style')){
  const orientation=p.get('segment_orientation')||p.get('orientation')||'landscape',style=Number(p.get('segment_style')||p.get('style')||1),block=Number(p.get('segment_block')||p.get('block')||1);
  const rect=window.EduvizeNSPLayouts?.layouts?.[orientation]?.[style]?.[block-1];
  if(!rect||!G.segmentAllowed(...rect,orientation,style,block)){
   const main=document.querySelector('main');if(main)main.hidden=true;
   const notice=document.createElement('p');notice.className='gallery-message';notice.textContent='Tento segment je pro galerii příliš malý nebo úzký.';document.body.append(notice);
   document.documentElement.removeAttribute('data-edu-output-loading');
   return;
  }
  if(p.get('ev_inner')!=='1')return;
 }
 let smallSegment=p.get('segment_orientation')==='landscape'&&p.get('segment_style')==='6'&&p.get('segment_block')==='3'&&p.get('ev_inner')==='1';
 function usePresentation(value){if(value)smallSegment=value.mode==='nsp'&&value.geometry?.orientation==='landscape'&&Number(value.geometry.layoutId)===6&&Number(value.geometry.segmentId)===3;}
 void window.EduvizePageTiming?.load();
 let album=null,items=[],pages=[],page=0,firstPage=true,paused=false,elapsed=0,last=performance.now(),minSeconds=8,generation=0,activeVideos=[],soundGranted=false,music=null,fadeFrame=0,loading=false,pendingMedia=false,currentFrame=null,previewContent='',draftSerial=0,musicGeneration=0;
 const prefetched=new Map();let prefetchEpoch=0;
 function ensurePublicHeader(){
  if($('heading'))return;
  const heading=$('gallery-public-header').content.firstElementChild.cloneNode(true);
  document.querySelector('main').insertBefore(heading,$('stage'));
  window.EduvizeAppIcons?.mount?.(heading.querySelector('[data-edu-app-icon]'),'gallery');
 }
 const message=(t,kind='')=>{$('message')?.remove();const e=document.createElement('p');e.id='message';e.className='gallery-message'+(kind==='hint'?' gallery-message--hint':'');e.textContent=t;$('stage').append(e);};
 function config(){const s={...G.defaults,...album.settings};s.count=Math.max(1,Math.min(6,Number(s.count)||4));s.seconds=Math.max(3,Math.min(120,Number(s.seconds)||8));s.videoMaxSeconds=Math.max(0,Math.min(3600,Number(s.videoMaxSeconds)||0));s.crop=Math.max(0,Math.min(15,Number(s.crop)||0));return s;}
 async function hydrateWebsite(next){
  if(!next.settings?.websiteUrl||next.preview)return next;
  const site=next.website||{albumId:next.id,token:next.token,source:next.settings.websiteUrl,albums:next.settings.websiteAlbumUrls?.length?next.settings.websiteAlbumUrls:[next.settings.websiteAlbumUrl].filter(Boolean)};
  const url=new URL(G.API+'/api/gallery/'+encodeURIComponent(site.albumId)+'/website');
  url.searchParams.set('token',site.token);url.searchParams.set('source',site.source);for(const selected of site.albums||[])url.searchParams.append('album',selected);
  if(next.profile)url.searchParams.set('edu-profile',next.profile);
  const response=await fetch(url);const data=await response.json().catch(()=>({}));
  if(!response.ok)throw Error(typeof data.detail==='string'?data.detail:'Webovou galerii školy nelze načíst.');
  next.items=data.albums.flatMap(group=>group.items.map((item,index)=>({...item,name:item.name||group.name,websiteAlbumName:group.name,websiteAlbumIndex:index,websiteAlbumUrl:group.url,src:item.src,date:''})));
  return next;
 }
 function stopMedia(media){if(!media)return;media.onplay=media.onpause=media.onended=media.onerror=media.onloadedmetadata=null;media.pause();media.removeAttribute('src');media.load();media.remove();}
 function stopMusic(){musicGeneration++;cancelAnimationFrame(fadeFrame);const old=music;music=null;stopMedia(old);}
 function playMusic(){const current=music;if(!current||paused||!soundGranted)return;current.play().catch(()=>{if(music!==current||!album||paused)return;soundGranted=false;soundButton();});}
 function playVideo(video){if(paused||!album||video.dataset.done==='1'||!activeVideos.includes(video))return;video.play().catch(()=>{if(paused||!album||video.dataset.done==='1'||!activeVideos.includes(video))return;video.muted=true;video.play().catch(()=>{if(activeVideos.includes(video))video.dataset.done='1';});soundGranted=false;soundButton();});}
 function audioVolume(){if(!music||!album)return;const current=music,s=config(),duck=s.videoSound&&activeVideos.some(v=>!v.ended&&!v.paused&&!v.muted);const target=(paused?0:(Number(s.volume)||0)/100)*(duck?.08:1);cancelAnimationFrame(fadeFrame);const start=current.volume,t0=performance.now();const step=()=>{if(music!==current||!album)return;const f=Math.min(1,(performance.now()-t0)/500);current.volume=start+(target-start)*f;if(f<1)fadeFrame=requestAnimationFrame(step);};step();}
 function soundButton(){if(!album)return;let button=document.querySelector('.gallery-sound');const s=config(),wanted=s.music||s.videoSound;if(!wanted||soundGranted){button?.remove();return;}if(!button){button=document.createElement('button');button.className='gallery-sound';button.textContent='Zapnout zvuk';button.onclick=()=>{if(!album)return;soundGranted=true;for(const v of activeVideos){v.muted=!config().videoSound;playVideo(v);}playMusic();button.remove();audioVolume();};$('stage').append(button);}}
 async function setupMusic(){stopMusic();const ticket=musicGeneration,sourceAlbum=album,s=config(),item=sourceAlbum.items.find(i=>i.id===s.music&&i.mime.startsWith('audio/'));if(!item)return;try{const url=await G.mediaUrl(sourceAlbum,item);if(ticket!==musicGeneration||album!==sourceAlbum)return;music=new Audio(url);music.hidden=true;music.className='gallery-music';music.loop=true;music.volume=0;$('stage').append(music);playMusic();}catch{if(ticket!==musicGeneration||album!==sourceAlbum)return;soundGranted=false;}audioVolume();}
 function prepare(){clearPrefetched();const s=config();items=album.items.filter(i=>!i.mime.startsWith('audio/')&&(s.videos||!i.mime.startsWith('video/'))&&(s.websiteUrl||i.uploadedAlbumId&&i.uploadedAlbumId!==s.uploadedAlbumIds?.[0]||s.whole||s.selection.includes(i.id)));if(!s.websiteUrl)items.sort((a,b)=>{const albums=s.uploadedAlbumIds||[],rank=albums.indexOf(a.uploadedAlbumId)-albums.indexOf(b.uploadedAlbumId);return rank|| (s.sort==='name'?a.name.localeCompare(b.name,'cs'):(a.date||'').localeCompare(b.date||''));});const n=s.style==='single'||smallSegment?1:s.count;pages=[];if(s.websiteUrl){for(const name of [...new Set(items.map(item=>item.websiteAlbumName))]){const group=items.filter(item=>item.websiteAlbumName===name);for(let i=0;i<group.length;i+=n)pages.push(group.slice(i,i+n));}}else if(s.uploadedAlbumIds?.length>1){for(const id of s.uploadedAlbumIds){const group=items.filter(item=>item.uploadedAlbumId===id);for(let i=0;i<group.length;i+=n)pages.push(group.slice(i,i+n));}}else for(let i=0;i<items.length;i+=n)pages.push(items.slice(i,i+n));page=Math.min(page,Math.max(0,pages.length-1));updateHeading();$('heading').hidden=!s.header;}
 function updateHeading(){if(!album)return;const s=config(),website=!!s.websiteUrl||album.previewSourceType==='website',name=pages[page]?.[0]?.websiteAlbumName||pages[page]?.[0]?.uploadedAlbumName||(website?'Fotogalerie školy':album.name),multiple=website&&new Set(items.map(item=>item.websiteAlbumName)).size>1||!website&&new Set(items.map(item=>item.uploadedAlbumId).filter(Boolean)).size>1,custom=String(s.displayName||'').trim(),title=website&&album.preview&&!pages.length?name:multiple?name:custom&&(!website||custom!==album.name)?custom:name;$('title').textContent=title;$('title').title=title;window.EduvizeGalleryPublishedView?.fitTitle?.();}
 function updateControls(){$('pause').textContent=paused?'Pokračovat':'Pozastavit';$('pause').setAttribute('aria-label',paused?'Pokračovat v přehrávání':'Pozastavit přehrávání');const count=pages.length?(page+1)+' / '+pages.length+(p.get('local')==='1'?' · místní album':''):'';$('page-info').textContent=count;$('page-info-static').textContent=count;const canTurn=pages.length>1;$('previous').disabled=$('next').disabled=!canTurn;}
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
  const ticket=++generation,requestedPage=page,host=$('stage'),s=config(),group=pages[page];loading=true;pendingMedia=true;
  for(const video of activeVideos)video.pause();host.querySelector('.gallery-page-loading')?.remove();
  if(!group?.length){for(const video of activeVideos)stopMedia(video);activeVideos=[];currentFrame?.remove();currentFrame=null;message('Album zatím neobsahuje vybrané fotografie nebo videa.');loading=false;pendingMedia=false;return;}
  const candidates=group.map(item=>{
   const candidate={item,ready:false,failed:false,url:null,entry:null,promise:null};
   if(item.mime.startsWith('image/')){candidate.entry=prepareImage(item);candidate.promise=candidate.entry.promise.then(()=>{candidate.ready=!!candidate.entry.ready;}).catch(()=>{candidate.failed=true;});}
   else candidate.promise=G.mediaUrl(album,item).then(url=>{candidate.url=url;candidate.ready=true;}).catch(()=>{candidate.failed=true;});
   return candidate;
  });
  const completed=Promise.allSettled(candidates.map(candidate=>candidate.promise));
  await Promise.race([completed,new Promise(resolve=>setTimeout(resolve,1200))]);
  if(ticket!==generation)return;
  const ready=candidates.filter(candidate=>candidate.ready);
  const frame=document.createElement('div');frame.className='gallery-page';frame.setAttribute('aria-label','Stránka '+(requestedPage+1));frame.dataset.pageIndex=String(requestedPage);
  frame.galleryItems=ready.map(candidate=>candidate.item);
  const box={width:host.clientWidth,height:host.clientHeight},cells=L.compose(frame.galleryItems,box.width,box.height,s);
  const nextVideos=[];
  for(const c of cells){
   const tile=document.createElement('div');tile.className='gallery-tile';tile.dataset.item=c.item.id;Object.assign(tile.style,{left:c.x+'px',top:c.y+'px',width:c.w+'px',height:c.h+'px'});
   const candidate=ready.find(value=>value.item===c.item),video=c.item.mime.startsWith('video/'),entry=candidate.entry;
   if(entry)prefetched.delete(c.item.id);
   const media=video?document.createElement('video'):entry.image;media.className='gallery-media';media.style.objectFit=c.fit;
   if(video){media.muted=!s.videoSound||!soundGranted;media.playsInline=true;media.preload='auto';media.dataset.done='0';media.dataset.time='-1';media.dataset.progress=String(performance.now());media.onloadedmetadata=()=>{if(media.videoWidth&&media.videoHeight){c.item.width=media.videoWidth;c.item.height=media.videoHeight;relayout();}};media.onended=()=>{media.dataset.done='1';audioVolume();};media.onplay=audioVolume;media.onpause=audioVolume;nextVideos.push(media);}else{media.alt=c.item.name;media.decoding='async';}
   const failure=()=>{if(ticket!==generation)return;media.dataset.done='1';const note=document.createElement('div');note.className='gallery-error';note.textContent='Soubor není dostupný: '+c.item.name;tile.replaceChildren(note);audioVolume();};if(video)media.onerror=failure;
   if(video)media.src=candidate.url;
   if(!video&&c.fit==='contain'){const backdrop=document.createElement('img');backdrop.className='gallery-backdrop';backdrop.alt='';backdrop.src=entry.url;tile.append(backdrop);}
   tile.append(media);const caption=G.caption(album,c.item,items.indexOf(c.item));if(caption){const label=document.createElement('div');label.className='gallery-caption';label.textContent=caption;tile.append(label);}frame.append(tile);
  }
  if(!ready.length){const note=document.createElement('p');note.className='gallery-message';note.textContent=candidates.every(candidate=>candidate.failed)?'Média na této stránce nejsou dostupná.':'Připravuji galerii…';frame.append(note);firstPage=false;}
  for(const video of activeVideos)stopMedia(video);activeVideos=nextVideos;host.querySelector('#message')?.remove();
  updateHeading();updateControls();
  const old=currentFrame;currentFrame=frame;
  if(s.transition==='fade')frame.classList.add('gallery-fade');if(s.transition==='slide')frame.classList.add('gallery-slide');
  host.prepend(frame);old?.remove();relayout();
  elapsed=0;last=performance.now();minSeconds=ready.length?s.seconds:Math.min(s.seconds,2);pendingMedia=false;loading=false;
  for(const video of activeVideos)playVideo(video);soundButton();audioVolume();
  prefetchFollowing();
 }
 function advance(delta){if(pages.length<2)return;firstPage=false;page=(page+delta+pages.length)%pages.length;void show();}
 $('next').onclick=()=>advance(1);$('previous').onclick=()=>advance(-1);$('pause').onclick=()=>{paused=!paused;for(const v of activeVideos)if(paused)v.pause();else playVideo(v);if(music){if(paused)music.pause();else playMusic();}audioVolume();updateControls();};$('fullscreen').onclick=()=>{
  let target=document;
  try{if(window.parent!==window&&window.parent.document.documentElement.dataset.kioskApp==='kiosk')target=window.parent.document;}catch{}
  if(target.fullscreenElement){void target.exitFullscreen();return;}
  const request=target.documentElement.requestFullscreen||target.documentElement.webkitRequestFullscreen;
  if(!request)return;
  Promise.resolve(request.call(target.documentElement)).catch(error=>{console.warn('Galerii nelze zobrazit na celé obrazovce.',error);});
 };
 setInterval(()=>{const now=performance.now(),dt=(now-last)/1000;last=now;if(paused||loading||pendingMedia||!pages.length)return;elapsed+=Math.min(dt,1);const limit=config().videoMaxSeconds;for(const v of activeVideos){if(v.dataset.done==='1')continue;if(limit>0&&v.currentTime>=limit){v.dataset.done='1';v.pause();audioVolume();continue;}if(v.currentTime!==Number(v.dataset.time)){v.dataset.time=String(v.currentTime);v.dataset.progress=String(now);}else if(now-Number(v.dataset.progress||now)>30000){v.dataset.done='1';v.pause();audioVolume();}}const videosDone=activeVideos.every(v=>v.ended||v.dataset.done==='1');if(elapsed>=minSeconds+(firstPage?(window.EduvizePageTiming?.extra()??5):0)&&videosDone&&pages.length>1)advance(1);},250);
 setInterval(async()=>{if(!album?.settings?.websiteUrl||album.preview||loading)return;const current=album;try{const updated=await hydrateWebsite({...current,items:[]});if(album!==current)return;const oldIds=current.items.map(i=>i.id).join(','),newIds=updated.items.map(i=>i.id).join(',');if(oldIds!==newIds){current.items=updated.items;page=0;prepare();await show();}}catch{}},300000);
 function relayout(){if(!currentFrame||!album)return;const host=$('stage'),box={width:host.clientWidth,height:host.clientHeight};for(const c of L.compose(currentFrame.galleryItems||[],box.width,box.height,config())){const tile=[...currentFrame.children].find(e=>e.dataset.item===c.item.id);if(!tile)continue;Object.assign(tile.style,{left:c.x+'px',top:c.y+'px',width:c.w+'px',height:c.h+'px'});const media=tile.querySelector('.gallery-media');if(media)media.style.objectFit=c.fit;}}
 let resizeTimer;new ResizeObserver(()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(relayout,80);}).observe($('stage'));
 async function load(){try{if(p.get('demo')==='1')album=await G.demo();else if(p.get('local')==='1'){album=await G.op('albums','get',p.get('album'));if(!album)throw Error('Místní album v tomto prohlížeči není dostupné.');}else{const id=p.get('album'),token=p.get('token');if(!id||!token)throw Error('Vyberte album v administraci Fotogalerie.');const url=new URL(G.API+'/api/gallery/'+encodeURIComponent(id));url.searchParams.set('token',token);if(p.get('edu-profile'))url.searchParams.set('edu-profile',p.get('edu-profile'));const response=await fetch(url);const data=await response.json();if(!response.ok)throw Error(typeof data.detail==='string'?data.detail:'Album není dostupné.');album={...data,token,profile:p.get('edu-profile')||''};}album=await hydrateWebsite(album);prepare();await setupMusic();await show();}catch(e){message(e.message);}}
 if(p.has('edu-output')){
  if(!window.EduvizeOutputRuntime){message('Publikovaný výstup nyní není dostupný.');return;}
  EduvizeOutputRuntime.start({appId:'gallery',outputId:p.get('edu-output'),
   async render(snapshot){
    const next=await hydrateWebsite(EduvizeGalleryPublishedView.album(snapshot));
    generation++;loading=false;pendingMedia=false;clearPrefetched();usePresentation(snapshot.presentation);album=next;ensurePublicHeader();prepare();EduvizeGalleryPublishedView.apply(snapshot.presentation);await setupMusic();await show();
   },
   clear(){generation++;loading=false;pendingMedia=false;clearPrefetched();stopMusic();for(const video of activeVideos)stopMedia(video);activeVideos=[];album=null;currentFrame=null;pages=[];$('stage').replaceChildren();if($('heading'))$('heading').hidden=true;$('page-info').textContent='';$('page-info-static').textContent='';message('Tento výstup nyní není dostupný.');},
   onError(){if(!album)message('Publikovanou galerii se nepodařilo načíst. Obnovte stránku.');}
  });
  return;
 }
 async function receiveDraft(next,presentation){
  if(p.get('kiosk_style_one')==='1'&&presentation?.mode==='kiosk'){
   const params=new URLSearchParams(location.search),requested=params.get('segment_orientation');
   const orientation=['landscape','portrait'].includes(requested)?requested:presentation.geometry.orientation;
   const layout=['menu','tiles'].includes(presentation.kioskLayout)?presentation.kioskLayout:params.get('kiosk_layout')==='menu'?'menu':'tiles';
   document.documentElement.dataset.kioskStyleOnePreview=layout;
   document.documentElement.dataset.kioskHeader=layout==='menu'?'light':'dark';
   presentation={mode:'nsp',geometry:{registryId:'nsp-4k',registryVersion:1,orientation,layoutId:1,segmentId:1},interaction:presentation.interaction};
  }
  const serial=++draftSerial;usePresentation(presentation);const hydrated=await hydrateWebsite(next);if(serial!==draftSerial)return;album=hydrated;prepare();if(presentation&&window.EduvizeGalleryPublishedView)window.EduvizeGalleryPublishedView.apply(presentation);await setupMusic();if(serial!==draftSerial)return;if(loading){generation++;loading=false;pendingMedia=false;}await show();if(serial===draftSerial&&next.previewNotice)message(next.previewNotice,'hint');
 }
 if(p.get('preview')==='1'&&p.has('draft-preview')){
  message('Připravuji náhled…');window.EduvizeGalleryDraftPreview.receive(p.get('draft-preview'),receiveDraft,message);return;
 }
 if(p.get('preview')==='1'){message('Připravuji náhled…');addEventListener('message',async e=>{if(e.source!==parent||e.origin!==location.origin||e.data?.type!=='eduvize-gallery-preview')return;const next=e.data.album;const visualSettings={...next.settings};delete visualSettings.segment;delete visualSettings.viewMode;const signature=JSON.stringify({id:next.id,name:next.name,items:next.items,settings:visualSettings,previewNotice:next.previewNotice,presentation:e.data.presentation});if(signature===previewContent)return;previewContent=signature;await receiveDraft(next,e.data.presentation);});}else await load();
})();
