/* Shared application settings shell. Forms remain native; no iframe is used. */
(function(){
 'use strict';
 if(new URLSearchParams(location.search).get('edu-embedded')==='1'){
  document.documentElement.dataset.eduEmbedded='1';
  return;
 }
 const profileSlot=document.getElementById('workflow-app-profile-slot');
 const session=document.getElementById('workflow-app-session');
 const account=document.querySelector('.workflow-app-account');
 if(!profileSlot||!session||!account)return;
 const titles={
  '/eduvize-kiosek/config.html':'Kiosek',
  '/prubeh-dne/config.html':'Průběh dne',
  '/skolni-systemy/config.html':'Školní systémy',
  '/aktuality/config':'Aktuality školy',
  '/config':'Dokumenty školy',
  '/eduvize-styly/fotogalerie/config.html':'Fotogalerie',
  '/eduvize-fotogalerie/config.html':'Fotogalerie',
  '/jidelnicek/config.html':'Jídelníček',
  '/eduvize-jizdni-rady/config.html':'Jízdní řády',
  '/eduvize-moudrost-dne/config.html':'Moudrost dne',
  '/pocasi/config':'Počasí',
  '/eduvize-svatky/config.html':'Svátky a jmeniny',
  '/eduvize-skolni-kalendar/config.html':'Školní kalendář'
 };
 let syncing=false;
 function sync(){
  if(syncing)return;
  syncing=true;
  try{
   const picker=[...document.querySelectorAll('.edu-profile-panel')].find(node=>node.isConnected&&node.parentElement!==profileSlot);
   if(picker)profileSlot.append(picker);
   const heading=document.querySelector('.workflow-app-heading h1');
   if(heading&&titles[location.pathname]&&heading.textContent!==titles[location.pathname])heading.textContent=titles[location.pathname];
   for(const panel of document.querySelectorAll('main.edu-admin-page .edu-profile-current')){
    panel.classList.add('workflow-app-status');
    panel.querySelector('.edu-profile-current__name')?.remove();
    for(const link of panel.querySelectorAll(':scope > a.edu-admin__button'))link.remove();
   }
   for(const banner of document.querySelectorAll('main.edu-admin-page>.edu-admin-session')){
    const message=banner.querySelector('.edu-admin-session__status')?.textContent?.trim();
    if(message)session.textContent=message;
    banner.remove();
   }
   const status=window.EduvizeAdminAuth?.status?.();
   if(!session.textContent.trim()||session.textContent==='Ověřuji přihlášení…')session.textContent=status?.connected?'Přihlášeno do správy školy':'Pro správu se přihlaste';
   const name=status?.user?.name||status?.user?.email||'';
   if(name){account.title=name;account.setAttribute('aria-label','Můj účet: '+name);}
  }finally{syncing=false;}
 }
 function start(){sync();new MutationObserver(sync).observe(document.body,{childList:true,subtree:true});window.addEventListener('eduvize-admin-auth-change',sync);window.addEventListener('eduvize-profile-selected',sync);}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
