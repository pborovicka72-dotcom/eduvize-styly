/* Operator-only view. School-specific values are requested only after the
   shared admin session has been validated by the administration service. */
(() => {
  'use strict';
  const rows = [
    {name:'Průběh dne',source:'Školní systémy',frequency:'1× za 60 minut',detail:'Po úspěšném načtení; při chybě se opakuje dříve.',state:'rule'},
    {name:'Školní systémy',source:'EduPage / školní systém',frequency:'—',detail:'Nastavuje se pro každou školu zvlášť.',key:'school-systems'},
    {name:'Aktuality školy',source:'Publikované aktuality',frequency:'1× za 15 minut',detail:'Při nedostupných datech každou minutu.',state:'rule'},
    {name:'Dokumenty školy',source:'Publikované dokumenty',frequency:'1× za minutu',detail:'Kontrola při viditelné stránce.',state:'rule'},
    {name:'Počasí ČHMÚ',source:'Předpověď / stanice / výstrahy',frequency:'5 / 30 / 10 minut',detail:'Stanice / předpověď / výstrahy.',state:'rule'},
    {name:'Jízdní řády',source:'Dopravní data',frequency:'1× za 30 sekund',state:'rule'},
    {name:'Jídelníček',source:'Nastavený zdroj jídelníčku',frequency:'1× za 5 minut',state:'rule'},
    {name:'Školní kalendář',source:'Školní systémy / kalendář',frequency:'1× za 15 minut',state:'rule'},
    {name:'Fotogalerie',source:'Publikovaná alba',frequency:'—',detail:'Webové album se kontroluje každých 5 minut.'},
    {name:'Svátky a jmeniny',source:'Kalendářní data',frequency:'1× za minutu',detail:'Kontrola kalendáře pro zobrazení.',state:'rule'},
    {name:'Moudrost dne',source:'Publikovaný obsah',frequency:'—'},
    {name:'Kiosek',source:'Poslední publikované výstupy aplikací',frequency:'—'},
    {name:'Přehrávač',source:'Publikované obrazovky',frequency:'—'}
  ];
  const auth=window.EduvizeAdminAuth;
  const access=document.getElementById('service-access');
  const content=document.getElementById('service-content');
  const school=document.getElementById('service-school');
  const body=document.getElementById('service-rows');
  const button=document.getElementById('service-refresh');
  let generation=0;
  const permitted=status=>!!(status?.connected&&status.scopes?.includes('styles')&&(!status.schoolId||status.support===true));
  const cell=(value,tag='td')=>{const node=document.createElement(tag);node.textContent=value;return node;};
  const formatTime=value=>{const time=Date.parse(value||'');return Number.isFinite(time)?new Intl.DateTimeFormat('cs-CZ',{dateStyle:'short',timeStyle:'short'}).format(time):'—';};
  function draw(data=new Map()){
    body.replaceChildren(...rows.map(item=>{
      const current=data.get(item.key)||item;
      const tr=document.createElement('tr');
      const name=cell(item.name),source=cell(item.source),frequency=cell(current.frequency||'—');
      const detail=current.detail||item.detail;
      if(detail){const small=document.createElement('small');small.textContent=detail;frequency.append(small);}
      const last=cell(formatTime(current.lastSuccess));
      const state=cell(current.state==='ok'?'Načteno':current.state==='rule'?'Pravidlo':current.state==='error'?'Nedostupné':'Údaj chybí');
      state.className='service-state';state.dataset.state=current.state||'unknown';
      tr.append(name,source,frequency,last,state);return tr;
    }));
  }
  async function loadSchoolSystems(status){
    if(!status.support||!status.schoolId)return null;
    const token=auth.getToken('styles');if(!token)return null;
    const response=await fetch('/skolni-systemy/api/admin/status',{headers:{Authorization:'Bearer '+token,Accept:'application/json'},cache:'no-store',credentials:'same-origin',signal:AbortSignal.timeout(10000)});
    if(!response.ok)throw Error('Stav školních systémů není dostupný.');
    const value=await response.json();
    const minutes=Number(value.refreshMinutes);
    return {frequency:[5,10,15,30,60].includes(minutes)?`1× za ${minutes} minut`:'—',detail:'Nastavení vybrané školy.',lastSuccess:value.lastSuccessAt||value.lastRefreshAt||'',state:[5,10,15,30,60].includes(minutes)?'ok':'unknown'};
  }
  async function refresh(){
    const current=++generation,status=auth?.status();
    if(!permitted(status)){
      content.hidden=true;access.hidden=false;
      access.textContent=status?.connected?'Servisní přehled je dostupný pouze správci Eduvize.':'Přihlaste se jako správce Eduvize.';
      return;
    }
    access.hidden=true;content.hidden=false;
    school.textContent=status.support?'Podpora školy · '+(status.schoolId||''):'Globální pravidla · vyberte školu pro její hodnoty';
    draw();button.disabled=true;
    const values=new Map();
    try{const systems=await loadSchoolSystems(status);if(systems)values.set('school-systems',systems);}
    catch{values.set('school-systems',{frequency:'—',detail:'Údaj se nepodařilo načíst.',state:'error'});}
    if(current===generation){draw(values);button.disabled=false;}
  }
  button.addEventListener('click',refresh);
  window.addEventListener('eduvize-admin-auth-change',refresh);
  Promise.resolve(auth?.ready).then(refresh,refresh);
})();
