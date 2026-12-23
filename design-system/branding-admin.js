(function(){
 'use strict';
 const api=new URL('/api/design-system/branding',location.origin).href;
 const fallback=new URL('assets/eduvize-logo-compact-animated.svg?v=20261223-rounded-bold-1',document.currentScript.src).href;
 const main=document.querySelector('main.edu-admin-page');if(!main)return;
 const slot=new URLSearchParams(location.search).get('from')==='operator-style'?main.querySelector('[data-edu-branding-slot]'):null;
 const host=slot||document.createElement('section');if(!slot){host.className='edu-admin__card edu-admin__flow';host.id='edu-branding-settings';}
 host.innerHTML=`<h2>Logo Eduvize</h2><p class="edu-admin__hint">Společné logo ve všech aplikacích a kioscích. Změna platí nezávisle na barevném stylu. Vlastní logo školy zůstává zachované.</p>
 <form class="edu-branding-form edu-admin__flow" novalidate><label class="edu-admin__field">Adresa nového loga (HTTPS)<input type="url" name="logoUrl" placeholder="Prázdné = výchozí animované logo Eduvize" aria-describedby="edu-branding-hint"></label>
 <p class="edu-admin__hint" id="edu-branding-hint">Odkaz na veřejně dostupný obrázek je druhotná možnost. Vybraný soubor má přednost.</p>
 <div style="display:grid;gap:12px"><label class="edu-admin__field">Nahrát logo Eduvize · doporučeno<input type="file" name="logoFile" accept="image/png,image/gif,image/webp,image/svg+xml" aria-describedby="edu-branding-upload-hint"></label>
 <p class="edu-admin__hint" id="edu-branding-upload-hint" style="margin:0">PNG, GIF, WebP nebo SVG včetně bezpečné animace CSS, nejvýše 2 MB. SVG nesmí obsahovat skripty ani externí zdroje. Soubor se uloží do Eduvize po potvrzení.</p></div>
 <div style="background:white;border:1px solid var(--ev-border);border-radius:var(--ev-card-radius);padding:24px;max-width:560px"><img data-edu-brand-preview alt="Náhled loga Eduvize" width="440" height="115" style="display:block;width:100%;height:auto;max-height:150px;object-fit:contain"></div>
 <div class="edu-admin__actions"><button class="edu-admin__button" type="submit">Použít logo ve všech aplikacích</button><button class="edu-admin__button edu-admin__button--secondary" type="button" data-default>Výchozí animované logo</button></div><p role="status" aria-live="polite" style="margin:0;min-height:1.5em"></p></form>`;
 if(!slot)main.querySelector('.edu-page-header').after(host);
 const form=host.querySelector('form'),file=form.elements.logoFile,input=form.elements.logoUrl,preview=host.querySelector('img'),status=host.querySelector('[role=status]'),save=form.querySelector('[type=submit]'),reset=form.querySelector('[data-default]');
 form.style.display=host.style.display='grid';form.style.gap=host.style.gap='20px';
 let saved='',objectUrl='',busy=false,dirty=false,pendingDefault=false,approvedUntil=0;
 const hasChanges=()=>!!file.files[0]||pendingDefault&&!!saved||!!input.value.trim()&&input.value.trim()!==saved;
 function valid(value){try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password&&value.length<=2048&&(!['skola.eduvize.cz','test.skola.eduvize.cz'].includes(u.hostname)||u.origin===location.origin)&&!/(^|\.)onrender\.com$/i.test(u.hostname);}catch{return false;}}
 function release(){if(objectUrl){URL.revokeObjectURL(objectUrl);objectUrl='';}}
 function lock(){const allowed=!!window.EduvizeAdminAuth?.getToken('styles');input.disabled=file.disabled=save.disabled=reset.disabled=busy||!allowed;if(!allowed)status.textContent='Změnu loga může uložit pouze správce Eduvize.';}
 function update(){
  release();const selected=file.files[0];file.setCustomValidity('');input.setCustomValidity('');
  if(selected){
   if(!['image/png','image/gif','image/webp','image/svg+xml'].includes(selected.type)||!selected.size||selected.size>2*1024*1024){file.setCustomValidity('Vyberte PNG, GIF, WebP nebo SVG do 2 MB.');preview.removeAttribute('src');status.textContent=file.validationMessage;return;}
   objectUrl=URL.createObjectURL(selected);preview.src=objectUrl;
  }else{const value=input.value.trim();if(value&&!valid(value)){input.setCustomValidity('Zadejte HTTPS adresu bez přihlašovacích údajů a bez závislosti na Renderu.');preview.removeAttribute('src');return;}preview.src=value||(pendingDefault?fallback:saved)||fallback;}
 }
 file.addEventListener('change',()=>{dirty=hasChanges();update();});input.addEventListener('input',()=>{pendingDefault=false;dirty=hasChanges();update();});
 reset.onclick=()=>{pendingDefault=true;file.value=input.value='';dirty=hasChanges();update();status.textContent='Připraveno standardní logo. Změnu potvrďte tlačítkem Použít logo ve všech aplikacích.';};
 preview.onerror=()=>{status.textContent='Obrázek se nepodařilo načíst. Vyberte jiný soubor nebo zkontrolujte odkaz.';};
 form.onsubmit=async event=>{
  event.preventDefault();const selected=file.files[0];if(busy||!(selected?file.reportValidity():form.reportValidity()))return;busy=true;lock();status.textContent='Ukládám společné logo…';
  try{
   if(!preview.complete||!preview.naturalWidth)throw Error('Nejprve počkejte na načtení náhledu platného obrázku.');
   const options=selected?{method:'POST',headers:{'Content-Type':selected.type},body:selected}:{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({logoUrl:pendingDefault?'':input.value.trim()||saved})};
   const response=await window.EduvizeAdminAuth.fetch(api+(selected?'/logo':''),options,'styles');const data=await response.json();
   if(!response.ok)throw Error(typeof data.detail==='string'?data.detail:'Logo se nepodařilo uložit.');
   saved=data.logoUrl||'';file.value=input.value='';pendingDefault=false;dirty=false;update();window.EduvizeBranding?.apply(data);status.textContent='Logo uloženo. Otevřené aplikace převezmou změnu nejpozději do jedné minuty.';
  }catch(error){status.textContent=error.message;}finally{busy=false;lock();}
 };
 async function init(){update();lock();try{const response=await fetch(api,{cache:'no-store'});if(!response.ok)throw Error();const data=await response.json();if(!dirty){saved=data.logoUrl||'';update();}}catch{status.textContent='Centrální nastavení loga zatím není dostupné.';}await window.EduvizeAdminAuth?.ready;lock();}
 async function beforeSwitch({navigation=false}={}){
  if(!hasChanges())return true;
  if(busy)return false;
  const choice=await window.EduvizeAdminNavigation.departureChoice();
  if(choice==='cancel')return false;
  if(choice==='save'){form.requestSubmit();while(busy)await new Promise(resolve=>setTimeout(resolve,30));return !hasChanges();}
  if(choice!=='discard')return false;
  if(!navigation){file.value=input.value='';pendingDefault=false;dirty=false;update();}
  return true;
 }
 window.EduvizeBrandingAdmin=Object.freeze({dirty:hasChanges,beforeSwitch,approveDeparture:()=>{approvedUntil=Date.now()+2000;}});
 window.addEventListener('beforeunload',event=>{if(hasChanges()&&Date.now()>approvedUntil){event.preventDefault();event.returnValue='';}});
 window.addEventListener('pagehide',release);window.addEventListener('eduvize-admin-auth-change',lock);init();
})();
