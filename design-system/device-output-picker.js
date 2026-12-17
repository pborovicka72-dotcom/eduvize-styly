/* Offer published Kiosk and Player outputs from the selected school profile during pairing. */
(function(root){
 'use strict';
 const c=root.EduvizeLicensing,host=document.getElementById('android-devices'),input=document.getElementById('device-output');
 if(!c||!host||!input||location.origin!=='https://test.skola.eduvize.cz')return;
 const field=input.closest('label'),screen=document.getElementById('device-screen'),label=document.createElement('label'),select=document.createElement('select'),hint=document.createElement('p');
 let generation=0,selectedPlace='';
 label.className='edu-admin__field';label.textContent='Zveřejněný výstup obrazovky';
 select.id='device-output-picker';select.required=true;label.append(select);field.before(label);
 hint.className='edu-admin__hint';hint.id='device-output-picker-status';label.after(hint);
 function manual(message){label.hidden=true;select.disabled=true;select.required=false;field.hidden=true;input.required=false;input.value='';hint.textContent=message;}
 function sync(){input.value=select.value;}
 function choice(newest,mode){
  select.replaceChildren();const option=document.createElement('option');option.value=newest.id;
  const when=newest.publishedAt?new Date(newest.publishedAt):null;
  const date=when&&Number.isFinite(when.getTime())?new Intl.DateTimeFormat('cs-CZ',{dateStyle:'medium',timeStyle:'short',timeZone:'Europe/Prague'}).format(when):'datum neznámé';
  option.textContent=(mode==='kiosk'?'Kiosek':'Přehrávač')+' · '+(newest.label||'Výstup')+' · Zveřejněno '+date;select.append(option);
  label.hidden=false;select.disabled=input.disabled;select.required=true;field.hidden=true;input.required=false;
  select.value=newest.id;sync();hint.textContent='Nejnovější publikovaný výstup je přiřazen automaticky. Novější publikace se projeví při dalším spojení obrazovky.';
 }
 select.addEventListener('change',sync);
 async function load(){
  const run=++generation,auth=c.auth.status(),profile=screen.selectedOptions[0]?.dataset.profileId,role=screen.selectedOptions[0]?.dataset.role,mode=role==='kiosk'?'kiosk':role==='display'?'player':null;
  const place=screen.value+'|'+profile+'|'+role;
  if(place!==selectedPlace){input.value='';selectedPlace=place;}
  manual('Načítám zveřejněné výstupy pro vybrané místo…');
  if(!auth.connected||!profile||!/^[a-f0-9]{32}$/.test(profile)||!mode){manual('Nejprve vyberte místo obrazovky.');return;}
  try{
   const result=await c.request('/api/account/screens/'+encodeURIComponent(screen.value)+'/latest-output?mode='+encodeURIComponent(mode),{},true);
   if(run!==generation||screen.selectedOptions[0]?.dataset.profileId!==profile||screen.value+'|'+profile+'|'+role!==selectedPlace)return;
   if(!result||result.mode!==mode||!/^[a-f0-9]{32}$/.test(result.id))throw Error('Neplatný výstup.');
   choice(result,mode);
 }catch(error){if(run===generation)manual(error.status===404?'Pro tento režim a profil zatím není publikovaný výstup. Nejprve jej vytvořte v aplikaci.':'Nejnovější publikovaný výstup se nepodařilo načíst. Zkuste to znovu.');}
 }
 c.auth.ready.then(load);root.addEventListener('eduvize-admin-auth-change',load);
 screen.addEventListener('change',load);
 if(root.MutationObserver)new root.MutationObserver(load).observe(screen,{childList:true});
})(window);
