/* Operator-only license management; authorization is also enforced by the API. */
(function(root){
 'use strict';
 const client=root.EduvizeLicensing;if(!client||!document.getElementById('license-admin'))return;
 const {auth,$,names,date,operator,text,say,request,work,lookup,validIco}=client;
 let generation=0,loadedToken='',latestLoad=0;
 const visibleCodes=new Map();
 async function copyCode(value,feedback){try{await navigator.clipboard.writeText(value);feedback.textContent='Licenční kód zkopírován.';}catch{feedback.textContent='Označte a zkopírujte kód v poli.';}}
 function showCode(result){const key=result.license?.id||result.licenseId||result.schoolKey||result.schoolId;if(key)visibleCodes.set(key,result.code);$('license-code-value').value=result.code;$('license-code-result').hidden=false;say('license-issue-status','Licenční kód je připravený. Zobrazuje se pouze nyní.');}
 $('license-copy-code').onclick=async()=>copyCode($('license-code-value').value,$('license-issue-status'));
 async function loadRequests(){
  if(!operator())return;const token=auth.getToken('styles');const data=await request('/api/operator/registration-requests',{},'operator');if(token!==auth.getToken('styles'))return;
  const host=$('registration-request-items');host.replaceChildren();$('registration-requests-section').hidden=!data.items.length;say('registration-request-status',data.items.length?'Čekající žádosti: '+data.items.length+'.':'');
  for(const item of data.items){const card=text('article','');card.className='edu-license-card';const title=text('h4',item.school.name),email=text('p',item.email+' · RED IZO '+item.schoolKey),form=text('form',''),termLabel=text('label','Platnost licence od aktivace'),term=document.createElement('select'),button=text('button','Vygenerovat licenci a dokončit registraci'),status=text('p','');for(const [value,label] of [['12','1 rok'],['36','3 roky'],['60','5 let'],['permanent','Trvalá']]){const option=text('option',label);option.value=value;term.append(option)}termLabel.append(term);button.type='submit';button.className='edu-admin__button';status.setAttribute('role','status');form.className='edu-admin__flow';form.append(termLabel,button,status);card.append(title,email,form);host.append(card);form.onsubmit=async event=>{event.preventDefault();button.disabled=true;try{const result=await request('/api/operator/registration-requests/'+encodeURIComponent(item.id)+'/approve',{method:'POST',body:JSON.stringify({months:term.value==='permanent'?null:Number(term.value)})},'operator');if(result.licenseCode)showCode({code:result.licenseCode,schoolKey:item.schoolKey});status.textContent=result.emailSent?'Škola byla vytvořena a potvrzovací e-mail odeslán.':'Škola byla vytvořena; pozvánka čeká na odeslání.';await loadLicenses();await loadRequests();}catch(error){status.textContent=error.message;button.disabled=false}};}
 }
 async function loadLicenses(){
  if(!operator())return;const token=auth.getToken('styles'),version=generation,requestId=++latestLoad;
  say('license-list-status','Načítám licence…');
  let data;try{data=await request('/api/operator/licenses?q='+encodeURIComponent($('license-filter').value),{},'operator');}catch(error){if(version!==generation||requestId!==latestLoad||token!==auth.getToken('styles'))return;throw error;}
  if(version!==generation||requestId!==latestLoad||token!==auth.getToken('styles'))return;
  const host=$('license-items');host.replaceChildren();
  if(!data.items.length)host.append(text('p','Zatím nejsou evidované žádné licence.'));
  for(const item of data.items){
   const card=document.createElement('article');card.className='edu-license-card';
   const overview=document.createElement('div');overview.className='edu-license-overview';
   const identity=document.createElement('div');identity.className='edu-license-identity';identity.append(text('h4',item.school.name));
   const codeRow=document.createElement('div');codeRow.className='edu-license-code-row';const code=visibleCodes.get(item.id)||visibleCodes.get(item.schoolKey)||visibleCodes.get(item.schoolId);
   if(code){const codeValue=document.createElement('input');codeValue.readOnly=true;codeValue.value=code;codeValue.setAttribute('aria-label','Licenční kód');const copy=text('button','Kopírovat kód');copy.type='button';copy.className='edu-admin__button edu-admin__button--secondary';const copyStatus=text('span','');copyStatus.setAttribute('role','status');copy.onclick=()=>copyCode(code,copyStatus);codeRow.append(text('span','Licenční kód'),codeValue,copy,copyStatus);}
   else {
    codeRow.append(text('span','Licenční kód'),text('strong',item.status==='issued'?'Původní kód již nelze zobrazit.':'Použitý při aktivaci · nelze znovu zobrazit.'));
    if(item.status==='issued'){
     const replace=text('button','Vystavit náhradní kód'),copyStatus=text('span','');replace.type='button';replace.className='edu-admin__button edu-admin__button--secondary';copyStatus.setAttribute('role','status');
     replace.onclick=async()=>{if(!root.confirm('Nový licenční kód zneplatní předchozí. Pokračovat?'))return;replace.disabled=true;try{const token=auth.getToken('styles'),result=await request('/api/operator/licenses/'+item.id+'/code',{method:'POST'},'operator');if(operator()&&token===auth.getToken('styles')){showCode(result);await loadLicenses();say('license-issue-status','Náhradní kód je připravený. Původní kód přestal platit.');}}catch(error){copyStatus.textContent=error.message;replace.disabled=false;}};
     codeRow.append(replace,copyStatus);
    }
   }
   identity.append(codeRow);overview.append(identity);
   const state=text('strong',names[item.status]||item.status);state.dataset.status=item.status;state.className='edu-license-state';overview.append(state);
   const validity=text('p',item.status==='issued'?(item.months===null?'Trvalá licence od aktivace':'Platnost '+item.months+' měsíců od aktivace'):'Aktivace '+date(item.activatedAt)+' · '+(item.expiresAt?'Platnost do '+date(item.expiresAt):'Bez konce platnosti'));validity.className='edu-license-validity';overview.append(validity);card.append(overview);
   const details=document.createElement('details');details.className='edu-license-details';details.append(text('summary','Podrobnosti a správa licence'));
   const body=document.createElement('div');body.className='edu-admin__flow';body.append(text('p',(item.school.entity_type==='organization'?'Organizace · IČO '+item.school.ico:'RED IZO '+item.schoolKey+' · IČO '+item.school.ico)+(item.school.address?' · '+item.school.address:'')+(item.school.municipality?' · '+item.school.municipality:'')));details.append(body);card.append(details);
   const feedback=text('p','');feedback.setAttribute('role','status');
   if(item.months!==null){
    const form=document.createElement('form'),label=text('label','Prodloužit o počet měsíců'),input=document.createElement('input'),button=text('button','Prodloužit');input.type='number';input.min='1';input.max='1200';input.required=true;input.value='12';button.type='submit';button.className='edu-admin__button edu-admin__button--secondary';label.append(input);form.className='edu-license-renew';form.append(label,button);
    form.onsubmit=async event=>{event.preventDefault();button.disabled=true;try{await request('/api/operator/licenses/'+item.id+'/extend',{method:'POST',body:JSON.stringify({months:Number(input.value)})},'operator');await loadLicenses();}catch(e){feedback.textContent=e.message;}finally{button.disabled=false;}};body.append(form);
   }
   if(item.status==='issued'){
    const assignment=document.createElement('form');assignment.className='edu-admin__flow';
    const title=text('h4','Přiřadit původnímu účtu školy'),hint=text('p','Pouze pro převod původního vývojového účtu. Zachová jeho profil, odkazy i připojení OneDrivu. Licence se aktivuje ihned.');hint.className='edu-admin__hint';
    const label=text('label','Potvrzený e-mail školy (prázdné pole ověří původní vývojový profil)');label.className='edu-admin__field';const address=document.createElement('input');address.type='email';address.required=false;address.autocomplete='off';label.append(address);
    const verify=text('button','Ověřit stávající účet');verify.type='submit';verify.className='edu-admin__button edu-admin__button--secondary';
    const accountInfo=text('p',''),assign=text('button','Přiřadit licenci tomuto účtu');assign.type='button';assign.className='edu-admin__button';const assignHost=document.createElement('div');assignHost.hidden=true;assignHost.append(assign);let target=null;
    address.oninput=()=>{target=null;assignHost.hidden=true;accountInfo.textContent='';};
    assignment.onsubmit=async event=>{event.preventDefault();target=null;assignHost.hidden=true;verify.disabled=true;const value=address.value.trim();try{const result=await request('/api/operator/existing-account?email='+encodeURIComponent(value),{},'operator');if(value!==address.value.trim()||!operator())return;if(result.license)throw Error('Tento účet již má přiřazenou licenci.');target=result;accountInfo.textContent='Účet: '+(result.email||'původní vývojový účet bez potvrzeného e-mailu')+' · '+result.school.name+' · Profil: '+result.school.profileId+'. Přiřazovaná škola: '+item.school.name+' · IČO '+item.school.ico+'.';assignHost.hidden=false;}catch(e){accountInfo.textContent=e.message;}finally{verify.disabled=false;}};
    assign.onclick=async()=>{if(!target)return;assign.disabled=true;verify.disabled=true;address.disabled=true;try{const result=await request('/api/operator/licenses/'+item.id+'/assign-existing',{method:'POST',body:JSON.stringify({email:target.email,schoolId:target.school.id,profileId:target.school.profileId})},'operator');$('license-code-value').value='';$('license-code-result').hidden=true;say('license-issue-status','Licence byla aktivována a přiřazena škole '+result.license.school.name+'. Stávající profil a připojení zůstaly zachovány.');await loadLicenses();}catch(e){accountInfo.textContent=e.message;assign.disabled=false;verify.disabled=false;address.disabled=false;}};
    assignment.append(title,hint,label,verify,accountInfo,assignHost);body.append(assignment);
   }
   if(item.status==='issued'){
    const removeForm=document.createElement('form'),label=text('label','Smazat nevydanou licenci · potvrďte klíč školy'),input=document.createElement('input'),remove=text('button','Smazat licenci');
    input.required=true;input.autocomplete='off';remove.type='submit';remove.className='edu-admin__button edu-admin__button--secondary';label.append(input);removeForm.className='edu-admin__flow';removeForm.append(label,remove);body.append(removeForm);
    removeForm.onsubmit=async event=>{event.preventDefault();if(input.value.trim()!==item.schoolKey){feedback.textContent='Klíč školy nesouhlasí.';return;}remove.disabled=true;try{await request('/api/operator/licenses/'+item.id,{method:'DELETE',body:JSON.stringify({confirmSchoolKey:item.schoolKey})},'operator');await loadLicenses();}catch(error){feedback.textContent=error.message;}finally{remove.disabled=false;}};
   }
   root.EduvizeEntitlementAdmin?.bind(body,item);body.append(feedback);host.append(card);
  }
  say('license-list-status','Načtené licence: '+data.items.length+'.');
 }
 $('license-reload').onclick=()=>{loadLicenses().catch(e=>say('license-list-status',e.message));loadRequests().catch(e=>say('registration-request-status',e.message));};
 const refreshVisible=()=>{if(operator()&&!$('workflow-licence').hidden)$('license-reload').click();};
 root.addEventListener('hashchange',()=>root.setTimeout(refreshVisible,0));
 root.addEventListener('pageshow',refreshVisible);
 root.addEventListener('focus',refreshVisible);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshVisible();});
 document.addEventListener('click',event=>{if(event.target.closest('a[href="#licence"]'))root.setTimeout(refreshVisible,0);});
 let filterTimer;$('license-filter').oninput=()=>{clearTimeout(filterTimer);filterTimer=setTimeout(()=>$('license-reload').click(),250);};
 async function state(){
  const allowed=operator();$('license-admin').hidden=!allowed;$('license-access').hidden=allowed;
  $('license-code-value').value='';$('license-code-result').hidden=true;
  if(!allowed){++generation;++latestLoad;visibleCodes.clear();$('license-items').replaceChildren();loadedToken='';say('license-list-status','');return;}
  if(location.hash!=='#licence')return;
  const token=auth.getToken('styles');if(token===loadedToken)return;loadedToken=token;const version=++generation;
  try{await Promise.all([loadLicenses(),loadRequests()]);}catch(error){if(version===generation&&token===auth.getToken('styles')){loadedToken='';say('license-list-status',error.message);}}
 }
 root.addEventListener('eduvize-admin-auth-change',state);auth.ready.then(state);
})(window);
