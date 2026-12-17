/* School-authorized test installation management. No credentials in URLs. */
(function(root){
 'use strict';
 const c=root.EduvizeLicensing,host=document.getElementById('android-devices');
 if(!c||!host||location.origin!=='https://test.skola.eduvize.cz')return;
 const {auth,$,request,text,say}=c,form=$('device-pair-form'),placeHost=$('screen-places'),placeForm=$('screen-place-form');let generation=0,ready=false,busy=false,placeBusy=false;
 const displayOption=$('screen-place-role')?.querySelector('option[value="display"]');
 if(displayOption)displayOption.textContent='Přehrávač';
 const own=()=>auth.status().connected&&!!auth.status().schoolId;
 function buttons(){for(const control of form.querySelectorAll('input,select,button'))control.disabled=!ready||busy;}
 function failure(error,kind){
  if(error.status===401)return 'Přihlášení vypršelo. Přihlaste se znovu.';
  if(error.status===403)return kind==='screens'?'Nemáte oprávnění zobrazit evidenci obrazovek.':'Nemáte oprávnění spravovat Android obrazovky.';
  if(error.status===404&&kind==='devices')return 'Párování Android obrazovek zatím není v testovacím prostředí dostupné.';
  return kind==='screens'?'Evidenci obrazovek se nyní nepodařilo načíst. Zkuste to později.':'Služba Android obrazovek nyní není dostupná. Zkuste to později.';
 }
 async function latestOutput(screenId,mode){
  return request('/api/account/screens/'+encodeURIComponent(screenId)+'/latest-output?mode='+encodeURIComponent(mode),{},true);
 }
 async function configureDevice(device,screen){
  const mode=screen.role==='kiosk'?'kiosk':'player';
  let newest;try{newest=await latestOutput(screen.id,mode);}catch(error){if(error.status!==404)throw error;}
  const dialog=document.createElement('dialog'),heading=text('h3',(mode==='kiosk'?'Kiosek':'Přehrávač')+' · '+screen.name),form=document.createElement('form');
  form.method='dialog';form.className='screen-device-mode-form';
  form.append(text('p',newest?'Nejnovější publikovaný výstup: '+(newest.label||'Výstup')+' · '+newest.id.slice(0,8):'Pro tento režim zatím není publikovaný výstup.'));
  const actions=document.createElement('div'),save=text('button','Přiřadit nejnovější výstup'),cancel=text('button','Zrušit');
  save.type='button';save.disabled=!newest;cancel.type='button';cancel.onclick=()=>dialog.close();
  save.onclick=async()=>{
   if(!newest)return;
   const payload={kioskOutputId:mode==='kiosk'?newest.id:null,playerOutputId:mode==='player'?newest.id:null,defaultMode:mode};
   save.disabled=true;
   try{await request('/api/account/devices/'+encodeURIComponent(device.id)+'/outputs',{method:'POST',body:JSON.stringify(payload)},true);dialog.close();await load();}
   catch(error){say('device-status',error.message||failure(error,'devices'));save.disabled=false;}
  };
  actions.append(save,cancel);form.append(actions);dialog.append(heading,form);document.body.append(dialog);
  dialog.addEventListener('close',()=>dialog.remove(),{once:true});dialog.showModal();
 }
 function configurePin(device,screenName){
  const dialog=document.createElement('dialog'),heading=text('h3','PIN správy · '+screenName),form=document.createElement('form');
  form.method='dialog';
  function field(hint){const label=text('label',hint),input=document.createElement('input');input.type='password';input.inputMode='numeric';input.autocomplete='new-password';input.minLength=6;input.maxLength=12;label.append(input);form.append(label);return input;}
  const first=field('Nový PIN (6 až 12 číslic)'),second=field('Potvrzení PINu'),feedback=text('p','');
  const save=text('button','Uložit PIN'),cancel=text('button','Zrušit');save.type='button';cancel.type='button';cancel.onclick=()=>dialog.close();
  save.onclick=async()=>{
   if(!/^[0-9]{6,12}$/.test(first.value)){feedback.textContent='PIN musí mít 6 až 12 číslic.';return;}
   if(first.value!==second.value){feedback.textContent='PINy se neshodují.';return;}
   save.disabled=true;
   try{await request('/api/account/devices/'+encodeURIComponent(device.id)+'/management-pin',{method:'POST',body:JSON.stringify({pin:first.value})},true);
    first.value='';second.value='';dialog.close();await load();say('device-status','PIN správy byl nastaven.');}
   catch(error){feedback.textContent=error.message||failure(error,'devices');save.disabled=false;}
  };
  form.append(feedback,save,cancel);dialog.append(heading,form);document.body.append(dialog);
  dialog.addEventListener('close',()=>{first.value='';second.value='';dialog.remove();},{once:true});dialog.showModal();first.focus();
 }
 async function load(){
  const version=++generation;ready=false;buttons();host.hidden=!own();if(placeHost)placeHost.hidden=!own();$('device-list').replaceChildren();$('device-screen').replaceChildren();$('screen-place-list')?.replaceChildren();
  if(!own()){const badge=$('screen-updates-badge');if(badge)badge.hidden=true;say('device-status','');return;}
  say('device-status','Ověřuji dostupnost Android obrazovek…');
  const [screens,devices,updates]=await Promise.allSettled([request('/api/account/screens',{},true),request('/api/account/devices',{},true),request('/api/account/device-updates',{},true)]);
  if(version!==generation||!own())return;
  const messages=[];
  const screensOk=screens.status==='fulfilled'&&Array.isArray(screens.value.items);
  const devicesOk=devices.status==='fulfilled'&&Array.isArray(devices.value.items);
  const release=updates.status==='fulfilled'?updates.value.release:null;
  const approved=new Map(updates.status==='fulfilled'?(updates.value.items||[]).map(item=>[item.deviceId,item.approved]):[]);
  if(!screensOk)messages.push(failure(screens.reason||{},'screens'));
  if(!devicesOk)messages.push(failure(devices.reason||{},'devices'));
  const profileId=auth.status().profileId;
  const places=screensOk?screens.value.items.filter(s=>s.state==='declared'&&s.profileId===profileId):[];
  const active=devicesOk?devices.value.items.filter(d=>d.state==='active'):[];
  const pendingUpdates=release?active.filter(d=>places.some(s=>s.id===d.screenId)&&typeof d.appVersionCode==='number'&&d.appVersionCode<release.versionCode&&!approved.get(d.id)).length:0;
  const badge=$('screen-updates-badge');if(badge){badge.hidden=!pendingUpdates;badge.textContent=pendingUpdates?String(pendingUpdates):'';}
  if($('screen-place-count'))$('screen-place-count').textContent=String(places.length);
  if($('screen-online-count'))$('screen-online-count').textContent=String(active.filter(d=>d.online&&places.some(s=>s.id===d.screenId)).length);
  if(screensOk&&placeHost){
   const paired=new Map(active.map(d=>[d.screenId,d]));
   $('screen-place-list').replaceChildren(...places.map(screen=>{
    const row=document.createElement('div');row.className='screen-place-row';
    const description=paired.get(screen.id),label=document.createElement('span'),actions=document.createElement('span');
    label.append(text('strong',screen.name),text('small',(screen.role==='kiosk'?'Kiosek':'Přehrávač')+' · '+(description?.online?'Online':description?'Spárováno · offline':'Čeká na spárování')));
    actions.className='screen-place-actions';
    const rename=text('button','Přejmenovat');rename.type='button';rename.className='edu-admin__button edu-admin__button--secondary';
    rename.onclick=async()=>{const name=prompt('Nový název místa',screen.name)?.trim();if(!name||name===screen.name)return;rename.disabled=true;try{await request('/api/account/screens/'+encodeURIComponent(screen.id),{method:'PUT',body:JSON.stringify({name,profileId:screen.profileId,role:screen.role,state:'declared',expectedRevision:screen.revision})},true);await load();}catch(e){say('screen-place-status',e.message);}finally{rename.disabled=false;}};
    const retire=text('button','Vyřadit');retire.type='button';retire.className='edu-admin__button edu-admin__button--secondary';
    retire.onclick=async()=>{if(!confirm('Vyřadit místo „'+screen.name+'“? Připojený panel přestane přehrávat výstup.'))return;retire.disabled=true;try{await request('/api/account/screens/'+encodeURIComponent(screen.id),{method:'PUT',body:JSON.stringify({name:screen.name,profileId:screen.profileId,role:screen.role,state:'retired',expectedRevision:screen.revision})},true);await load();}catch(e){say('screen-place-status',e.message);}finally{retire.disabled=false;}};
    const changeMode=text('button',screen.role==='kiosk'?'Změnit na Přehrávač':'Změnit na Kiosek');changeMode.type='button';changeMode.className='edu-admin__button edu-admin__button--secondary';
    changeMode.onclick=async()=>{
     const role=screen.role==='kiosk'?'display':'kiosk',mode=role==='display'?'player':'kiosk';
     changeMode.disabled=true;say('screen-place-status','Ověřuji nejnovější výstup pro nový režim…');
     try{
      if(description){try{await latestOutput(screen.id,mode);}catch(error){if(error.status===404){say('screen-place-status','Nejprve publikujte výstup '+(mode==='kiosk'?'Kiosku':'Přehrávače')+' pro tento profil.');return;}throw error;}}
      await request('/api/account/screens/'+encodeURIComponent(screen.id),{method:'PUT',body:JSON.stringify({name:screen.name,profileId:screen.profileId,role,state:'declared',expectedRevision:screen.revision})},true);
      await load();say('screen-place-status','Režim obrazovky byl změněn. Nejnovější publikovaný výstup se přiřadí při dalším spojení panelu.');
     }catch(error){say('screen-place-status',error.message||failure(error,'screens'));}
     finally{changeMode.disabled=false;}
    };
    actions.append(rename,changeMode,retire);row.append(label,actions);
    return row;
   }));
  }
  $('device-screen').replaceChildren(...places.map(s=>{const option=text('option',s.name+' · '+(s.role==='kiosk'?'Kiosek':'Přehrávač'));option.value=s.id;option.dataset.profileId=s.profileId;option.dataset.role=s.role;return option;}));
  if(devicesOk){
   const names=new Map(places.map(s=>[s.id,s.name])),screensById=new Map(places.map(s=>[s.id,s]));
   const assigned=active.filter(d=>names.has(d.screenId));
   $('device-list').replaceChildren(...(assigned.length?assigned.map(d=>{
    const row=document.createElement('p'),details=document.createElement('span'),actions=document.createElement('span');
    actions.className='screen-place-actions';
    const seen=typeof d.lastSeen==='number'?new Intl.DateTimeFormat('cs-CZ',{dateStyle:'short',timeStyle:'short',timeZone:'Europe/Prague'}).format(new Date(d.lastSeen*1000)):'Dosud se nepřipojilo';
    const hasUpdate=release&&typeof d.appVersionCode==='number'&&d.appVersionCode<release.versionCode;
    const diagnostic=d.diagnostics||{};
    details.append(text('strong',names.get(d.screenId)),text('small',(d.online?'Online':'Offline')+' · '+(d.appVersionName?'APK '+d.appVersionName+' · ':'')+'Naposledy '+seen),
      text('small',(screensById.get(d.screenId)?.role==='kiosk'?'Kiosek':'Přehrávač')+' · výstup '+(d.modeOutputs?.[screensById.get(d.screenId)?.role==='kiosk'?'kiosk':'player']?'přiřazen':'nepřiřazen')),
      text('small','PIN správy: '+(d.managementPinSet?'nastaven':'nenastaven')+(diagnostic.androidVersion?' · Android '+diagnostic.androidVersion:'')+
        (diagnostic.lastFailureKind?' · Poslední výpadek: '+diagnostic.lastFailureKind+(diagnostic.lastFailureAt?' ('+diagnostic.lastFailureAt+')':''):'')));
    row.append(details);
    const pin=text('button',d.managementPinSet?'Změnit PIN správy':'Nastavit PIN správy');pin.type='button';pin.className='edu-admin__button edu-admin__button--secondary';
    pin.onclick=()=>configurePin(d,names.get(d.screenId));actions.append(pin);
    const modes=text('button','Obnovit výstup');modes.type='button';modes.className='edu-admin__button edu-admin__button--secondary';
    modes.onclick=()=>configureDevice(d,screensById.get(d.screenId)).catch(error=>say('device-status',error.message||failure(error,'devices')));actions.append(modes);
    if(hasUpdate){
     const decision=approved.get(d.id),state=text('small',decision?'Aktualizace '+release.versionName+' schválena; panel ji nainstaluje při připojení.':'K dispozici aktualizace '+release.versionName+' · čeká na schválení');
     details.append(state);
     const update=text('button',decision?'Odložit aktualizaci':'Schválit aktualizaci');update.type='button';update.className='edu-admin__button edu-admin__button--secondary';
     update.onclick=async()=>{update.disabled=true;try{await request('/api/account/devices/'+encodeURIComponent(d.id)+'/update-decision',{method:'POST',body:JSON.stringify({approved:!decision})},true);await load();}catch(e){say('device-status',e.message||failure(e,'devices'));update.disabled=false;}};
     actions.append(update);
    }
    const button=text('button','Odvolat instalaci');button.type='button';button.onclick=async()=>{button.disabled=true;try{await request('/api/account/devices/'+encodeURIComponent(d.id)+'/revoke',{method:'POST',body:'{}'},true);await load();}catch(e){say('device-status',failure(e,'devices'));button.disabled=false;}};actions.append(button);row.append(actions);
    return row;
   }):[text('p','Zatím není připojena žádná aktivní obrazovka.')]));
  }
  if(screensOk&&devicesOk&&!places.length)messages.push('Nejprve přidejte místo pro vybraný profil.');
  ready=screensOk&&devicesOk&&places.length>0;buttons();say('device-status',[...new Set(messages)].join(' '));
 }
 form.addEventListener('submit',async event=>{
  event.preventDefault();if(!ready||busy)return;
  if(!/^[a-f0-9]{32}$/.test($('device-output').value.trim())){say('device-status','Nejprve musí být pro toto místo dostupný publikovaný výstup.');return;}
  const version=generation;busy=true;buttons();say('device-status','Zpracovávám…');
  try{
   await request('/api/account/device-pairings/approve',{method:'POST',body:JSON.stringify({code:$('device-code').value.trim().toUpperCase(),fingerprint:$('device-fingerprint').value.trim(),screenId:$('device-screen').value,outputId:$('device-output').value.trim()})},true);
   if(version!==generation||!own())return;
   const screenId=$('device-screen').value,screenName=$('device-screen').selectedOptions[0]?.textContent||'obrazovce';
   $('device-code').value='';$('device-fingerprint').value='';await load();
   if(ready){$('device-screen').value=screenId;$('device-screen').dispatchEvent(new Event('change'));say('device-status','Výstup je přiřazen k místu „'+screenName+'“. Panel si jej při spojení obvykle načte do 30 sekund.');}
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
  }catch(error){
   if(error.status===502||error.status===503){await load();say('screen-place-status','Spojení se během ukládání přerušilo. Zkontrolujte seznam míst a případně zkuste přidání znovu.');}
   else say('screen-place-status',error.message||'Místo se nepodařilo přidat.');
  }
  finally{placeBusy=false;submit.disabled=false;}
 });
 $('screen-refresh')?.addEventListener('click',load);
 buttons();root.addEventListener('eduvize-admin-auth-change',load);root.addEventListener('eduvize-profile-selected',load);auth.ready.then(load);
})(window);
