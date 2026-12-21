/* Protected same-origin News preview host. No authentication or publication implementation. */
(function(root){'use strict';
 const document=root.document,status=document.getElementById('preview-status'),host=document.getElementById('preview-host');let frame,viewport,isDocuments=false,isGallery=false,isWeather=false,isWisdom=false,isHolidays=false,isCalendar=false,isSchool=false,isDay=false;
 const appName=()=>isSchool?'Školních systémů':isDay?'Průběhu dne':isCalendar?'Školního kalendáře':isHolidays?'Svátků a jmenin':isWisdom?'Moudrosti dne':isWeather?'Počasí':isGallery?'Fotogalerie':isDocuments?'Dokumentů':'Aktualit';
 function fail(){if(viewport)viewport.destroy();if(frame)frame.remove();host.hidden=true;status.hidden=false;status.textContent=isHolidays?'Náhled Svátků a jmenin se nenačetl. Obnovte administraci a otevřete náhled znovu.':'Náhled '+appName()+' se nepodařilo otevřít. Ověřte přihlášení v původní správě a otevřete náhled znovu.';}
 try{
  root.opener=null;
  const q=new URL(root.location.href).searchParams;isDocuments=q.getAll('app').length===1&&q.get('app')==='documents';isGallery=q.getAll('app').length===1&&q.get('app')==='gallery';isWeather=q.getAll('app').length===1&&q.get('app')==='weather';isWisdom=q.getAll('app').length===1&&q.get('app')==='wisdom';isHolidays=q.getAll('app').length===1&&q.get('app')==='holidays';isCalendar=q.getAll('app').length===1&&q.get('app')==='school-calendar';isSchool=q.getAll('app').length===1&&q.get('app')==='school-systems';isDay=q.getAll('app').length===1&&q.get('app')==='day-progress';const authPreview=isSchool||isDay,allowed=authPreview?['width','height','profile','app']:isDocuments||isGallery||isWeather||isWisdom||isHolidays||isCalendar?['native','width','height','profile','app']:['native','width','height','profile'];
  if(isDocuments||isGallery||isWeather||isWisdom||isHolidays||isCalendar||authPreview){document.title='Náhled '+appName();status.textContent='Připravuji náhled '+appName()+'…';status.hidden=isDocuments||isSchool;}
  if([...q.keys()].some(k=>!allowed.includes(k))||allowed.some(k=>q.getAll(k).length!==1))throw Error('Invalid host');
  const width=Number(q.get('width')),height=Number(q.get('height')),profile=q.get('profile'),fragment=new URLSearchParams(root.location.hash.slice(1));
  const restoreKey='eduvize-protected-preview:'+q.get('app')+':'+profile+':'+width+'x'+height;
  const initialNative=authPreview&&fragment.size===1&&fragment.getAll('native').length===1?fragment.get('native'):null;
  let restoredNative=null;
  if(authPreview&&!initialNative){
   const state=root.history.state;
   if(state?.eduvizeProtectedPreviewKey===restoreKey)restoredNative=state.eduvizeProtectedNative;
   if(!restoredNative)try{restoredNative=root.sessionStorage.getItem(restoreKey);}catch{}
  }
  const native=initialNative||restoredNative||q.get('native'),url=new URL(native);
  if(![width,height].every(n=>Number.isInteger(n)&&n>0&&n<=8192)||!/^\d+$/.test(q.get('width'))||!/^\d+$/.test(q.get('height'))||!/^([a-f0-9]{32})$/.test(profile)||url.origin!==root.location.origin||url.username||url.password||(!authPreview&&url.hash)||!(isSchool?['/eduvize-skolni-systemy/index.html','/skolni-systemy/index.html'].includes(url.pathname):isDay?url.pathname==='/prubeh-dne/index.html':isCalendar?url.pathname==='/eduvize-skolni-kalendar/index.html':isHolidays?url.pathname==='/eduvize-svatky/index.html':isWisdom?['/eduvize-moudrost-dne/signage.html','/eduvize-moudrost-dne/index.html'].includes(url.pathname):isWeather?url.pathname==='/pocasi/static/draft-preview.html':isGallery?['/eduvize-styly/fotogalerie/index.html','/eduvize-fotogalerie/index.html'].includes(url.pathname):isDocuments?url.pathname==='/display':['/aktuality/','/aktuality/index.html','/eduvize-aktuality/','/eduvize-aktuality/index.html'].includes(url.pathname))||url.searchParams.getAll('preview').length!==1||url.searchParams.get('preview')!=='1'||url.searchParams.has('edu-output')||url.searchParams.getAll('edu-profile').length!==1||url.searchParams.get('edu-profile')!==profile||typeof root.EduvizePreviewViewport?.mount!=='function')throw Error('Invalid preview');
  if(authPreview){
   const code=new URLSearchParams(url.hash.slice(1));
   if(initialNative){
    if(code.size!==1||code.getAll('edu-auth-code').length!==1||!code.get('edu-auth-code'))throw Error('Invalid handoff');
    const reusable=new URL(url.href);reusable.hash='';
    try{root.sessionStorage.setItem(restoreKey,reusable.href);}catch{}
    root.history.replaceState({eduvizeProtectedPreviewKey:restoreKey,eduvizeProtectedNative:reusable.href},'',root.location.pathname+root.location.search);
   }else if(!restoredNative||url.hash)throw Error('Preview session unavailable');
  }
  if(isGallery&&(url.searchParams.getAll('draft-preview').length!==1||!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(url.searchParams.get('draft-preview'))||url.searchParams.getAll('ev_inner').length!==1||url.searchParams.get('ev_inner')!=='1'||url.searchParams.getAll('viewMode').length!==1||!['nsp','kiosk'].includes(url.searchParams.get('viewMode'))))throw Error('Invalid Gallery preview');
  if((isWeather||isHolidays)&&(url.searchParams.getAll('ev_inner').length!==1||url.searchParams.get('ev_inner')!=='1'||url.searchParams.getAll('viewMode').length!==1||!['nsp','kiosk'].includes(url.searchParams.get('viewMode'))))throw Error('Invalid physical preview');
  if(isCalendar&&(url.searchParams.getAll('viewMode').length!==1||!['nsp','kiosk'].includes(url.searchParams.get('viewMode'))||(url.searchParams.get('viewMode')==='nsp'&&(url.searchParams.getAll('ev_inner').length!==1||url.searchParams.get('ev_inner')!=='1'))||(url.searchParams.get('viewMode')==='kiosk'&&(url.searchParams.getAll('calendar_preview_inner').length!==1||url.searchParams.get('calendar_preview_inner')!=='1'))))throw Error('Invalid Calendar preview');
  if(!isDocuments&&!isSchool)status.hidden=false;
  if(isDocuments){host.style.opacity='0';host.style.pointerEvents='none';}
  frame=document.createElement('iframe');frame.title=isCalendar?'Náhled rozpracovaného Školního kalendáře':isHolidays?'Náhled rozpracovaných Svátků a jmenin':isWisdom?'Náhled rozpracované Moudrosti dne':isWeather?'Náhled rozpracovaného nastavení Počasí':'Náhled rozpracovaných '+appName();frame.referrerPolicy='no-referrer';host.append(frame);
  async function waitForNews(){
   const deadline=Date.now()+45000;
   while(Date.now()<deadline){
    const inner=frame.contentDocument?.querySelector('#edu-segment-host iframe'),page=inner?.contentDocument,loading=page?.getElementById('news-loading');
    if(page&&loading?.hidden===true&&!page.documentElement.hasAttribute('data-news-loading'))return;
    await new Promise(resolve=>root.setTimeout(resolve,100));
   }
   throw Error('News preview did not finish loading');
  }
  async function waitForHolidays(){
   const deadline=Date.now()+45000;
   while(Date.now()<deadline){
    const page=frame.contentDocument;
    if(page?.documentElement.dataset.eduOutputError==='true'||page?.getElementById('calendar-status')?.hidden===false)throw Error('Holidays preview could not load calendar data');
    const date=page?.getElementById('date')?.textContent?.trim();
    const names=page?.getElementById('names')?.textContent?.trim();
    // Older already-open editors may still load a cached draft without the
    // readiness attribute. Its rendered content is a sufficient signal too.
    if(page?.documentElement.dataset.eduOutputReady==='true'||date&&date!=='—'&&names&&names!=='Načítání…')return;
    await new Promise(resolve=>root.setTimeout(resolve,100));
   }
   throw Error('Holidays preview did not finish loading');
  }
  async function waitForDocuments(){
   const deadline=Date.now()+45000;
   while(Date.now()<deadline){
    const page=frame.contentDocument;
    if(page?.documentElement.dataset.eduOutputError==='true')throw Error('Documents preview could not load data');
    if(page?.documentElement.dataset.eduOutputReady==='true')return;
    await new Promise(resolve=>root.setTimeout(resolve,100));
   }
   throw Error('Documents preview did not finish loading');
  }
  async function waitForDay(){
   const deadline=Date.now()+20000;
   while(Date.now()<deadline){
    const page=frame.contentDocument,app=page?.getElementById('day-app');
    if(page?.getElementById('publication-state'))throw Error('Day preview could not load');
    if(app&&!app.hidden&&page.getElementById('day-boot-status')?.hidden===true&&
       /^\d{2}:\d{2}:\d{2}$/.test(page.getElementById('clock')?.textContent?.trim()||'')&&
       page.defaultView.getComputedStyle(app).visibility!=='hidden')return;
    await new Promise(resolve=>root.setTimeout(resolve,100));
   }
   throw Error('Day preview did not finish loading');
  }
  frame.addEventListener('load',async()=>{try{const actual=new URL(frame.contentWindow.location.href);if(actual.href==='about:blank')return;if(actual.origin!==url.origin||actual.pathname!==url.pathname||actual.search!==url.search||(!authPreview&&actual.hash)||(authPreview&&actual.hash&&actual.hash!==url.hash))throw Error('Redirected preview');if(isDocuments)await waitForDocuments();else if(isDay)await waitForDay();else if(isHolidays)await waitForHolidays();else if(!authPreview&&!isDocuments&&!isGallery&&!isWeather&&!isWisdom&&!isCalendar)await waitForNews();status.hidden=true;host.hidden=false;host.style.opacity='';host.style.pointerEvents='';viewport.fit();}catch{fail();}});
  // Keep the frame laid out and visible to the rendering engine while the opaque
  // loading status covers it. Safari may defer work in a hidden iframe.
  host.hidden=false;
  // Day previews render at the selected segment's physical resolution, as in
  // the editor and public output. Scale the complete iframe in this host.
  viewport=root.EduvizePreviewViewport.mount(frame,{host,width,height,aspect:false,preservePhysicalResolution:isHolidays,scaleInsideFrame:isGallery||isWeather||isDay});frame.src=url.href;
 }catch{fail();}
})(window);
