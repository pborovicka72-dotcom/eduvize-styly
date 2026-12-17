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
 function manual(message){label.hidden=true;select.disabled=true;select.required=false;field.hidden=false;input.required=true;hint.textContent=message;}
 function sync(){input.value=select.value;}
 function choice(items,mode){
  select.replaceChildren();const empty=document.createElement('option');empty.value='';empty.textContent='Vyberte výstup '+(mode==='kiosk'?'Kiosku':'Přehrávače');select.append(empty);
  for(const item of items){const option=document.createElement('option');option.value=item.id;
   const published=item.publishedSummary?.publishedAt,when=published?new Date(published):null;
   const date=when&&Number.isFinite(when.getTime())?new Intl.DateTimeFormat('cs-CZ',{dateStyle:'medium',timeStyle:'short',timeZone:'Europe/Prague'}).format(when):'datum neznámé';
   option.textContent=(item.appId==='player'?'Přehrávač':'Kiosek')+' · '+(item.label||'Výstup')+' · Zveřejněno '+date+' · '+item.id.slice(0,8);select.append(option);}
  label.hidden=false;select.disabled=input.disabled;select.required=true;field.hidden=true;input.required=false;
  const existing=items.find(item=>item.id===input.value.trim());select.value=existing?.id||'';
  sync();hint.textContent='Vyberte zveřejněný výstup pro toto místo. Nový výstup se k obrazovce nepřiřazuje automaticky.';
 }
 select.addEventListener('change',sync);
 async function load(){
  const run=++generation,auth=c.auth.status(),profile=screen.selectedOptions[0]?.dataset.profileId,role=screen.selectedOptions[0]?.dataset.role,mode=role==='kiosk'?'kiosk':role==='display'?'player':null;
  const place=screen.value+'|'+profile+'|'+role;
  if(place!==selectedPlace){input.value='';selectedPlace=place;}
  manual('Načítám zveřejněné výstupy pro vybrané místo…');
  if(!auth.connected||!profile||!/^[a-f0-9]{32}$/.test(profile)||!mode){manual('Nejprve vyberte místo obrazovky.');return;}
  try{
   const items=[];
   for(const appId of [mode]){
    let after='';
    for(let page=0;page<5;page++){
     const url='/api/v1/outputs?appId='+appId+'&profileId='+encodeURIComponent(profile)+'&limit=100'+(after?'&after='+encodeURIComponent(after):'');
     const result=await c.request(url,{},true);
     if(run!==generation||screen.selectedOptions[0]?.dataset.profileId!==profile)return;
     if(!Array.isArray(result.items))throw Error('Seznam výstupů není dostupný.');
     items.push(...result.items.filter(item=>item.appId===appId&&item.profileId===profile&&item.state==='published'&&/^[a-f0-9]{32}$/.test(item.id)&&!item.archived));
     if(!result.nextCursor)break;after=result.nextCursor;
    }
   }
   items.sort((a,b)=>(b.publishedSummary?.publishedAt||'').localeCompare(a.publishedSummary?.publishedAt||''));
   if(items.length)choice(items,mode);else manual('Pro toto místo zatím není zveřejněný výstup '+(mode==='kiosk'?'Kiosku':'Přehrávače')+'. Publikujte jej v příslušné aplikaci.');
  }catch{if(run===generation)manual('Seznam zveřejněných výstupů se nepodařilo načíst. Zadejte ID výstupu ručně.');}
 }
 c.auth.ready.then(load);root.addEventListener('eduvize-admin-auth-change',load);
 screen.addEventListener('change',load);
 if(root.MutationObserver)new root.MutationObserver(load).observe(screen,{childList:true});
})(window);
