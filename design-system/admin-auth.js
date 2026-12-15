/* Shared short-lived administration session. Never stores Microsoft/admin keys. */
(function(root){
  // Keep app defaults out of view until the selected school's profile is applied.
  const profilePaths=new Set([
    '/eduvize-skolni-kalendar/config','/eduvize-kiosek/config',
    '/config','/pocasi/config','/eduvize-svatky/config','/eduvize-aktuality/config','/eduvize-dokumenty/config',
    '/jidelnicek/config','/eduvize-jizdni-rady/config',
    '/eduvize-moudrost-dne/config','/aktuality/config',
    '/eduvize-fotogalerie/config','/eduvize-styly/fotogalerie/config','/fotogalerie/config',
    '/prubeh-dne/config','/skolni-systemy/config'
  ]);
  if(!profilePaths.has(location.pathname.replace(/\.html$/,''))||root.EduvizeProfileHydration)return;
  const html=document.documentElement;
  const style=document.createElement('style');
  style.textContent='html[data-edu-profile-hydration]::after{content:"Načítám nastavení profilu…";position:fixed;inset:0;z-index:2147483647;display:grid;place-items:center;background:var(--ev-bg,var(--edu-admin-bg,#eaf2f8));color:var(--ev-text,var(--edu-admin-ink,#142c46));font:600 clamp(18px,2vw,28px) system-ui,sans-serif;text-align:center;padding:24px}html[data-edu-profile-hydration="error"]::after{content:"Nastavení profilu se nepodařilo načíst. Obnovte stránku."}';
  document.head.append(style);
  let timer;
  function begin(){html.dataset.eduProfileHydration='loading';clearTimeout(timer);timer=setTimeout(()=>finish(Error('Načtení profilu trvá neobvykle dlouho. Obnovte stránku.')),180000);}
  function finish(error){clearTimeout(timer);if(error)html.dataset.eduProfileHydration='error';else delete html.dataset.eduProfileHydration;}
  root.EduvizeProfileHydration=Object.freeze({begin,finish});
  begin();
})(window);
(function(root){
 if(location.protocol==='https:'&&location.hostname==='pborovicka72-dotcom.github.io'){
  location.replace((location.origin+"")+location.pathname+location.search+location.hash);
  return;
 }
 if(root.EduvizeAdminAuth)return;
 const CENTRAL=(location.origin+""),DOCS=(location.origin+"");
 const HUB=(location.origin+"/eduvize-styly/aplikace.html"),KEY='eduvize-admin-session-v1';
 const ACCOUNT=(location.origin+"/eduvize-styly/ucet.html");
 const isAccount=location.origin===(location.origin+"")&&location.pathname==='/eduvize-styly/ucet.html';
 const outputAuthOnly=document.currentScript?.dataset.eduAuthUi==='none';
 const isHub=location.origin===(location.origin+"")&&location.pathname==='/eduvize-styly/aplikace.html';
 let session=null,validated=false,message='',expiryTimer,banner,refreshVersion=0,lastState='';

 let nextRequestId=0;
 function requestProgress(text,requestId,finished=false){root.dispatchEvent(new CustomEvent('eduvize-admin-request-progress',{detail:{text,requestId,finished}}));}
 async function sessionFetch(url,options={}){
  const method=(options.method||'GET').toUpperCase(),safe=method==='GET'||method==='HEAD';
  const deadline=Date.now()+180000,requestId=++nextRequestId;
  try{for(let attempt=0;;attempt++){
   const controller=new AbortController();
   const remaining=deadline-Date.now();
   if(remaining<=0)throw Error('Služba se zatím neprobudila. Uložené přihlášení zůstává zachované; zkuste to znovu.');
   const timer=setTimeout(()=>controller.abort(),Math.min(safe?45000:180000,remaining));
   const progress=setTimeout(()=>requestProgress('Čekám na službu. Pokud je uspaná, probouzí se; chvíli prosím počkejte…',requestId),8000);
   let response;
   try{
    response=await fetch(url,{...options,redirect:'error',signal:controller.signal});
    const transient=[502,503,504].includes(response.status);
    // Repeat reads and an explicitly rejected login, never an ambiguous mutation.
    const login=method==='POST'&&new URL(url).pathname==='/api/admin-session';
    if(!transient||(!safe&&!login)||attempt>=3||Date.now()>=deadline)return response;
   }catch(error){
    if(!safe||attempt>=3||Date.now()>=deadline){
     if(error.name==='AbortError'||error instanceof TypeError)throw Error('Služba nyní neodpovídá. Uložené přihlášení zůstává zachované; zkuste to znovu.');
     throw error;
    }
   }finally{clearTimeout(timer);clearTimeout(progress);}
   requestProgress('Čekám na spuštění služby a automaticky opakuji ověření…',requestId);
   await new Promise(resolve=>setTimeout(resolve,Math.min(3000,Math.max(0,deadline-Date.now()))));
  }}finally{requestProgress('',requestId,true);}
 }

 function read(storage){try{const s=JSON.parse(storage.getItem(KEY)||'null');return s&&typeof s.token==='string'&&s.token.startsWith('edu_')&&Number.isFinite(s.expiresAt)&&s.expiresAt*1000>Date.now()?s:null;}catch{return null}}
 function stored(){try{const tab=read(sessionStorage),local=read(localStorage);if(tab&&local&&tab.token!==local.token&&!isHub&&!isAccount&&tab.schoolId&&tab.schoolId===local.schoolId&&tab.scopes?.includes('configurations')&&!local.scopes?.includes('configurations'))return tab;return tab&&local?.token===tab.token?tab:sessionStorage.getItem('eduvize-admin-session-fallback')==='1'?tab||local:local||tab}catch{return null}}
 function persist(s,central=false){const value=JSON.stringify(s);sessionStorage.setItem(KEY,value);if(central||read(localStorage)?.token===s.token)localStorage.setItem(KEY,value);if(central)sessionStorage.removeItem('eduvize-admin-session-fallback')}
 function save(s,central=false){refreshVersion++;session=s;validated=true;try{persist(s,central)}catch{try{sessionStorage.setItem(KEY,JSON.stringify(s));sessionStorage.setItem('eduvize-admin-session-fallback','1');message='Prohlížeč nepovolil trvalé zapamatování. Přihlášení platí v této kartě.';}catch{message='Prohlížeč nepovolil zapamatování přihlášení.';}}changed();}
 function clear(all=false){refreshVersion++;const previous=session?.token;session=null;validated=false;try{if(all||read(sessionStorage)?.token===previous)sessionStorage.removeItem(KEY);if(all||read(localStorage)?.token===previous)localStorage.removeItem(KEY);}catch{}changed();}
 function getToken(scope){return validated&&session?.expiresAt*1000>Date.now()&&(!scope||session.scopes.includes(scope))?session.token:''}
 function cleanUrl(){const u=new URL(location.href);const hash=new URLSearchParams(u.hash.slice(1));if(hash.has('edu-auth-code'))u.hash=hash.get('edu-return-hash')||'';return u;}
 function loginUrl(returnTo=cleanUrl().href){const u=new URL(ACCOUNT);if(!isAccount){u.searchParams.set('returnTo',returnTo);if(getToken())u.searchParams.set('manage','1');}u.hash='account';return u.href}
 function changed(){clearTimeout(expiryTimer);if(session){expiryTimer=setTimeout(()=>{if(session?.expiresAt*1000>Date.now()){changed();return;}message='Přihlášení vypršelo. Obnovte je na stránce Účet a konfigurace.';clear();},Math.max(1,Math.min(2147483647,session.expiresAt*1000-Date.now())));}renderBanner();const state=JSON.stringify([!!getToken(),validated?session?.scopes:[],validated?session?.profileId||'':'',validated?session?.schoolId||'':'',validated?session?.support===true:false,session?.expiresAt||0,session?.user||null,message]);if(state!==lastState){lastState=state;root.dispatchEvent(new CustomEvent('eduvize-admin-auth-change'));}}
 async function json(response){const data=await response.json().catch(()=>({}));if(!response.ok){const e=Error(typeof data.detail==='string'?data.detail:'Služba není dostupná ('+response.status+').');e.status=response.status;throw e;}return data;}
 async function refresh(){
  const version=++refreshVersion,candidate=stored(),sameToken=session?.token===candidate?.token;session=candidate;if(!sameToken)validated=false;
  if(!session){changed();return;}
  const token=session.token;
  try{const data=await json(await sessionFetch(CENTRAL+'/api/admin-session',{cache:'no-store',headers:{Authorization:'Bearer '+token}}));if(version!==refreshVersion||stored()?.token!==token)return;session={...session,...data};validated=true;try{persist(session)}catch{}message='';changed();}
  catch(error){if(version!==refreshVersion||stored()?.token!==token)return;message=error.message;if(error.status===401){clear();}else changed();}
 }
 async function loginMicrosoft(remember=false){
  // The account can be shown inside the hub and deliberately borrows the
  // parent's auth object. Recognize that trusted account frame as this page.
  let embeddedAccount=false;
  if(!isAccount&&isHub&&root.top===root){
   try{const frame=root.document.getElementById('workflow-account-frame'),page=frame?.contentWindow;
    embeddedAccount=page?.location.origin===CENTRAL&&page.location.pathname==='/eduvize-styly/ucet.html'&&new URLSearchParams(page.location.search).get('edu-embedded')==='1'&&page.EduvizeAdminAuth===root.EduvizeAdminAuth;
   }catch{}
  }
  if(!isAccount&&!embeddedAccount)throw Error('Přihlášení Microsoftem otevřete na stránce účtu.');
  const verifier=btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(48)))).replaceAll('+','-').replaceAll('/','_').replaceAll('=','');
  const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier));
  const proof=btoa(String.fromCharCode(...new Uint8Array(bytes))).replaceAll('+','-').replaceAll('/','_').replaceAll('=','');
  const pending=JSON.stringify({verifier,createdAt:Date.now()});
  sessionStorage.setItem('eduvize-ms-login-v1',pending);try{localStorage.setItem('eduvize-ms-login-v1',pending);}catch{}
  const url=new URL(DOCS+'/auth/microsoft/login');url.searchParams.set('proof',proof);url.searchParams.set('remember',remember?'true':'false');root.top.location.assign(url.href);
 }
 async function upgradeWisdomSession(){
  if(location.pathname!=='/eduvize-moudrost-dne/config.html'||!session?.schoolId||getToken('configurations')||!getToken('documents'))return;
  const parent=session;
  const handoff=await json(await sessionFetch(CENTRAL+'/api/admin-session/handoff',{method:'POST',cache:'no-store',headers:{Authorization:'Bearer '+parent.token,'Content-Type':'application/json'},body:JSON.stringify({returnTo:cleanUrl().href})}));
  const child=await json(await sessionFetch(CENTRAL+'/api/admin-session/redeem',{method:'POST',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify({code:handoff.code})}));
  if(child.schoolId!==parent.schoolId||child.profileId!==parent.profileId||!child.scopes?.includes('configurations'))throw Error('Oprávnění pro správu výstupů se nepodařilo obnovit. Otevřete Moudrost dne z nabídky aplikací.');
  save(child);
 }
 async function initialize(){
  try{sessionStorage.removeItem('eduvize-documents-admin-token');}catch{}
  const u=new URL(location.href),hash=new URLSearchParams(u.hash.slice(1)),code=hash.get('edu-auth-code');
  const msError=hash.get('edu-ms-error');
  if(msError&&isAccount){u.hash='account';history.replaceState(null,'',u.href);sessionStorage.removeItem('eduvize-ms-login-v1');await refresh();message=msError.slice(0,400);changed();return;}
  const msTicket=hash.get('edu-ms-ticket'),emailTicket=hash.get('edu-email-ticket'),loginTicket=emailTicket||msTicket,loginKind=emailTicket?'email':'microsoft',pendingKey=emailTicket?'eduvize-email-login-v1':'eduvize-ms-login-v1';
  if(loginTicket)u.searchParams.delete('edu-login-return');
  if(loginTicket){
   u.hash='account';history.replaceState(null,'',u.href);
   try{
    if(!isAccount)throw Error('Přihlášení otevřete na stránce účtu.');
    let raw=sessionStorage.getItem(pendingKey);try{raw=raw||localStorage.getItem(pendingKey);localStorage.removeItem(pendingKey);}catch{}
    const pending=JSON.parse(raw||'null');sessionStorage.removeItem(pendingKey);
    if(!pending?.verifier||Date.now()-pending.createdAt>12*60*1000)throw Error('Přihlášení nebylo zahájeno v tomto prohlížeči nebo vypršelo.');
    const existing=stored();
    const data=await json(await sessionFetch(CENTRAL+'/api/admin-session/'+loginKind,{method:'POST',cache:'no-store',headers:{'Content-Type':'application/json',...(existing?.token?{Authorization:'Bearer '+existing.token}:{})},body:JSON.stringify({ticket:loginTicket,verifier:pending.verifier})}));
    message='';save(data,true);return;
   }catch(error){message=error.message;changed();return;}
  }
  if(code){
   u.hash=hash.get('edu-return-hash')||'';history.replaceState(null,'',u.href);
   try{save(await json(await sessionFetch(CENTRAL+'/api/admin-session/redeem',{method:'POST',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify({code})})));if(location.origin===(location.origin+"")&&read(localStorage))await refresh();return;}
   catch(error){message=error.message;clear();return;}
  }
  await refresh();
  try{await upgradeWisdomSession();}catch(error){message=error.message;changed();}
 }
 function need(scope){message=scope==='styles'?'Pro správu stylů se přihlaste na stránce Účet a konfigurace.':'Pro práci s aplikacemi se přihlaste na stránce Účet a konfigurace.';renderBanner();return message;}
 function failure(status,text=''){
  if(status===401){message='Přihlášení vypršelo. Obnovte je na stránce Účet a konfigurace.';clear();}
  else if(status===403){message='Pro tuto administraci doplňte přihlášení na stránce Účet a konfigurace.';renderBanner();}
  else if(status===503&&/připojení vypršelo/i.test(text)){message='Přihlášení je potřeba obnovit na stránce Účet a konfigurace.';renderBanner();}
 }
 async function authorizedFetch(value,options={},scope='documents'){
  await ready;const token=getToken(scope);if(!token)throw Error(need(scope));
  const u=new URL(value,location.href);
  const kioskOutput=scope==='configurations'&&u.origin===(location.origin+"")&&u.pathname==='/api/account/kiosk-outputs'&&(options.method||'GET').toUpperCase()==='POST'&&!u.username&&!u.password;
  const profileTheme=scope==='configurations'&&u.origin===CENTRAL&&u.pathname==='/api/design-system/profile-theme'&&(options.method||'GET').toUpperCase()==='POST'&&!u.username&&!u.password;
  const method=(options.method||'GET').toUpperCase();
  const schoolThemes=scope==='configurations'&&u.origin===CENTRAL&&!u.username&&!u.password&&((u.pathname==='/api/design-system/themes'&&['GET','POST'].includes(method))||(/^\/api\/design-system\/themes\/[A-Za-z0-9_-]{1,80}$/.test(u.pathname)&&['PUT','DELETE'].includes(method)));
  const schoolPreview=scope==='configurations'&&u.origin===CENTRAL&&u.pathname==='/skolni-systemy/api/admin/preview'&&method==='GET'&&!u.username&&!u.password&&[...u.searchParams.keys()].every(k=>['provider','date','target','entity','cached','days','view','className','timeRange'].includes(k))&&['cached','days','view','className','timeRange'].every(k=>u.searchParams.getAll(k).length<=1)&&(!u.searchParams.has('cached')||u.searchParams.get('cached')==='1')&&(!u.searchParams.has('days')||['1','2','3','4','5'].includes(u.searchParams.get('days')))&&(!u.searchParams.has('view')||['timetable','permanent'].includes(u.searchParams.get('view')))&&(!u.searchParams.has('timeRange')||['full','morning','afternoon'].includes(u.searchParams.get('timeRange')))&&(!u.searchParams.has('className')||u.searchParams.get('className').length<=120);
  const kioskExternalPolicy=scope==='configurations'&&u.origin===CENTRAL&&u.pathname==='/api/v1/kiosk-external-policy/resolve'&&method==='POST'&&!u.username&&!u.password&&!u.search;
  const schoolOverviewMenu=scope==='configurations'&&u.origin===CENTRAL&&u.pathname==='/skolni-systemy/api/overview-menu'&&method==='GET'&&!u.username&&!u.password&&u.searchParams.has('provider')&&u.searchParams.has('canteen')&&[...u.searchParams.keys()].every(k=>['provider','canteen'].includes(k));
  const allowed=kioskExternalPolicy||schoolPreview||schoolOverviewMenu||schoolThemes||profileTheme||kioskOutput||(scope==='styles'?u.origin===CENTRAL&&u.pathname.startsWith('/api/design-system/'):u.origin===DOCS&&u.pathname.startsWith('/api/admin/'));
  if(!allowed)throw Error('Nepovolená adresa administračního požadavku.');
  const response=await sessionFetch(u.href,{...options,cache:'no-store',redirect:'error',headers:{...(options.headers||{}),Authorization:'Bearer '+token}});
  if(!response.ok){const data=await response.clone().json().catch(()=>({}));if(session?.token===token&&stored()?.token===token)failure(response.status,typeof data.detail==='string'?data.detail:'');}
  return response;
 }
 async function login(stylesKey,documentsKey,remember=false){
  await ready;
  const headers={'Content-Type':'application/json'};if(getToken())headers.Authorization='Bearer '+session.token;
  const data=await json(await sessionFetch(CENTRAL+'/api/admin-session',{method:'POST',cache:'no-store',headers,body:JSON.stringify({stylesKey,documentsKey,remember:remember===true})}));
  message='';save(data,true);return data;
 }
 async function selectProfile(profileId){await ready;if(!getToken())throw Error(need());const data=await json(await sessionFetch(CENTRAL+'/api/admin-session/profile',{method:'PUT',cache:'no-store',headers:{Authorization:'Bearer '+session.token,'Content-Type':'application/json'},body:JSON.stringify({profileId})}));save({...session,profileId:data.profileId},true);await refresh();return session?.profileId||data.profileId;}
 async function operatorProfile(values){await ready;const token=getToken('styles');if(!token)throw Error('Přihlaste se jako správce Eduvize.');return json(await sessionFetch(CENTRAL+'/api/admin-session/operator',{method:values?'PUT':'GET',cache:'no-store',headers:{Authorization:'Bearer '+token,...(values?{'Content-Type':'application/json'}:{})},...(values?{body:JSON.stringify(values)}:{})}));}
 async function enterSupport(schoolId,reason){await ready;if(!getToken('styles')||session.schoolId)throw Error('Přihlaste se jako správce Eduvize.');const data=await json(await sessionFetch(CENTRAL+'/api/admin-session/support',{method:'PUT',cache:'no-store',headers:{Authorization:'Bearer '+session.token,'Content-Type':'application/json'},body:JSON.stringify({schoolId,reason})}));save({...session,...data},read(localStorage)?.token===session.token);return data;}
 async function leaveSupport(){await ready;await refresh();if(!getToken('styles')||session.support!==true)throw Error('Režim podpory není aktivní.');const data=await json(await sessionFetch(CENTRAL+'/api/admin-session/support',{method:'DELETE',cache:'no-store',headers:{Authorization:'Bearer '+session.token}}));save({...session,...data},read(localStorage)?.token===session.token);return data;}
 async function logout(){try{if(session)await json(await sessionFetch(CENTRAL+'/api/admin-session',{method:'DELETE',cache:'no-store',headers:{Authorization:'Bearer '+session.token}}));}finally{message='Odhlášeno ze správy Eduvize.';clear(true);}}
 async function handoff(returnTo){await ready;if(!getToken())throw Error(need());const data=await json(await sessionFetch(CENTRAL+'/api/admin-session/handoff',{method:'POST',cache:'no-store',headers:{Authorization:'Bearer '+session.token,'Content-Type':'application/json'},body:JSON.stringify({returnTo})}));const u=new URL(returnTo),hash=u.hash;if(session?.profileId)u.searchParams.set('edu-profile',session.profileId);u.hash=new URLSearchParams({'edu-auth-code':data.code,...(hash?{'edu-return-hash':hash}:{})}).toString();return u.href;}
 async function ensureConnection(scope='documents'){
  await ready;
  const key='eduvize-admin-connection-attempt-v1',target=cleanUrl().href;
  if(getToken(scope)){try{sessionStorage.removeItem(key);}catch{}return true;}
  let previous;try{previous=JSON.parse(sessionStorage.getItem(key)||'null');}catch{}
  if(previous?.target===target&&Date.now()-previous.createdAt<60000){
   throw Error('Přihlášení se nepodařilo předat do aplikace. Obnovte připojení na stránce Účet a konfigurace.');
  }
  try{sessionStorage.setItem(key,JSON.stringify({target,createdAt:Date.now()}));}catch{}
  message='Obnovuji připojení přes Účet a konfigurace…';renderBanner();
  const account=new URL(loginUrl(target));account.searchParams.delete('manage');
  location.replace(account.href);return false;
 }
 function renderBanner(){
  if(outputAuthOnly||isAccount||isHub||!document.body)return;
  if(!document.getElementById('edu-admin-session-style')){
   const style=document.createElement('style');style.id='edu-admin-session-style';
   style.textContent=`
    .edu-admin-session{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px 20px;padding:12px 16px;border:1px solid var(--ev-border,var(--edu-admin-border));border-radius:var(--ev-card-radius,var(--edu-admin-card-radius));background:var(--ev-surface,var(--edu-admin-surface));color:var(--ev-muted,var(--edu-admin-muted));font-family:var(--edu-admin-font,system-ui,sans-serif)}
    .edu-admin-session>.edu-admin-session__status{flex:1 1 240px;min-width:0;margin:0;font-size:13px;line-height:1.5;overflow-wrap:anywhere}
    .edu-admin-session>.edu-admin__button{flex:0 0 auto;margin:0;max-width:100%;font-size:13px;line-height:1.4;white-space:normal}
    @media(max-width:480px){.edu-admin-session{align-items:flex-start}.edu-admin-session>.edu-admin-session__status{flex-basis:100%}}
   `;document.head.append(style);
  }
  if(document.body.dataset.eduAuthBanner==='signed-in'&&!getToken()){banner?.remove();banner=null;return;}
  if(!banner||!banner.isConnected){banner=document.createElement('aside');banner.className='edu-admin-session';banner.setAttribute('role','status');const title=document.createElement('span'),link=document.createElement('a');title.className='edu-admin-session__status';link.className='edu-admin__button edu-admin__button--secondary';banner.append(title,link);const header=document.querySelector('main .edu-page-header');if(header)header.after(banner);else document.querySelector('main')?.prepend(banner);}
  banner.querySelector('span').textContent=message||(getToken()?'Přihlášeno do správy Eduvize.':'Přihlášení se spravuje na stránce Účet a konfigurace.');const a=banner.querySelector('a');a.href=loginUrl();a.textContent=getToken()?'Účet a připojení':'Přejít na přihlášení';
 }
 const ready=initialize();
 root.EduvizeAdminAuth=Object.freeze({ready,refresh,ensureConnection,operatorProfile,enterSupport,leaveSupport,getToken,fetch:authorizedFetch,login,loginMicrosoft,logout,handoff,selectProfile,loginUrl,need,failure,status:()=>({connected:!!getToken(),profileId:validated?session?.profileId||'':'',schoolId:validated?session?.schoolId||'':'',support:validated&&session?.support===true,user:validated?session?.user||null:null,scopes:validated?[...session.scopes]:[],expiresAt:session?.expiresAt||0,message}),cachedStatus:()=>stored(),CENTRAL,DOCS,HUB,ACCOUNT});
 if(!outputAuthOnly){
 const navigation=document.createElement('script');navigation.src=(location.origin+"/eduvize-styly/design-system/admin-navigation.js?v=92ec10e6057ac4c39eba");navigation.dataset.eduAdminNavigation='';document.head.append(navigation);
 const cloudModule=document.createElement('script');cloudModule.src=(location.origin+"/eduvize-styly/design-system/cloud-storage.js?v=92ec10e6057ac4c39eba");document.head.append(cloudModule);
 const linkLibrary=document.createElement('script');linkLibrary.src=(location.origin+"/eduvize-styly/design-system/generated-links.js?v=20261215-published-date-r1");document.head.append(linkLibrary);
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',renderBanner,{once:true});else renderBanner();
 }
 root.addEventListener('storage',e=>{if(e.key===KEY){refresh();}});
})(window);


