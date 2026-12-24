/* Show the number of screens assigned to the selected profile. */
(function(root){
 'use strict';
 const host=document.querySelector('[data-edu-screen-overview]');
 if(!host)return;
 const count=host.querySelector('[data-screen-count]');
 const status=host.querySelector('[data-screen-status]');
 let generation=0;

 async function read(path,token,signal){
  const response=await fetch(path,{cache:'no-store',redirect:'error',signal,headers:{Authorization:'Bearer '+token}});
  if(!response.ok)throw Error(String(response.status));
  return response.json();
 }

 async function load(){
  const version=++generation;
  if(location.hash!=='#odkazy')return;
  count.textContent='—';
  status.textContent='Načítám evidované obrazovky…';
  const auth=root.EduvizeAdminAuth;
  try{await auth?.ready;}catch{}
  if(version!==generation)return;
  const identity=auth?.status();
  const token=auth?.getToken('configurations');
  if(!token||!identity?.schoolId||!identity?.profileId){
   status.textContent='Pro zobrazení obrazovek se přihlaste a vyberte profil školy.';
   return;
  }
  const controller=new AbortController();
  const timeout=setTimeout(()=>controller.abort(),12000);
  let screens;
  try{
   screens=await read('/api/account/screens',token,controller.signal);
  }catch{
   if(version===generation)status.textContent='Evidenci obrazovek se nepodařilo načíst. Zkuste to znovu.';
   return;
  }finally{clearTimeout(timeout);}
  if(version!==generation||auth.status().schoolId!==identity.schoolId||auth.status().profileId!==identity.profileId)return;
  if(!Array.isArray(screens.items)){
   status.textContent='Evidenci obrazovek se nepodařilo načíst. Zkuste to znovu.';
   return;
  }
  const assigned=screens.items.filter(item=>item.state==='declared'&&item.profileId===identity.profileId);
  count.textContent=String(assigned.length);
  status.textContent=assigned.length?'Přiřazené k vybranému profilu':'K tomuto profilu není přiřazená žádná obrazovka.';
 }
 root.addEventListener('hashchange',load);
 root.addEventListener('eduvize-admin-auth-change',load);
 root.addEventListener('eduvize-profile-selected',load);
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',load,{once:true});else load();
})(window);
