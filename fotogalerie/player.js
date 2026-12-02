(async()=>{
 const G=EduvizeGallery,L=EduvizeGalleryLayout,p=new URLSearchParams(location.search),$=id=>document.getElementById(id);if((window.EduvizeOutputModes?.mode?.()||p.get('viewMode'))==='nsp'&&p.has('segment_style')&&p.get('ev_inner')!=='1')return;
 let smallSegment=p.get('segment_orientation')==='landscape'&&p.get('segment_style')==='6'&&p.get('segment_block')==='3'&&p.get('ev_inner')==='1';
 function usePresentation(value){if(value)smallSegment=value.mode==='nsp'&&value.geometry?.orientation==='landscape'&&Number(value.geometry.layoutId)===6&&Number(value.geometry.segmentId)===3;}
 let album=null,items=[],pages=[],page=0,paused=false,elapsed=0,last=performance.now(),minSeconds=8,generation=0,activeVideos=[],soundGranted=false,music=null,fadeFrame=0,loading=false,pendingMedia=false,currentFrame=null,previewContent='',musicGeneration=0;
 const publicOutput=p.has('edu-output');const prefetched=new Map();const publicReady=()=>{if(!publicOutput)return;document.body.classList.remove('gallery-public-pending');const indicator=$('gallery-public-loading');if(indicator)indicator.hidden=true;};
 const message=t=>{$('message')?.remove();const e=document.createElement('p');e.id='message';e.className='gallery-message';e.textContent=t;$('stage').append(e);};
 function config(){const s={...G.defaults,...album.settings};s.count=Math.max(1,Math.min(6,Number(s.count)||4));s.seconds=Math.max(3,Math.min(120,Number(s.seconds)||8));s.videoMaxSeconds=Math.max(0,Math.min(3600,Number(s.videoMaxSeconds)||0));s.crop=Math.max(0,Math.min(15,Number(s.crop)||0));return s;}
 async function hydrateWebsite(next){
  if(!next.settings?.websiteUrl||next.preview)return next;
  const site=next.website||{albumId:next.id,token:next.token,source:next.settings.websiteUrl};
  const url=new URL(G.API+'/api/gallery/'+encodeURIComponent(site.albumId)+'/website');
  url.searchParams.set('token',site.token);url.searchParams.set('source',site.source);
  if(next.profile)url.searchParams.set('edu-profile',next.profile);
  const response=await fetch(url);const data=await response.json().catch(()=>({}));
  if(!response.ok)throw Error(typeof data.detail==='string'?data.detail:'Webovou galerii školy nelze načíst.');
  next.items=data.albums.flatMap(group=>group.items.map(item=>({...item,name:item.name||group.name,caption:group.name,src:item.src,date:''})));
  return next;
 }
 function stopMedia(media){if(!media)return;media.onplay=media.onpause=media.onended=media.onerror=media.onloadedmetadata=null;media.pause();media.removeAttribute('src');media.load();media.remove();}
 function stopMusic(){musicGeneration++;cancelAnimationFrame(fadeFrame);const old=music;music=null;stopMedia(old);}
 function playMusic(){const current=music;if(!current||paused||!soundGranted)return;current.play().catch(()=>{if(music!==current||!album||paused)return;soundGranted=false;soundButton();});}
 function playVideo(video){if(paused||!album||video.dataset.done==='1'||!activeVideos.includes(video))return;video.play().catch(()=>{if(paused||!album||video.dataset.done==='1'||!activeVideos.includes(video))return;video.muted=true;video.play().catch(()=>{if(activeVideos.includes(video))video.dataset.done='1';});soundGranted=false;soundButton();});}
 function audioVolume(){if(!music||!album)return;const current=music,s=config(),duck=s.videoSound&&activeVideos.some(v=>!v.ended&&!v.paused&&!v.muted);const target=(paused?0:(Number(s.volume)||0)/100)*(duck?.08:1);cancelAnimationFrame(fadeFrame);const start=current.volume,t0=performance.now();const step=()=>{if(music!==current||!album)return;const f=Math.min(1,(performance.now()-t0)/500);current.volume=start+(target-start)*f;if(f<1)fadeFrame=requestAnimationFrame(step);};step();}
 function soundButton(){if(!album)return;let button=document.querySelector('.gallery-sound');const s=config(),wanted=s.music||s.videoSound;if(!wanted||soundGranted){button?.remove();return;}if(!button){button=document.createElement('button');button.className='gallery-sound';button.textContent='Zapnout zvuk';button.onclick=()=>{if(!album)return;soundGranted=true;for(const v of activeVideos){v.muted=!config().videoSound;playVideo(v);}playMusic();button.remove();audioVolume();};$('stage').append(button);}}
 async function setupMusic(){stopMusic();const ticket=musicGeneration,sourceAlbum=album,s=config(),item=sourceAlbum.items.find(i=>i.id===s.music&&i.mime.startsWith('audio/'));if(!item)return;try{const url=await G.mediaUrl(sourceAlbum,item);if(ticket!==musicGeneration||album!==sourceAlbum)return;music=new Audio(url);music.hidden=true;music.className='gallery-music';music.loop=true;music.volume=0;$('stage').append(music);playMusic();}catch{if(ticket!==musicGeneration||album!==sourceAlbum)return;soundGranted=false;}audioVolume();}
 function prepare(){clearPrefetched();const s=config();items=album.items.filter(i=>!i.mime.startsWith('audio/')&&(s.videos||!i.mime.startsWith('video/'))&&(s.whole||s.selection.includes(i.id)));items.sort((a,b)=>s.sort==='name'?a.name.localeCompare(b.name,'cs'):(a.date||'').localeCompare(b.date||''));const n=s.style==='single'||smallSegment?1:s.count;pages=[];for(let i=0;i<items.length;i+=n)pages.push(items.slice(i,i+n));page=Math.min(page,Math.max(0,pages.length-1));$('title').textContent=String(s.displayName||'').trim()||album.name;$('title').title=album.name;$('heading').hidden=!s.header;}
 function updateControls(){$('pause').textContent=paused?'▶':'Ⅱ';$('pause').setAttribute('aria-label',paused?'Pokračovat v přehrávání':'Pozastavit přehrávání');$('page-info').textContent=pages.length?(page+1)+' / '+pages.length+(p.get('local')==='1'?' · místní album':''):'';}
 function clearPrefetched(){for(const entry of prefetched.values())entry.image.removeAttribute('src');prefetched.clear();}
 function prefetchFollowing(){
  if(pages.length<2)return;
  for(const index of [(page+1)%pages.length,(page-1+pages.length)%pages.length])for(const item of pages[index]){
   if(!item.mime.startsWith('image/')||prefetched.has(item.id)||typeof Image!=='function')continue;
   const image=new Image();image.decoding='async';const entry={image,url:null};prefetched.set(item.id,entry);
   entry.promise=G.mediaUrl(album,item).then(async url=>{if(prefetched.get(item.id)!==entry)return url;entry.url=url;image.src=url;try{if(typeof image.decode==='function')await Promise.race([image.decode(),new Promise(resolve=>setTimeout(resolve,10000))]);}catch{}return url;}).catch(error=>{if(prefetched.get(item.id)===entry)prefetched.delete(item.id);throw error;});
   void entry.promise.catch(()=>{});
  }
 }
 async function show(){
  if(!album)return;
  const ticket=++generation,requestedPage=page,host=$('stage'),s=config(),group=pages[page];loading=true;pendingMedia=true;updateControls();
  for(const video of activeVideos)video.pause();host.querySelector('.gallery-page-loading')?.remove();
  if(!group?.length){for(const video of activeVideos)stopMedia(video);activeVideos=[];currentFrame?.remove();currentFrame=null;message('Album zatím neobsahuje vybrané fotografie nebo videa.');publicReady();loading=false;pendingMedia=false;return;}
  const frame=document.createElement('div');frame.className='gallery-page';frame.setAttribute('aria-label','Stránka '+(requestedPage+1));frame.dataset.pageIndex=String(requestedPage);
  const box={width:host.clientWidth,height:host.clientHeight},cells=L.compose(group,box.width,box.height,s);
  const nextVideos=[],jobs=[];
  for(const c of cells){
   const tile=document.createElement('div');tile.className='gallery-tile';tile.dataset.item=c.item.id;Object.assign(tile.style,{left:c.x+'px',top:c.y+'px',width:c.w+'px',height:c.h+'px'});
   const video=c.item.mime.startsWith('video/'),entry=prefetched.get(c.item.id);if(entry)prefetched.delete(c.item.id);
   const media=video?document.createElement('video'):(entry?.image||document.createElement('img'));media.className='gallery-media';media.style.objectFit=c.fit;
   if(video){media.muted=!s.videoSound||!soundGranted;media.playsInline=true;media.preload='auto';media.dataset.done='0';media.dataset.time='-1';media.dataset.progress=String(performance.now());media.onloadedmetadata=()=>{if(media.videoWidth&&media.videoHeight){c.item.width=media.videoWidth;c.item.height=media.videoHeight;relayout();}};media.onended=()=>{media.dataset.done='1';audioVolume();};media.onplay=audioVolume;media.onpause=audioVolume;nextVideos.push(media);}else{media.alt=c.item.name;media.decoding='async';}
   const failure=()=>{if(ticket!==generation)return;media.dataset.done='1';const note=document.createElement('div');note.className='gallery-error';note.textContent='Soubor není dostupný: '+c.item.name;tile.replaceChildren(note);audioVolume();};media.onerror=failure;
   tile.append(media);const caption=G.caption(album,c.item,items.indexOf(c.item));if(caption){const label=document.createElement('div');label.className='gallery-caption';label.textContent=caption;tile.append(label);}frame.append(tile);
   jobs.push(Promise.resolve(entry?.promise||G.mediaUrl(album,c.item)).then(async url=>{
    if(ticket!==generation)return;
    if(media.src!==url)media.src=url;
    if(!video&&c.fit==='contain'){const backdrop=document.createElement('img');backdrop.className='gallery-backdrop';backdrop.alt='';backdrop.src=url;tile.prepend(backdrop);}
    if(video)return;
    try{if(typeof media.decode==='function')await Promise.race([media.decode(),new Promise(resolve=>setTimeout(resolve,10000))]);}catch{failure();}
    if(media.naturalWidth&&media.naturalHeight){c.item.width=media.naturalWidth;c.item.height=media.naturalHeight;}
   }).catch(failure));
  }
  const indicator=document.createElement('div');indicator.className='gallery-page-loading';indicator.textContent='Připravuji další stránku…';
  const indicatorTimer=setTimeout(()=>{if(ticket===generation)host.append(indicator);},180);
  await Promise.allSettled(jobs);clearTimeout(indicatorTimer);indicator.remove();
  if(ticket!==generation){for(const video of nextVideos)stopMedia(video);return;}
  for(const video of activeVideos)stopMedia(video);activeVideos=nextVideos;host.querySelector('#message')?.remove();
  const old=currentFrame;currentFrame=frame;frame.style.zIndex='1';if(old){old.style.zIndex='0';old.setAttribute('aria-hidden','true');}
  if(s.transition==='fade')frame.classList.add('gallery-fade');if(s.transition==='slide')frame.classList.add('gallery-slide');host.prepend(frame);relayout();if(old)setTimeout(()=>old.remove(),650);
  publicReady();elapsed=0;last=performance.now();minSeconds=s.seconds;pendingMedia=false;loading=false;
  for(const video of activeVideos)playVideo(video);soundButton();audioVolume();clearPrefetched();prefetchFollowing();
 }
 function advance(delta){if(!pages.length)return;page=(page+delta+pages.length)%pages.length;void show();}
 $('next').onclick=()=>advance(1);$('previous').onclick=()=>advance(-1);$('pause').onclick=()=>{paused=!paused;for(const v of activeVideos)if(paused)v.pause();else playVideo(v);if(music){if(paused)music.pause();else playMusic();}audioVolume();updateControls();};$('fullscreen').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen().catch(()=>{});};
 setInterval(()=>{const now=performance.now(),dt=(now-last)/1000;last=now;if(paused||loading||pendingMedia||!pages.length)return;elapsed+=Math.min(dt,1);const limit=config().videoMaxSeconds;for(const v of activeVideos){if(v.dataset.done==='1')continue;if(limit>0&&v.currentTime>=limit){v.dataset.done='1';v.pause();audioVolume();continue;}if(v.currentTime!==Number(v.dataset.time)){v.dataset.time=String(v.currentTime);v.dataset.progress=String(now);}else if(now-Number(v.dataset.progress||now)>30000){v.dataset.done='1';v.pause();audioVolume();}}const videosDone=activeVideos.every(v=>v.ended||v.dataset.done==='1');if(elapsed>=minSeconds&&videosDone&&pages.length>1)advance(1);},250);
 setInterval(async()=>{if(!album?.settings?.websiteUrl||album.preview||loading)return;const current=album;try{const updated=await hydrateWebsite({...current,items:[]});if(album!==current)return;const oldIds=current.items.map(i=>i.id).join(','),newIds=updated.items.map(i=>i.id).join(',');if(oldIds!==newIds){current.items=updated.items;page=0;prepare();await show();}}catch{}},300000);
 function relayout(){if(!currentFrame||!album)return;const host=$('stage'),box={width:host.clientWidth,height:host.clientHeight};for(const c of L.compose(pages[Number(currentFrame.dataset.pageIndex)]||[],box.width,box.height,config())){const tile=[...currentFrame.children].find(e=>e.dataset.item===c.item.id);if(!tile)continue;Object.assign(tile.style,{left:c.x+'px',top:c.y+'px',width:c.w+'px',height:c.h+'px'});const media=tile.querySelector('.gallery-media');if(media)media.style.objectFit=c.fit;}}
 let resizeTimer;new ResizeObserver(()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(relayout,80);}).observe($('stage'));
 async function load(){try{if(p.get('demo')==='1')album=await G.demo();else if(p.get('local')==='1'){album=await G.op('albums','get',p.get('album'));if(!album)throw Error('Místní album v tomto prohlížeči není dostupné.');}else{const id=p.get('album'),token=p.get('token');if(!id||!token)throw Error('Vyberte album v administraci Fotogalerie.');const url=new URL(G.API+'/api/gallery/'+encodeURIComponent(id));url.searchParams.set('token',token);if(p.get('edu-profile'))url.searchParams.set('edu-profile',p.get('edu-profile'));const response=await fetch(url);const data=await response.json();if(!response.ok)throw Error(typeof data.detail==='string'?data.detail:'Album není dostupné.');album={...data,token,profile:p.get('edu-profile')||''};}album=await hydrateWebsite(album);prepare();await setupMusic();await show();}catch(e){message(e.message);}}
 if(p.has('edu-output')){
  if(!window.EduvizeOutputRuntime){message('Publikovaný výstup nyní není dostupný.');return;}
  EduvizeOutputRuntime.start({appId:'gallery',outputId:p.get('edu-output'),
   async render(snapshot){
    const next=await hydrateWebsite(EduvizeGalleryPublishedView.album(snapshot));
    generation++;loading=false;pendingMedia=false;clearPrefetched();usePresentation(snapshot.presentation);album=next;prepare();EduvizeGalleryPublishedView.apply(snapshot.presentation);await setupMusic();await show();
   },
   clear(){generation++;loading=false;pendingMedia=false;clearPrefetched();stopMusic();for(const video of activeVideos)stopMedia(video);activeVideos=[];album=null;currentFrame=null;pages=[];$('stage').replaceChildren();$('heading').hidden=true;$('page-info').textContent='';message('Tento výstup nyní není dostupný.');publicReady();},
   onError(){if(!album){const indicator=$('gallery-public-loading');if(indicator)indicator.textContent='Publikovanou galerii se nepodařilo načíst. Obnovte stránku.';}}
  });
  return;
 }
 async function receiveDraft(next,presentation){
  usePresentation(presentation);album=await hydrateWebsite(next);prepare();if(presentation&&window.EduvizeGalleryPublishedView)window.EduvizeGalleryPublishedView.apply(presentation);await setupMusic();if(loading){generation++;loading=false;pendingMedia=false;}await show();
 }
 if(p.get('preview')==='1'&&p.has('draft-preview')){
  message('Připravuji náhled…');window.EduvizeGalleryDraftPreview.receive(p.get('draft-preview'),receiveDraft,message);return;
 }
 if(p.get('preview')==='1'){message('Připravuji náhled…');addEventListener('message',async e=>{if(e.source!==parent||e.origin!==location.origin||e.data?.type!=='eduvize-gallery-preview')return;const next=e.data.album;const visualSettings={...next.settings};delete visualSettings.segment;delete visualSettings.viewMode;const signature=JSON.stringify({id:next.id,name:next.name,items:next.items,settings:visualSettings});if(signature===previewContent)return;previewContent=signature;await receiveDraft(next,e.data.presentation);});}else await load();
})();
