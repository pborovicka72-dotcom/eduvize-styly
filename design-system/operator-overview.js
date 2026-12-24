(function(root){
 'use strict';
 const auth=root.EduvizeAdminAuth,school=document.getElementById('workflow-school-overview'),operator=document.getElementById('workflow-operator-overview');
 if(!school||!operator)return;
 const stats=document.getElementById('operator-overview-stats'),status=document.getElementById('operator-overview-status');
 let generation=0,loadedToken='',resolved=false;
 let paginationLoadedToken='';
 const timing=document.createElement('section');timing.className='workflow-panel';timing.setAttribute('aria-labelledby','operator-pagination-title');
 timing.style.cssText='margin-top:24px;padding:24px';
 timing.innerHTML='<h2 id="operator-pagination-title">Časování výstupů</h2><p>Pro všechny aplikace přidá tento čas pouze k první stránce po načtení výstupu. Další stránky i následující otočení používají běžný interval aplikace. Po zásahu do interaktivního výstupu se střídání v jeho segmentu pozastaví a pokračuje po nastavené době nečinnosti.</p><form id="operator-pagination-form" style="display:flex;align-items:end;gap:12px;flex-wrap:wrap"><label class="edu-admin__field" style="max-width:230px">Prodloužení první stránky (sekundy)<input id="operator-pagination-extra" type="number" min="0" max="120" step="1" required value="5"></label><label class="edu-admin__field" style="max-width:230px">Nečinnost při ovládání interaktivního výstupu (sekundy)<input id="operator-interaction-idle" type="number" min="5" max="3600" step="1" required value="30"></label><button class="workflow-button" type="submit">Uložit</button></form><p id="operator-pagination-status" role="status" aria-live="polite"></p>';
 operator.append(timing);
 const timingForm=timing.querySelector('form'),timingInput=timing.querySelector('#operator-pagination-extra'),idleInput=timing.querySelector('#operator-interaction-idle'),timingStatus=timing.querySelector('[role="status"]');
 async function loadPagination(token){if(token===paginationLoadedToken)return;paginationLoadedToken=token;timingInput.disabled=true;idleInput.disabled=true;timingStatus.textContent='Načítám nastavení stránkování…';try{const response=await fetch('/api/design-system/pagination',{cache:'no-store',signal:AbortSignal.timeout(10000)});if(!response.ok)throw Error('Nastavení se nepodařilo načíst.');const data=await response.json();if(token!==auth.getToken('styles'))return;timingInput.value=String(data.firstPageExtraSeconds);idleInput.value=String(data.interactionIdleSeconds ?? 30);timingStatus.textContent='Nastavení načteno.';}catch(error){paginationLoadedToken='';timingStatus.textContent=error.message;}finally{timingInput.disabled=false;idleInput.disabled=false;}}
 timingForm.addEventListener('submit',async event=>{event.preventDefault();const token=auth.getToken('styles'),value=Number(timingInput.value),idle=Number(idleInput.value);if(!Number.isInteger(idle)||idle<5||idle>3600){timingStatus.textContent='Zadejte dobu nečinnosti od 5 do 3600 sekund.';return;}if(!Number.isInteger(value)||value<0||value>120){timingStatus.textContent='Zadejte celé číslo od 0 do 120 sekund.';return;}const button=timingForm.querySelector('button');button.disabled=true;timingStatus.textContent='Ukládám…';try{const response=await fetch('/api/design-system/pagination',{method:'PUT',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({firstPageExtraSeconds:value,interactionIdleSeconds:idle}),cache:'no-store',redirect:'error'});const data=await response.json();if(!response.ok)throw Error(data.detail||'Nastavení se nepodařilo uložit.');timingInput.value=String(data.firstPageExtraSeconds);idleInput.value=String(data.interactionIdleSeconds);timingStatus.textContent='Časování uloženo.';}catch(error){timingStatus.textContent=error.message;}finally{button.disabled=false;}});

 function card(title,value,description,href){
  const article=document.createElement('article'),heading=document.createElement('h2'),number=document.createElement('strong'),hint=document.createElement('p'),link=document.createElement('a');
  article.className='workflow-panel';heading.textContent=title;number.textContent=String(value);number.style.cssText='display:block;font-size:2.3rem;line-height:1.2;margin:12px 0;color:var(--edu-admin-primary)';hint.textContent=description;link.href=href;link.textContent='Otevřít →';article.append(heading,number,hint,link);return article;
 }
 async function update(){
  const state=auth?.status(),cached=!resolved&&!state?.connected?auth?.cachedStatus():null,display=state?.connected?state:cached;
  const allowed=!!(display&&!display.schoolId&&display.scopes?.includes('styles'));
  school.hidden=allowed;operator.hidden=!allowed;
  const token=allowed?auth.getToken('styles'):'';
  if(allowed&&!token)return;
  if(!allowed){++generation;loadedToken='';paginationLoadedToken='';stats.replaceChildren();return;}
  void loadPagination(token);
  if(location.hash&&location.hash!=='#prehled')return;
  if(token===loadedToken)return;loadedToken=token;const request=++generation;
  status.textContent='Načítám provozní přehled…';
  try{
   const paths=['/api/operator/schools','/api/operator/licenses'];
   const responses=await Promise.all(paths.map(path=>fetch(location.origin+path,{headers:{Authorization:'Bearer '+token},cache:'no-store',redirect:'error',signal:AbortSignal.timeout(30000)})));
   if(responses.some(response=>!response.ok))throw Error('Provozní přehled se nepodařilo načíst.');
   const [schools,licenses]=await Promise.all(responses.map(response=>response.json()));
   if(request!==generation||token!==auth.getToken('styles'))return;
   const schoolItems=schools.items||[],licenseItems=licenses.items||[];
   stats.replaceChildren(
    card('Školy',schoolItems.length,'Účty škol v registru.','#skoly'),
    card('Licence',licenseItems.length,'Vydané a aktivní licence.','#licence'),
    card('Čeká na aktivaci',licenseItems.filter(item=>item.status==='issued').length,'Licence s dosud nepoužitým kódem.','#licence'),
    card('Vyžaduje pozornost',licenseItems.filter(item=>['expiring','grace','expired'].includes(item.status)).length,'Licence před koncem platnosti nebo po něm.','#licence')
   );
   status.textContent='Přehled je aktuální.';
  }catch(error){if(request===generation){loadedToken='';status.textContent=error.message;}}
 }
 root.addEventListener('eduvize-admin-auth-change',update);
 root.addEventListener('hashchange',()=>{if(location.hash==='#prehled')loadedToken='',update();});
 Promise.resolve(auth?.ready).then(()=>{resolved=true;update()},()=>{resolved=true;update()});update();
})(window);
