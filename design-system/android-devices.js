/* School-authorized test installation management. No credentials in URLs. */
(function(root){
 'use strict';
 const c=root.EduvizeLicensing,host=document.getElementById('android-devices');
 if(!c||!host||location.origin!=='https://test.skola.eduvize.cz')return;
 const {auth,$,request,text,say}=c,form=$('device-pair-form'),placeHost=$('screen-places'),placeForm=$('screen-place-form');let generation=0,ready=false,busy=false,placeBusy=false,selectedScreenId='',lastLoadKey='',loadPending=false,renderDevices=()=>{},pairedScreenIds=new Set();
 const screenSelect=$('device-screen');screenSelect.closest('label').style.display='none';
 const own=()=>auth.status().connected&&!!auth.status().schoolId;
 function buttons(){
  const paired=pairedScreenIds.has(selectedScreenId);
  for(const control of form.querySelectorAll('input,select,button'))control.disabled=!ready||busy;
  $('device-scan-screen').title=paired?'Nové párování nahradí dosavadní instalaci panelu.':'';
  const hint=$('device-pair-hint');if(hint)hint.textContent=paired?
   'K tomuto místu je přiřazen panel. Spárováním nového se předchozí instalace automaticky odvolá.':
   'Na panelu otevřete Eduvize. Vyberte místo a výstup, potom načtěte jeho párovací QR kód.';
 }
 function failure(error,kind){
  if(error.status===401)return 'Přihlášení vypršelo. Přihlaste se znovu.';
  if(error.status===403)return kind==='screens'?'Nemáte oprávnění zobrazit evidenci obrazovek.':'Nemáte oprávnění spravovat Android obrazovky.';
  if(error.status===404&&kind==='devices')return 'Párování Android obrazovek zatím není v testovacím prostředí dostupné.';
  return kind==='screens'?'Evidenci obrazovek se nyní nepodařilo načíst. Zkuste to později.':'Služba Android obrazovek nyní není dostupná. Zkuste to později.';
 }
 async function publishedOutputs(profileId){
  const items=[];
  for(const mode of ['kiosk','player']){
   let after='';
   for(let page=0;page<20;page++){
    const data=await request('/api/v1/outputs?appId='+mode+'&profileId='+encodeURIComponent(profileId)+'&limit=100'+(after?'&after='+encodeURIComponent(after):''),{},true);
    items.push(...(data.items||[]).filter(item=>item.appId===mode&&item.profileId===profileId&&item.state==='published'&&!item.archived));
    if(!data.nextCursor)break;after=data.nextCursor;
   }
  }
  return items;
 }
 async function configureDevice(device,screen){
  const outputs=await publishedOutputs(screen.profileId);
  const dialog=document.createElement('dialog'),heading=text('h3','Režimy · '+screen.name),form=document.createElement('form');
  form.method='dialog';form.className='screen-device-mode-form';
  const selectors={};
  for(const mode of ['kiosk','player']){
   const label=text('label',mode==='kiosk'?'Kiosek':'Přehrávač'),select=document.createElement('select');
   const empty=text('option','Nepřiřazeno');empty.value='';select.append(empty);
   for(const output of outputs.filter(item=>item.appId===mode)){
    const option=text('option',(output.label||'Výstup')+' · '+output.id.slice(0,8));option.value=output.id;select.append(option);
   }
   select.value=device.modeOutputs?.[mode]||'';selectors[mode]=select;label.append(select);form.append(label);
  }
  const defaultLabel=text('label','Výchozí režim'),defaultSelect=document.createElement('select');
  for(const mode of ['kiosk','player']){const option=text('option',mode==='kiosk'?'Kiosek':'Přehrávač');option.value=mode;defaultSelect.append(option);}
  defaultSelect.value=device.defaultMode==='player'?'player':'kiosk';defaultLabel.append(defaultSelect);form.append(defaultLabel);
  const actions=document.createElement('div'),save=text('button','Uložit režimy'),cancel=text('button','Zrušit');
  save.type='button';cancel.type='button';cancel.onclick=()=>dialog.close();
  save.onclick=async()=>{
   const payload={kioskOutputId:selectors.kiosk.value||null,playerOutputId:selectors.player.value||null,defaultMode:defaultSelect.value};
   if(!payload.kioskOutputId&&!payload.playerOutputId){say('device-status','Přiřaďte alespoň jeden publikovaný výstup.');return;}
   if(!payload[defaultSelect.value+'OutputId']){say('device-status','Výchozí režim musí mít přiřazený výstup.');return;}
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
 async function load(force=true){
  const loadKey=auth.status().schoolId+'|'+auth.status().profileId;
  if(!force&&loadPending&&loadKey===lastLoadKey)return;
  if(loadKey!==lastLoadKey){$('device-list').replaceChildren();$('screen-place-list').replaceChildren();selectedScreenId='';}
  lastLoadKey=loadKey;loadPending=true;
  const version=++generation;ready=false;buttons();host.hidden=!own();if(placeHost)placeHost.hidden=!own();
  if(!own()){loadPending=false;pairedScreenIds=new Set();$('device-list').replaceChildren();$('screen-place-list').replaceChildren();screenSelect.replaceChildren();const badge=$('screen-updates-badge');if(badge)badge.hidden=true;say('device-status','');return;}
  say('device-status','Načítám místa a panely…');
  const [screens,devices]=await Promise.allSettled([request('/api/account/screens',{},true),request('/api/account/devices',{},true)]);
  if(version!==generation||!own())return;
  loadPending=false;
  const messages=[];
  const screensOk=screens.status==='fulfilled'&&Array.isArray(screens.value.items);
  const devicesOk=devices.status==='fulfilled'&&Array.isArray(devices.value.items);
  let release=null,approved=new Map();
  if(!screensOk)messages.push(failure(screens.reason||{},'screens'));
  if(!devicesOk)messages.push(failure(devices.reason||{},'devices'));
  const profileId=auth.status().profileId;
  const places=screensOk?screens.value.items.filter(s=>s.state==='declared'&&s.profileId===profileId):[];
  const active=devicesOk?devices.value.items.filter(d=>d.state==='active'):[];
  pairedScreenIds=new Set(active.map(device=>device.screenId));
  const badge=$('screen-updates-badge');if(badge)badge.hidden=true;
  if($('screen-place-count'))$('screen-place-count').textContent=String(places.length);
  if($('screen-online-count'))$('screen-online-count').textContent=String(active.filter(d=>d.online&&places.some(s=>s.id===d.screenId)).length);
  if(!places.some(s=>s.id===selectedScreenId))selectedScreenId=places[0]?.id||'';
  if(screensOk&&placeHost){
   const paired=new Map(active.map(d=>[d.screenId,d]));
   $('screen-place-list').replaceChildren(...places.map(screen=>{
    const row=document.createElement('div');row.className='screen-place-row';
    row.dataset.screenId=screen.id;
    const description=paired.get(screen.id),label=document.createElement('button'),actions=document.createElement('span');
    label.type='button';label.className='screen-place-select';label.setAttribute('aria-pressed',String(screen.id===selectedScreenId));
    const state=description?.online?'online':description?'offline':'unpaired';
    const status=text('span',state==='online'?'Online':state==='offline'?'Offline':'Čeká na spárování');status.className='screen-connection';status.dataset.state=state;
    label.append(text('strong',screen.name),text('small',screen.role==='kiosk'?'Kiosek':'Obrazovka'),status);
    label.onclick=()=>selectScreen(screen.id);
    actions.className='screen-place-actions';
    const rename=text('button','Přejmenovat');rename.type='button';rename.className='edu-admin__button edu-admin__button--secondary';
    rename.onclick=async()=>{const name=prompt('Nový název místa',screen.name)?.trim();if(!name||name===screen.name)return;rename.disabled=true;try{await request('/api/account/screens/'+encodeURIComponent(screen.id),{method:'PUT',body:JSON.stringify({name,profileId:screen.profileId,role:screen.role,state:'declared',expectedRevision:screen.revision})},true);await load();}catch(e){say('screen-place-status',e.message);}finally{rename.disabled=false;}};
    const retire=text('button','Vyřadit');retire.type='button';retire.className='edu-admin__button edu-admin__button--secondary';
    retire.onclick=async()=>{if(!confirm('Vyřadit místo „'+screen.name+'“? Připojený panel přestane přehrávat výstup.'))return;retire.disabled=true;try{await request('/api/account/screens/'+encodeURIComponent(screen.id),{method:'PUT',body:JSON.stringify({name:screen.name,profileId:screen.profileId,role:screen.role,state:'retired',expectedRevision:screen.revision})},true);await load();}catch(e){say('screen-place-status',e.message);}finally{retire.disabled=false;}};
    actions.append(rename,retire);row.append(label,actions);
    return row;
   }));
  }
  screenSelect.replaceChildren(...places.map(s=>{const option=text('option',s.name);option.value=s.id;option.dataset.profileId=s.profileId;option.dataset.role=s.role;return option;}));
  renderDevices=()=>{if(!devicesOk){$('device-list').replaceChildren(text('p','Stav připojených panelů není nyní dostupný.'));return;}
   const names=new Map(places.map(s=>[s.id,s.name])),screensById=new Map(places.map(s=>[s.id,s]));
   const assigned=active.filter(d=>d.screenId===selectedScreenId&&names.has(d.screenId));
   $('device-list').replaceChildren(...(assigned.length?assigned.map(d=>{
    const row=document.createElement('p'),details=document.createElement('span'),actions=document.createElement('span');
    actions.className='screen-place-actions';
    const seen=typeof d.lastSeen==='number'?new Intl.DateTimeFormat('cs-CZ',{dateStyle:'short',timeStyle:'short',timeZone:'Europe/Prague'}).format(new Date(d.lastSeen*1000)):'Dosud se nepřipojilo';
    const hasUpdate=release&&typeof d.appVersionCode==='number'&&d.appVersionCode<release.versionCode;
    const diagnostic=d.diagnostics||{};
    const stateTag=text('span',d.online?'Online':'Offline');stateTag.className='screen-connection';stateTag.dataset.state=d.online?'online':'offline';
    const statusHead=document.createElement('span');statusHead.className='device-status-head';statusHead.append(text('strong',names.get(d.screenId)),stateTag);
    details.append(statusHead,text('small',(d.appVersionName?'APK '+d.appVersionName+' · ':'')+'Naposledy '+seen),
      text('small','Režim: '+(d.currentMode==='player'?'Přehrávač':d.currentMode==='kiosk'?'Kiosek':'nezjištěn')+' · Kiosek '+(d.modeOutputs?.kiosk?'přiřazen':'nepřiřazen')+' · Přehrávač '+(d.modeOutputs?.player?'přiřazen':'nepřiřazen')),
      text('small','PIN správy: '+(d.managementPinSet?'nastaven':'nenastaven')+(diagnostic.androidVersion?' · Android '+diagnostic.androidVersion:'')+
        (diagnostic.lastFailureKind?' · Poslední výpadek: '+diagnostic.lastFailureKind+(diagnostic.lastFailureAt?' ('+diagnostic.lastFailureAt+')':''):'')));
    row.append(details);
    const pin=text('button',d.managementPinSet?'Změnit PIN správy':'Nastavit PIN správy');pin.type='button';pin.className='edu-admin__button edu-admin__button--secondary';
    pin.onclick=()=>configurePin(d,names.get(d.screenId));actions.append(pin);
    const modes=text('button','Nastavit režimy');modes.type='button';modes.className='edu-admin__button edu-admin__button--secondary';
    modes.onclick=()=>configureDevice(d,screensById.get(d.screenId)).catch(error=>say('device-status',error.message||failure(error,'devices')));actions.append(modes);
    const playerOutputId=d.modeOutputs?.player;
    if(/^[a-f0-9]{32}$/.test(playerOutputId||'')){
     const print=text('button','Tisk štítku');print.type='button';print.className='edu-admin__button edu-admin__button--secondary';
     print.title='Vytisknout štítek ovladače Přehrávače';
     print.onclick=()=>{
      const dialog=$('device-label-dialog');
      if(dialog.parentElement!==document.body)document.body.append(dialog);
      $('device-label-frame').src='/eduvize-kiosek/player-label.html?screen='+encodeURIComponent(playerOutputId)+'&v=20261221-a4-r1';
      dialog.showModal();
     };
     actions.append(print);
    }
    if(hasUpdate){
     const decision=approved.get(d.id),state=text('small',decision?'Aktualizace '+release.versionName+' schválena; panel ji nainstaluje při připojení.':'K dispozici aktualizace '+release.versionName+' · čeká na schválení');
     details.append(state);
     const update=text('button',decision?'Odložit aktualizaci':'Schválit aktualizaci');update.type='button';update.className='edu-admin__button edu-admin__button--secondary';
     update.onclick=async()=>{update.disabled=true;try{await request('/api/account/devices/'+encodeURIComponent(d.id)+'/update-decision',{method:'POST',body:JSON.stringify({approved:!decision})},true);await load();}catch(e){say('device-status',e.message||failure(e,'devices'));update.disabled=false;}};
     actions.append(update);
    }
    const button=text('button','Odvolat instalaci');button.type='button';button.onclick=async()=>{button.disabled=true;try{await request('/api/account/devices/'+encodeURIComponent(d.id)+'/revoke',{method:'POST',body:'{}'},true);await load();}catch(e){say('device-status',failure(e,'devices'));button.disabled=false;}};actions.append(button);row.append(actions);
    return row;
   }):[text('p',selectedScreenId?'K tomuto místu není připojen žádný panel.':'Vyberte místo vlevo.')]));
  };
  selectScreen(selectedScreenId);
  if(screensOk&&devicesOk&&!places.length)messages.push('Nejprve přidejte místo pro vybraný profil.');
  ready=screensOk&&devicesOk&&places.length>0;buttons();say('device-status',[...new Set(messages)].join(' '));
  if(screensOk&&devicesOk)request('/api/account/device-updates',{},true).then(updates=>{
   if(version!==generation||!own())return;
   release=updates.release;approved=new Map((updates.items||[]).map(item=>[item.deviceId,item.approved]));
   const pending=release?active.filter(d=>places.some(s=>s.id===d.screenId)&&typeof d.appVersionCode==='number'&&d.appVersionCode<release.versionCode&&!approved.get(d.id)).length:0;
   if(badge){badge.hidden=!pending;badge.textContent='Aktualizace: '+pending;badge.title=pending+' panelů čeká na schválení aktualizace';}
   renderDevices();
  }).catch(()=>{});
 }
 function selectScreen(id){
  if(!id)return;
  selectedScreenId=id;screenSelect.value=id;
  for(const row of $('screen-place-list').children){const selected=row.dataset.screenId===id;row.classList.toggle('is-selected',selected);row.querySelector('.screen-place-select')?.setAttribute('aria-pressed',String(selected));}
  const name=screenSelect.selectedOptions[0]?.textContent||'místo';
  $('android-devices').querySelector('.screen-section-head h3').textContent='Připojení panelu · '+name;
  screenSelect.dispatchEvent(new Event('change'));
  buttons();
  renderDevices();
 }
 form.addEventListener('submit',async event=>{
  event.preventDefault();if(!ready||busy)return;
  const version=generation;busy=true;buttons();say('device-status','Zpracovávám…');
  try{
   const payload=JSON.stringify({code:$('device-code').value.trim().toUpperCase(),fingerprint:$('device-fingerprint').value.trim(),screenId:$('device-screen').value,outputId:$('device-output').value.trim()});
   for(let attempt=0;attempt<3;attempt++){
    try{await request('/api/account/device-pairings/approve',{method:'POST',body:payload},true);break;}
    catch(error){
     const interrupted=error.name==='AbortError'||error.name==='TimeoutError'||/fetch is aborted/i.test(error.message||'');
     if((![502,503,504].includes(error.status)&&!interrupted)||attempt===2)throw error;
     say('device-status','Spojení se přerušilo. Ověřuji párování znovu…');
     await new Promise(resolve=>setTimeout(resolve,1500*(attempt+1)));
     if(version!==generation||!own())return;
    }
   }
   if(version!==generation||!own())return;
   const screenId=$('device-screen').value,screenName=$('device-screen').selectedOptions[0]?.textContent||'obrazovce';
   $('device-code').value='';$('device-fingerprint').value='';await load();
   if(ready){$('device-screen').value=screenId;$('device-screen').dispatchEvent(new Event('change'));say('device-status','Výstup je přiřazen k místu „'+screenName+'“. Panel si jej při spojení obvykle načte do 30 sekund.');}
  }catch(e){if(version===generation&&own()){
   if(e.status===409||e.status===404){$('device-code').value='';$('device-fingerprint').value='';}
   const interrupted=e.name==='AbortError'||e.name==='TimeoutError'||/fetch is aborted/i.test(e.message||'');
   say('device-status',e.status===409?'Párovací kód vypršel. Na Android obrazovce načtěte nový QR kód.':e.status===404?'Párovací kód, místo nebo publikovaný výstup nebyl nalezen. Zkontrolujte výběr a případně spusťte nové párování.':[502,503,504].includes(e.status)||interrupted?'Spojení se během párování přerušilo. Párovací údaje zůstaly vyplněné; zkuste potvrzení znovu.':e.message||failure(e,'devices'));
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
 $('screen-refresh')?.addEventListener('click',()=>load());
 let presencePending=false;
 function setPresence(node,state){
  if(!node)return;
  const label=state==='online'?'Online':state==='offline'?'Offline':'Čeká na spárování';
  if(node.dataset.state!==state)node.dataset.state=state;
  if(node.textContent!==label)node.textContent=label;
 }
 async function refreshPresence(){
  if(presencePending||loadPending||busy||placeBusy||!own())return;
  presencePending=true;
  const profileId=auth.status().profileId;
  try{
   const result=await request('/api/account/devices',{},true);
   if(!own()||auth.status().profileId!==profileId||!Array.isArray(result.items))return;
   const devices=new Map(result.items.filter(d=>d.state==='active').map(d=>[d.screenId,d]));
   let online=0;
   for(const row of $('screen-place-list').querySelectorAll('.screen-place-row')){
    const device=devices.get(row.dataset.screenId);
    if(device?.online)online++;
    setPresence(row.querySelector('.screen-connection'),device?.online?'online':device?'offline':'unpaired');
   }
   const count=$('screen-online-count');
   if(count&&count.textContent!==String(online))count.textContent=String(online);
   const selected=devices.get(selectedScreenId);
   if(selected)setPresence($('device-list').querySelector('.screen-connection'),selected.online?'online':'offline');
  }catch(_){/* Keep the last confirmed state until the next check. */}
  finally{presencePending=false;}
 }
 root.setInterval(()=>{
  if(document.visibilityState==='visible'&&location.hash==='#school-screens'&&!document.querySelector('dialog[open]'))refreshPresence();
 },15000);
 $('device-label-close')?.addEventListener('click',()=>$('device-label-dialog').close());
 buttons();root.addEventListener('eduvize-admin-auth-change',()=>load(false));root.addEventListener('eduvize-profile-selected',()=>load(false));auth.ready.then(()=>load(false));
})(window);
