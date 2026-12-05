/* A verified session controls the account view and visibility of school information. */
(async function(root){
 const auth=root.EduvizeAdminAuth,host=document.getElementById('edu-account-panel');if(!auth||!host)return;
 if(root.top!==root.self){
  let trusted=false;
  try{trusted=root.parent.location.origin===root.location.origin&&root.parent.location.pathname==='/eduvize-styly/aplikace.html'&&root.parent.document.getElementById('workflow-account-frame')?.contentWindow===root;}catch{}
  if(!trusted){const link=document.createElement('a');link.href=auth.ACCOUNT;link.target='_top';link.rel='noopener';link.textContent='Otevřít přihlášení';host.replaceChildren(link);return;}
 }
 const $=id=>host.querySelector('#'+id),message=$('account-message');
 const disconnect=document.createElement('button');disconnect.type='button';disconnect.className='edu-admin__button edu-admin__button--secondary';disconnect.textContent='Odpojit OneDrive';disconnect.hidden=true;$('account-check').after(disconnect);let cloudReady=false;
 let initializing=true,busy=false,driveConnected=false,signingOut=false,linkSchoolId='',microsoftLinked=null;
 const params=new URL(location.href).searchParams;
 let requested=params.get('returnTo'),manage=params.get('manage')==='1'||params.get('edu-link-pending')==='1'||new URLSearchParams(location.hash.slice(1)).has('edu-confirm');
 try{if(requested)sessionStorage.setItem('eduvize-account-return',requested);else if(params.get('onedrive')==='connected'){requested=sessionStorage.getItem('eduvize-account-return');manage=!!requested;}}catch{}
 const pendingLinkNotice='Propojení účtu Microsoft dokončete potvrzovacím odkazem v e-mailu správce školy. Odkaz platí 10 minut.';
 let pendingLink=params.get('edu-link-pending')==='1';
 let accountMessage=pendingLink?pendingLinkNotice:'',pendingProgress=new Map();
 const supportNotice='Propojení Microsoft účtu školy provede její správce po přihlášení do vlastního účtu. V režimu podpory to nelze nastavit.';
 function showMessage(){const connected=auth.status().connected&&!initializing&&!signingOut;const target=connected?$('account-microsoft-message')||message:message;const text=[...pendingProgress.values()].at(-1)||accountMessage||(connected&&auth.status().support?supportNotice:'');message.textContent=target===message?text:'';if(target!==message)target.textContent=text;}
 function say(text){accountMessage=text;showMessage();}
 function status(){
  const s=auth.status(),connected=s.connected&&!initializing&&!signingOut,unverified=!connected&&!signingOut&&s.expiresAt*1000>Date.now(),checking=initializing||unverified||signingOut;
  host.setAttribute('aria-labelledby',connected?'account-connected-title':'account');
  document.body.dataset.accountState=checking?'loading':connected?'signed-in':'signed-out';
  $('account-loading').hidden=!checking;
  $('account-loading-text').textContent=signingOut?'Odhlašuji…':initializing?'Ověřuji přihlášení…':s.message||'Uložené přihlášení se zatím nepodařilo ověřit.';
  $('account-retry').hidden=initializing||!unverified;
  $('account-retry').disabled=busy;
  $('account-login-view').hidden=checking||connected;
  $('account-connected-view').hidden=!connected;
  showMessage();
  document.querySelectorAll('[data-account-private]').forEach(node=>{node.hidden=!connected||(node.hasAttribute('data-account-school')&&!s.schoolId)||(node.hasAttribute('data-account-operator')&&(!!s.schoolId||!s.scopes.includes('styles')));});
  $('account-connected-title').textContent=s.schoolId?'Můj účet':'Účet správce Eduvize';
  $('account-session').textContent=connected?(s.schoolId?'Přihlášeno do správy školy.':'Přihlášeno jako správce služby.') : '';
  $('account-microsoft-login').disabled=busy||initializing;
  $('account-login').disabled=busy||initializing;
  $('account-logout').disabled=busy||!connected;
  $('account-drive').hidden=!s.scopes.includes('documents');
  if($('account-link-microsoft'))$('account-link-microsoft').hidden=!connected||!s.schoolId||linkSchoolId!==s.schoolId||microsoftLinked!==false||s.support;
  $('account-microsoft').disabled=busy||!connected||!s.scopes.includes('documents');
  $('account-microsoft').textContent=driveConnected?'Obnovit připojení':'Připojit OneDrive';
  $('account-microsoft').classList.toggle('edu-admin__button--secondary',driveConnected);
  $('account-check').disabled=busy||!connected||!s.scopes.includes('documents');
  disconnect.hidden=!connected||!driveConnected||!cloudReady;disconnect.disabled=busy||!connected;
  $('account-return').hidden=!requested||!connected;
  $('account-return').disabled=busy||!connected;
 }
 async function connection(){
  if(!auth.getToken('documents')){driveConnected=false;status();return false;}
  const token=auth.getToken('documents');$('account-onedrive').textContent='Ověřuji připojení…';
  try{
   const r=await auth.fetch(auth.DOCS+'/api/admin/status?verify=1',{},'documents'),d=await r.json();
   if(auth.getToken('documents')!==token)return false;
   if(!r.ok)throw Error(d.detail||'Připojení nelze ověřit.');
   driveConnected=!!d.connected;
   $('account-onedrive').textContent=d.connected?'Připojeno'+(d.account?.displayName?' · '+d.account.displayName:'')+'.':d.needsReconnect?'Připojení vypršelo. Obnovte je tlačítkem níže.':'OneDrive zatím není připojený.';
   status();return true;
  }catch(e){if(auth.getToken('documents')===token){driveConnected=false;$('account-onedrive').textContent=e.message;status();}return false;}
 }
 async function work(text,fn){if(busy)return;busy=true;say(text);status();try{await fn();}catch(e){say(e.message);}finally{busy=false;status();}}
 function needsDrive(){try{return new URL(requested).searchParams.get('edu-require-drive')==='1';}catch{return false;}}
 async function returnToApp(){if(!auth.status().connected)throw Error('Nejprve se přihlaste do Eduvize.');const url=await auth.handoff(requested);try{sessionStorage.removeItem('eduvize-account-return');}catch{}location.replace(url);}
 $('account-form').onsubmit=e=>{e.preventDefault();work('Ověřuji přihlášení…',async()=>{const key=$('account-key').value.trim();if(!key)throw Error('Vyplňte klíč správce služby.');await auth.login(key,key,$('account-remember').checked);$('account-key').value='';say('');await connection();if(requested&&(!needsDrive()||driveConnected))await returnToApp();});};
 $('account-microsoft-login').onclick=()=>work('Otevírám přihlášení Microsoft…',()=>auth.loginMicrosoft($('account-remember').checked));
 $('account-retry').onclick=()=>work('Znovu ověřuji přihlášení…',()=>auth.refresh());
 if($('account-link-microsoft'))$('account-link-microsoft').onclick=()=>work('Otevírám propojení Microsoft…',()=>auth.loginMicrosoft($('account-remember').checked));
 $('account-logout').onclick=()=>{signingOut=true;status();work('Odhlašuji…',async()=>{try{await auth.logout();}finally{signingOut=false;driveConnected=false;$('account-onedrive').textContent='Ověřuji připojení…';status();}say('Odhlášení proběhlo úspěšně.');});};
 disconnect.onclick=()=>work('Odpojuji OneDrive pro import…',async()=>{const response=await auth.fetch(auth.DOCS+'/api/admin/microsoft',{method:'DELETE'},'documents');const data=await response.json();if(!response.ok)throw Error(data.detail||'Odpojení se nepodařilo.');driveConnected=false;$('account-onedrive').textContent='OneDrive není připojený. Dokumenty a nastavení používají cloud Eduvize.';say('OneDrive je odpojený. Přihlášení do Eduvize zůstává platné.');status();});
 root.addEventListener('eduvize-cloud-migrated',()=>{cloudReady=true;status();});
 $('account-check').onclick=()=>work('Ověřuji OneDrive…',async()=>{say(await connection()?'Připojení bylo ověřeno.':'Připojení nyní nelze ověřit. Zkuste to znovu.');});
 $('account-microsoft').onclick=()=>work('Otevírám připojení OneDrive…',async()=>{const r=await auth.fetch(auth.DOCS+'/api/admin/microsoft/start',{method:'POST'},'documents'),data=await r.json();if(!r.ok)throw Error(data.detail||'Připojení nelze otevřít.');const u=new URL(data.url);if(u.origin!==auth.DOCS||u.pathname!=='/auth/microsoft/storage/start')throw Error('Neplatná adresa připojení OneDrive.');location.assign(u.href);});
 $('account-return').onclick=()=>work('Otevírám administraci…',returnToApp);
 root.addEventListener('eduvize-school-account-loaded',event=>{linkSchoolId=event.detail.schoolId;microsoftLinked=event.detail.microsoftLinked;if(microsoftLinked&&pendingLink){pendingLink=false;say('');const url=new URL(location.href);url.searchParams.delete('edu-link-pending');history.replaceState(null,'',url.href);}status();});
 root.addEventListener('eduvize-admin-auth-change',()=>{status();if(!initializing&&!auth.status().connected){driveConnected=false;say(auth.status().message||'');}});
 root.addEventListener('eduvize-admin-request-progress',event=>{const d=event.detail;if(!d||!Number.isInteger(d.requestId))return;if(d.finished)pendingProgress.delete(d.requestId);else if(d.text)pendingProgress.set(d.requestId,d.text);showMessage();});
 status();
 auth.ready.then(async()=>{initializing=false;status();if(!auth.status().connected){say(pendingLink?pendingLinkNotice:auth.status().message||'');return;}if(requested&&!manage&&!needsDrive()){try{await returnToApp();}catch(e){say(e.message);}return;}await connection();if(auth.status().connected)say(pendingLink?pendingLinkNotice:'');if(requested&&!manage&&auth.status().connected&&(!needsDrive()||driveConnected)){try{await returnToApp();}catch(e){say(e.message);}}}).catch(e=>{initializing=false;status();say(e.message);});
})(window);
