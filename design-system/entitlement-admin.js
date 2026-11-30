/* Operator license rights. Viewing a plan never changes it; replacement needs review. */
(function(root){
 'use strict';
 const client=root.EduvizeLicensing;
 if(!client)return;
 const {request,text,operator}=client;
 let catalogPromise;
 const catalog=()=>catalogPromise||(catalogPromise=request('/api/operator/entitlement-catalog',{},'operator').catch(error=>{catalogPromise=null;throw error;}));
 const button=(label,primary=false)=>{const node=text('button',label);node.type='button';node.className='edu-admin__button'+(primary?'':' edu-admin__button--secondary');return node;};
 function field(label,input){const node=text('label',label);node.className='edu-admin__field';node.append(input);return node;}
 function input(type,value=''){const node=document.createElement('input');node.type=type;node.value=value;return node;}
 function localTime(stamp){if(stamp==null)return '';const date=new Date(stamp*1000);return new Date(date.getTime()-date.getTimezoneOffset()*60000).toISOString().slice(0,16);}
 const capName=(data,code)=>data.capabilities.find(c=>c.code===code)?.name||code;
 const packageFor=(data,id)=>data.packageVersions.find(v=>v.id===id);
 const grantName=(data,grant)=>grant.packageVersionId?(packageFor(data,grant.packageVersionId)?.name||'Balíček')+' · verze '+(packageFor(data,grant.packageVersionId)?.version||'?'):capName(data,grant.capability);
 const plainGrant=grant=>({...(grant.packageVersionId?{packageVersionId:grant.packageVersionId}:{capability:grant.capability}),quantity:grant.quantity||1,startsAt:grant.startsAt??null,endsAt:grant.endsAt??null});
 const signature=grants=>JSON.stringify(grants.map(plainGrant).sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b))));
 const isLegacy=(data,grant)=>!!grant.packageVersionId&&String(packageFor(data,grant.packageVersionId)?.packageId||'').startsWith('legacy-');
 function seededLegacy(data,grants){
  const quantities=new Map();
  for(const grant of grants){
   const version=packageFor(data,grant.packageVersionId);
   if(!version)continue;
   for(const item of version.items||[])quantities.set(item.capability,(quantities.get(item.capability)||0)+item.quantity);
  }
  return [...quantities].map(([capability,quantity])=>({capability,quantity,startsAt:null,endsAt:null}));
 }
 function groupedChoices(data,grants,{omitLegacy=false}={}){
  const host=text('div','');host.className='edu-entitlement-groups';
  const rows=[];
  const sections=[
   {title:'Balíčky',hint:'Vybírejte konkrétní verzi balíčku. Obsah vydaného balíčku se nemění.',options:data.packageVersions.filter(v=>!omitLegacy||!String(v.packageId).startsWith('legacy-')).map(v=>({key:v.id,label:v.name+' · verze '+v.version,packageVersionId:v.id,description:(v.items||[]).map(i=>capName(data,i.capability)).join(', ')}))},
   {title:'Aplikace',hint:'Jednotlivé aplikace můžete zvolit místo balíčku.',options:data.capabilities.filter(c=>c.code.startsWith('app.')).map(c=>({key:c.code,label:c.name,capability:c.code,capacity:c.kind==='capacity'}))},
   {title:'Integrace',hint:'Integrace školních systémů vyžadují také příslušnou aplikaci.',options:data.capabilities.filter(c=>c.code.startsWith('integration.')).map(c=>({key:c.code,label:c.name,capability:c.code,capacity:c.kind==='capacity'}))},
   {title:'Další oprávnění',hint:'Kapacity a ostatní samostatná oprávnění.',options:data.capabilities.filter(c=>!c.code.startsWith('app.')&&!c.code.startsWith('integration.')).map(c=>({key:c.code,label:c.name,capability:c.code,capacity:c.kind==='capacity'}))}
  ];
  for(const group of sections){
   if(!group.options.length)continue;
   const section=text('section',''),title=text('h5',group.title),hint=text('p',group.hint),grid=text('div','');
   section.className='edu-entitlement-group';hint.className='edu-admin__hint';grid.className='edu-entitlement-options';
   for(const option of group.options){
    const current=grants.find(g=>g.packageVersionId===option.key||g.capability===option.key);
    const row=text('div',''),check=input('checkbox'),label=text('label',option.label);
    row.className='edu-entitlement-option';label.className='edu-entitlement-check';check.checked=!!current;label.prepend(check);row.append(label);
    if(option.description){const description=text('small',option.description);description.className='edu-entitlement-description';row.append(description);}
    const quantity=input('number',current?.quantity||1);quantity.min='1';quantity.max='100000';quantity.required=true;
    if(option.capacity){const quantityField=field('Počet míst',quantity);quantityField.classList.add('edu-entitlement-quantity');quantityField.hidden=!check.checked;row.append(quantityField);check.addEventListener('change',()=>{quantityField.hidden=!check.checked;});}
    const starts=input('datetime-local',localTime(current?.startsAt)),ends=input('datetime-local',localTime(current?.endsAt));
    const dates=text('details','');dates.className='edu-entitlement-dates';dates.append(text('summary','Časově omezit (volitelné)'),field('Platí od',starts),field('Platí do',ends));dates.hidden=!check.checked;
    check.addEventListener('change',()=>{dates.hidden=!check.checked;});
    row.append(dates);grid.append(row);
    rows.push(()=>check.checked?{...(option.packageVersionId?{packageVersionId:option.packageVersionId}:{capability:option.capability}),quantity:option.capacity?Number(quantity.value):1,startsAt:starts.value?new Date(starts.value).getTime()/1000:null,endsAt:ends.value?new Date(ends.value).getTime()/1000:null}:null);
   }
   section.append(title,hint,grid);host.append(section);
  }
  return {host,values:()=>rows.map(fn=>fn()).filter(Boolean)};
 }
 function list(host,values,empty){
  host.replaceChildren();
  if(!values.length){host.append(text('p',empty));return;}
  for(const value of values)host.append(text('span',value));
 }
 function describeConfigured(data,grants){
  return grants.map(g=>grantName(data,g)+(g.quantity>1?' · '+g.quantity+' míst':''));
 }
 function describeEffective(data,effective){
  return Object.entries(effective).map(([code,quantity])=>capName(data,code)+(quantity>1?' · '+quantity+' míst':''));
 }
 function bind(host,item){
  const details=text('details','');details.className='edu-license-details edu-entitlement-details';details.append(text('summary','Oprávnění a balíčky'));host.append(details);
  let loaded=false;
  async function render(data,plan){
   details.replaceChildren(text('summary','Oprávnění a balíčky'));
   const content=text('div','');content.className='edu-entitlement-inventory edu-admin__flow';
   const heading=text('div','');heading.className='edu-entitlement-heading';
   heading.append(text('h4','Rozsah licence'),text('p',plan.mode==='legacy'?'Dosavadní rozsah je zachován. Ke změně dojde až po kontrole a potvrzení nového výběru.':'Uložené balíčky a doplňky. Ke změně dojde až po kontrole a potvrzení.'));
   content.append(heading);
   const current=text('section',''),configured=text('div','');current.className='edu-entitlement-existing';configured.className='edu-entitlement-chip-list';
   current.append(text('h5','Nastavené balíčky a oprávnění'),configured);
   list(configured,describeConfigured(data,plan.grants),'Žádné nastavené oprávnění.');
   const effective=text('section',''),effectiveList=text('div','');effective.className='edu-entitlement-existing';effectiveList.className='edu-entitlement-chip-list';
   effective.append(text('h5','Právě dostupné aplikace a integrace'),effectiveList);
   list(effectiveList,describeEffective(data,plan.effective),'Momentálně žádné. Zkontrolujte také aktivaci a platnost licence.');
   content.append(current,effective);
   const edit=button('Změnit rozsah oprávnění'),editor=text('div','');editor.className='edu-entitlement-editor edu-admin__flow';editor.hidden=true;
   content.append(edit,editor);details.append(content);
   edit.onclick=()=>{
    edit.hidden=true;editor.hidden=false;
    const base=plan.mode==='legacy'?seededLegacy(data,plan.grants):plan.grants;
    const choices=groupedChoices(data,base,{omitLegacy:plan.mode==='legacy'});
    const introduction=text('p',plan.mode==='legacy'?'Předvybrán je současný rozsah jako jednotlivá oprávnění. Po uložení nahradí dosavadní balíček.':'Předvybrána jsou nynější přiřazení. Uložení nahradí celý uložený výběr.');
    introduction.className='edu-admin__hint';
    const form=text('form','');form.className='edu-admin__flow';
    const reason=input('text');reason.required=true;reason.maxLength=120;reason.placeholder='Například změna smluveného balíčku';
    const review=button('Zkontrolovat změnu'),cancel=button('Zrušit úpravu');
    const actions=text('div','');actions.className='edu-entitlement-actions';actions.append(review,cancel);
    const feedback=text('p','');feedback.setAttribute('role','status');feedback.setAttribute('aria-live','polite');
    const confirmation=text('section','');confirmation.className='edu-entitlement-review';confirmation.hidden=true;
    form.append(introduction,choices.host,field('Důvod změny',reason),actions,confirmation,feedback);
    editor.replaceChildren(form);
    cancel.onclick=()=>{editor.hidden=true;edit.hidden=false;editor.replaceChildren();};
    let reviewed=null,pending=null;
    const invalidate=()=>{reviewed=null;confirmation.hidden=true;confirmation.replaceChildren();feedback.textContent='';};
    choices.host.addEventListener('input',invalidate);choices.host.addEventListener('change',invalidate);
    reason.addEventListener('input',invalidate);
    review.onclick=()=>{
     if(!form.reportValidity())return;
     const grants=choices.values();
     if(grants.some(g=>!Number.isFinite(g.quantity)||g.quantity<1||!Number.isInteger(g.quantity))){feedback.textContent='Zkontrolujte počty míst.';return;}
     if(grants.some(g=>g.startsAt!=null&&g.endsAt!=null&&g.startsAt>=g.endsAt)){feedback.textContent='Konec platnosti doplňku musí být po začátku.';return;}
     if(plan.mode!=='legacy'&&signature(grants)===signature(plan.grants)){feedback.textContent='Rozsah se nezměnil.';return;}
     const before=describeConfigured(data,plan.grants),after=describeConfigured(data,grants);
     confirmation.replaceChildren(text('h5','Kontrola před uložením'),text('p','Po potvrzení se celý dosavadní rozsah nahradí tímto výběrem.'));
     const comparison=text('div','');comparison.className='edu-entitlement-comparison';
     for(const [title,values,empty] of [['Dosud nastaveno',before,'Žádná oprávnění'],['Nově nastavíte',after,'Žádná oprávnění']]){
      const side=text('div',''),chips=text('div','');side.append(text('h6',title),chips);chips.className='edu-entitlement-chip-list';list(chips,values,empty);comparison.append(side);
     }
     confirmation.append(comparison);
     const acknowledge=input('checkbox'),label=text('label','Potvrzuji nahrazení dosavadního rozsahu licence.');
     label.className='edu-entitlement-acknowledge';label.prepend(acknowledge);
     const save=button('Potvrdit a uložit oprávnění',true);save.disabled=true;save.onclick=async()=>{
      if(!reviewed||!acknowledge.checked)return;
      if(reviewed.json!==JSON.stringify({expectedRevision:plan.revision,grants:choices.values(),reason:reason.value.trim()})){invalidate();feedback.textContent='Výběr se změnil. Zkontrolujte jej znovu.';return;}
      if(!pending||pending.json!==reviewed.json)pending={json:reviewed.json,key:crypto.randomUUID()};
      save.disabled=true;review.disabled=true;
      try{
       const token=client.auth.getToken('styles');
       const result=await request('/api/operator/licenses/'+item.id+'/entitlements',{method:'PUT',headers:{'Idempotency-Key':pending.key},body:pending.json},'operator');
       if(!operator()||token!==client.auth.getToken('styles'))return;
       pending=null;await render(data,result);
       const success=text('p','Oprávnění byla uložena. Aktuální revize '+result.revision+'.');success.setAttribute('role','status');details.querySelector('.edu-entitlement-heading').append(success);
      }catch(error){feedback.textContent=error.message;save.disabled=false;review.disabled=false;}
     };
     acknowledge.onchange=()=>{save.disabled=!acknowledge.checked;};
     const footer=text('div','');footer.className='edu-entitlement-actions';footer.append(save);
     confirmation.append(label,footer);confirmation.hidden=false;
     reviewed={json:JSON.stringify({expectedRevision:plan.revision,grants,reason:reason.value.trim()})};
     feedback.textContent='';
    };
    form.onsubmit=event=>{event.preventDefault();review.click();};
   };
  }
  details.addEventListener('toggle',async()=>{
   if(!details.open||loaded||!operator())return;
   loaded=true;const status=text('p','Načítám rozsah licence…');status.setAttribute('role','status');details.append(status);
   try{
    const token=client.auth.getToken('styles');
    const [data,plan]=await Promise.all([catalog(),request('/api/operator/licenses/'+item.id+'/entitlements',{},'operator')]);
    if(!operator()||token!==client.auth.getToken('styles'))return;
    await render(data,plan);
   }catch(error){status.textContent=error.message;loaded=false;}
  });
 }
 async function builder(){
  const host=document.getElementById('license-package-builder');if(!host||!operator()||location.hash!=='#licence')return;host.replaceChildren();
  try{const data=await catalog();if(!operator())return;host.append(text('p','Nová verze nezmění dříve přiřazené licence. Balíček integrací může vyžadovat základní aplikaci v jiném balíčku. Kód a název existujícího balíčku zachovejte.'));
   const form=document.createElement('form');form.className='edu-admin__flow';const code=input('text'),name=input('text');code.required=name.required=true;code.pattern='[a-z][a-z0-9-]{1,63}';code.maxLength=64;name.maxLength=120;
   const selections=[];for(const capability of data.capabilities){const check=input('checkbox'),row=text('label',capability.name),quantity=input('number',1);quantity.min='1';quantity.max='100000';row.prepend(check);if(capability.kind==='capacity')row.append(field('Počet míst',quantity));form.append(row);selections.push(()=>check.checked?{capability:capability.code,quantity:capability.kind==='capacity'?Number(quantity.value):1}:null);}
   const save=button('Vydat novou verzi balíčku');save.type='submit';const status=text('p','');status.setAttribute('role','status');form.prepend(field('Kód balíčku',code),field('Název balíčku',name));form.append(save,status);host.append(form);
   form.onsubmit=async event=>{event.preventDefault();save.disabled=true;const versions=data.packageVersions.filter(v=>v.packageId===code.value);try{const result=await request('/api/operator/package-versions',{method:'POST',body:JSON.stringify({packageId:code.value,name:name.value,expectedVersion:Math.max(0,...versions.map(v=>v.version)),items:selections.map(fn=>fn()).filter(Boolean)})},'operator');data.packageVersions.push({...result,items:selections.map(fn=>fn()).filter(Boolean)});catalogPromise=null;status.textContent='Vydán balíček '+result.name+', verze '+result.version+'. Vyberte jej v detailu licence.';}catch(error){status.textContent=error.message;}finally{save.disabled=false;}};
  }catch(error){host.append(text('p',error.message));}
 }
 root.EduvizeEntitlementAdmin={bind};root.addEventListener('eduvize-admin-auth-change',()=>{catalogPromise=null;builder();});root.addEventListener('hashchange',builder);client.auth.ready.then(builder);
})(window);
