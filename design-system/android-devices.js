/* School-authorized test installation management. No credentials in URLs. */
(function(root){
 'use strict';
 const c=root.EduvizeLicensing,host=document.getElementById('android-devices');
 if(!c||!host||location.origin!=='https://test.skola.eduvize.cz')return;
 const {auth,$,request,text,say}=c,form=$('device-pair-form'),placeHost=$('screen-places'),placeForm=$('screen-place-form');let generation=0,ready=false,busy=false,placeBusy=false;
 const own=()=>auth.status().connected&&!!auth.status().schoolId;
 function buttons(){for(const control of form.querySelectorAll('input,select,button'))control.disabled=!ready||busy;}
 function failure(error,kind){
  if(error.status===401)return 'Přihlášení vypršelo. Přihlaste se znovu.';
  if(error.status===403)return kind==='screens'?'Nemáte oprávnění zobrazit evidenci obrazovek.':'Nemáte oprávnění spravovat Android obrazovky.';
  if(error.status===404&&kind==='devices')return 'Párování Android obrazovek zatím není v testovacím prostředí dostupné.';
  return kind==='screens'?'Evidenci obrazovek se nyní nepodařilo načíst. Zkuste to později.':'Služba Android obrazovek nyní není dostupná. Zkuste to později.';
 }
 async function load(){
  const version=++generation;ready=false;buttons();host.hidden=!own();if(placeHost)placeHost.hidden=!own();$('device-list').replaceChildren();$('device-screen').replaceChildren();$('screen-place-list')?.replaceChildren();
  if(!own()){say('device-status','');return;}
  say('device-status','Ověřuji dostupnost Android obrazovek…');
  const [screens,devices]=await Promise.allSettled([request('/api/account/screens',{},true),request('/api/account/devices',{},true)]);
  if(version!==generation||!own())return;
  const messages=[];
  const screensOk=screens.status==='fulfilled'&&Array.isArray(screens.value.items);
  const devicesOk=devices.status==='fulfilled'&&Array.isArray(devices.value.items);
  if(!screensOk)messages.push(failure(screens.reason||{},'screens'));
  if(!devicesOk)messages.push(failure(devices.reason||{},'devices'));
  const places=screensOk?screens.value.items.filter(s=>s.state==='declared'):[];
  if(screensOk&&placeHost){
   const paired=new Set(devicesOk?devices.value.items.filter(d=>d.state==='active').map(d=>d.screenId):[]);
   $('screen-place-list').replaceChildren(...screens.value.items.filter(s=>s.state==='declared').map(screen=>{
    const row=document.createElement('div');row.className='screen-place-row';
    row.append(text('strong',screen.name),text('small',(screen.role==='kiosk'?'Kiosek':'Obrazovka')+' · '+(paired.has(screen.id)?'Zařízení spárováno':'Čeká na spárování')));
    return row;
   }));
  }
  $('device-screen').replaceChildren(...places.map(s=>{const option=text('option',s.name);option.value=s.id;option.dataset.profileId=s.profileId;return option;}));
  if(devicesOk){
   const active=devices.value.items.filter(d=>d.state==='active');
   const names=new Map(screensOk?screens.value.items.map(s=>[s.id,s.name]):[]);
   $('device-list').replaceChildren(...(active.length?active.map(d=>{
    const row=document.createElement('p'),details=document.createElement('span');
    details.append(text('strong',names.get(d.screenId)||'Obrazovka'),text('small','Zařízení '+d.id.slice(0,8)+' · Výstup '+d.outputId.slice(0,8)));
    row.append(details);
    const button=text('button','Odvolat instalaci');button.type='button';button.onclick=async()=>{button.disabled=true;try{await request('/api/account/devices/'+encodeURIComponent(d.id)+'/revoke',{method:'POST',body:'{}'},true);await load();}catch(e){say('device-status',failure(e,'devices'));button.disabled=false;}};row.append(button);
    return row;
   }):[text('p','Zatím není připojena žádná aktivní obrazovka.')]));
  }
  if(screensOk&&devicesOk&&!places.length)messages.push('Pro párování není k dispozici žádné aktivní evidované místo.');
  ready=screensOk&&devicesOk&&places.length>0;buttons();say('device-status',[...new Set(messages)].join(' '));
 }
 form.addEventListener('submit',async event=>{
  event.preventDefault();if(!ready||busy)return;
  const version=generation;busy=true;buttons();say('device-status','Zpracovávám…');
  try{
   await request('/api/account/device-pairings/approve',{method:'POST',body:JSON.stringify({code:$('device-code').value.trim().toUpperCase(),fingerprint:$('device-fingerprint').value.trim(),screenId:$('device-screen').value,outputId:$('device-output').value.trim()})},true);
   if(version!==generation||!own())return;
   const screenId=$('device-screen').value,screenName=$('device-screen').selectedOptions[0]?.textContent||'obrazovce';
   $('device-code').value='';$('device-fingerprint').value='';await load();
   if(ready){$('device-screen').value=screenId;$('device-screen').dispatchEvent(new Event('change'));say('device-status','Kiosek je přiřazen k místu „'+screenName+'“. Panel si jej při spojení obvykle načte do 30 sekund.');}
  }catch(e){if(version===generation&&own()){
   if(e.status===409||e.status===404){$('device-code').value='';$('device-fingerprint').value='';}
   say('device-status',e.status===409?'Párovací kód vypršel. Na Android obrazovce spusťte nové párování a načtěte nový QR kód.':e.status===404?'Párovací kód, místo nebo publikovaný výstup nebyl nalezen. Zkontrolujte výběr a případně spusťte nové párování.':e.message||failure(e,'devices'));
  }}
  finally{busy=false;buttons();}
 });
 if(placeForm)placeForm.addEventListener('submit',async event=>{
  event.preventDefault();if(!own()||placeBusy)return;
  const profileId=auth.status().profileId,name=$('screen-place-name').value.trim();
  if(!profileId){say('screen-place-status','Nejprve vyberte profil školy.');return;}
  if(!name)return;
  placeBusy=true;const submit=placeForm.querySelector('[type=submit]');submit.disabled=true;
  say('screen-place-status','Přidávám místo…');
  try{
   await request('/api/account/screens',{method:'POST',body:JSON.stringify({name,profileId,role:$('screen-place-role').value})},true);
   $('screen-place-name').value='';await load();say('screen-place-status','Místo bylo přidáno. Nyní k němu můžete spárovat zařízení.');
  }catch(error){say('screen-place-status',error.message||'Místo se nepodařilo přidat.');}
  finally{placeBusy=false;submit.disabled=false;}
 });
 buttons();root.addEventListener('eduvize-admin-auth-change',load);auth.ready.then(load);
})(window);
