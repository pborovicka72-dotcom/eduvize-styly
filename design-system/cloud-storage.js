/* Explicit authenticated migration runs on the server; the page only polls progress. */
(function(root){function start(){
 if(document.getElementById('cloud-storage'))return;
 const auth=root.EduvizeAdminAuth;if(!auth||!document.getElementById('edu-account-panel'))return;
 const card=document.createElement('section');card.className='edu-admin__card edu-admin__flow';card.hidden=true;card.dataset.accountPrivate='';card.id='cloud-storage';
 const title=document.createElement('h2');title.textContent='Cloudové úložiště Eduvize';
 const info=document.createElement('p');info.className='edu-storage-intro';info.textContent='Nastavení, dokumenty a fotografie jsou uložené v Eduvizi. OneDrive slouží jen k importu a zálohám.';
 const status=document.createElement('p');status.setAttribute('role','status');status.setAttribute('aria-live','polite');
 const quotaLine=document.createElement('p');quotaLine.className='edu-storage-quota';quotaLine.setAttribute('role','status');quotaLine.setAttribute('aria-live','polite');
 const meter=document.createElement('div');meter.className='edu-storage-meter';meter.hidden=true;meter.setAttribute('role','progressbar');meter.setAttribute('aria-label','Zaplnění úložiště školy');meter.setAttribute('aria-valuemin','0');meter.setAttribute('aria-valuemax','100');
 const meterFill=document.createElement('span');meterFill.className='edu-storage-meter__fill';meter.append(meterFill);
 const row=document.createElement('div');row.className='edu-admin__actions';
 const move=document.createElement('button');move.type='button';move.className='edu-admin__button';
 const refresh=document.createElement('button');refresh.type='button';refresh.className='edu-admin__button edu-admin__button--secondary';refresh.textContent='Ověřit stav';row.append(move,refresh);card.append(title,info,status,quotaLine,meter,row);document.getElementById('edu-account-panel').after(card);
 let busy=false,checking=false,running=false,timer,completionAnnounced=false;
 async function request(path='',options={}){const response=await auth.fetch(auth.DOCS+'/api/admin/cloud-storage'+path,options,'documents');const data=await response.json();if(!response.ok)throw Error(data.detail||'Úložiště nyní není dostupné.');return data;}
 function size(bytes){const value=Number(bytes);return value>=1073741824?(value/1073741824).toLocaleString('cs-CZ',{maximumFractionDigits:1})+' GB':(value/1048576).toLocaleString('cs-CZ',{maximumFractionDigits:1})+' MB';}
 function show(data,quota){
  clearTimeout(timer);running=!!data.running||(data.state==='copying'&&Date.now()-Date.parse(data.updatedAt)<120000);
  move.hidden=data.state==='archived'||(data.state==='verified'&&!data.archiveRequired);move.disabled=busy||running;
  move.textContent=data.state==='verified'?'Dokončit přesun původních souborů do archivu':data.state==='failed'||data.state==='copying'?'Pokračovat v převodu':'Převést data a archivovat původní soubory';
  const amount=(Number(data.bytes||0)/1048576).toLocaleString('cs-CZ',{maximumFractionDigits:1})+' MB';
  status.textContent=data.state==='archived'?'Data jsou v Eduvizi. Ověřeno '+data.files+' souborů ('+amount+'). Původní data: '+data.archiveFolder+'. Archiv již není potřeba pro běžný provoz; nemaže se automaticky.':data.state==='verified'?(data.archiveRequired?'Zbývá dokončit archivaci původní složky.':data.error||''):data.state==='copying'?(data.phase==='verifying'?'Kontroluji kopie':'Kopíruji do Eduvize')+': '+(data.files||0)+' souborů · '+amount+'. Převod běží na serveru; tuto stránku lze znovu otevřít.':data.state==='failed'?'Převod se zastavil. '+(data.error||'Zdrojové soubory zůstávají zachované.'):running?'Převod je spuštěný na serveru. Čekám na první výsledek…':'Data čekají na převod. Nejdříve zkopírujeme a ověříme obsah; až potom se původní složka přesune do archivu. Během převodu neupravujte data v jiných oknech.';
    status.hidden=!status.textContent;
  const validQuota=quota&&Number.isFinite(quota.usedBytes)&&Number.isFinite(quota.availableBytes)&&Number.isFinite(quota.limitBytes)&&quota.limitBytes>0;
  quotaLine.textContent=validQuota?'Využito '+size(quota.usedBytes)+' z '+size(quota.limitBytes)+' · zbývá '+size(quota.availableBytes)+' (včetně koše). Ověřeno '+new Date().toLocaleTimeString('cs-CZ',{hour:'2-digit',minute:'2-digit',second:'2-digit'})+'.':'Údaj o kapacitě nyní není dostupný.';
  meter.hidden=!validQuota;
  if(validQuota){const percent=Math.max(0,Math.min(100,quota.usedBytes/quota.limitBytes*100));meterFill.style.width=percent+'%';meter.setAttribute('aria-valuenow',String(Math.round(percent*10)/10));meter.setAttribute('aria-valuetext','Využito '+size(quota.usedBytes)+' z '+size(quota.limitBytes));}
  if(running)timer=setTimeout(check,2500);
  if((data.state==='archived'||(data.state==='verified'&&!data.archiveRequired))&&!completionAnnounced){completionAnnounced=true;root.dispatchEvent(new Event('eduvize-cloud-migrated'));root.dispatchEvent(new CustomEvent('eduvize-admin-auth-change'));}
 }
 async function check(){if(busy||checking)return;card.hidden=!auth.status().connected;if(card.hidden){clearTimeout(timer);return;}checking=true;refresh.disabled=true;quotaLine.textContent='Ověřuji stav úložiště…';try{const data=await request();show(data.migration,data.quota);}catch(e){status.hidden=false;status.textContent=e.message;quotaLine.textContent='Kapacitu se nepodařilo ověřit.';meter.hidden=true;}finally{checking=false;refresh.disabled=false;}}
 refresh.onclick=check;
 move.onclick=async()=>{if(busy||running)return;busy=true;completionAnnounced=false;move.disabled=refresh.disabled=true;status.hidden=false;status.textContent='Spouštím převod a kontrolu kopií…';try{const data=await request('/migrate',{method:'POST'});show(data.migration,data.quota);}catch(e){status.textContent=e.message+' Původní soubory nebyly smazány. Ověřte stav před opakováním.';}finally{busy=false;move.disabled=running;refresh.disabled=false;}};
 root.addEventListener('eduvize-admin-auth-change',check);auth.ready.then(check);
}if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();})(window);
