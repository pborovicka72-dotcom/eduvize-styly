/* Verified operator overview. The school interval is edited through the
   existing school-systems administration endpoint. */
(() => {
  'use strict';
  const allowed=[5,10,15,30,60];
  const rows=[
    {name:'Průběh dne',source:'Školní systémy',frequency:'1× za 60 minut',detail:'Po úspěšném načtení; při chybě dříve.'},
    {name:'Školní systémy',source:'EduPage / školní systém',frequency:'Podle školy: 5–60 minut',detail:'Interval se ukládá pro vybranou školu.',key:'school-systems'},
    {name:'Aktuality školy',source:'Publikované aktuality',frequency:'1× za 15 minut',detail:'Při nedostupných datech každou minutu.'},
    {name:'Dokumenty školy',source:'Publikované dokumenty',frequency:'1× za minutu',detail:'Při viditelné stránce.'},
    {name:'Počasí ČHMÚ',source:'Předpověď / stanice / výstrahy',frequency:'30 / 5 / 10 minut',detail:'Pořadí odpovídá uvedeným zdrojům.'},
    {name:'Jízdní řády',source:'Dopravní data',frequency:'1× za 30 sekund'},
    {name:'Jídelníček',source:'Nastavený zdroj jídelníčku',frequency:'1× za 5 minut'},
    {name:'Školní kalendář',source:'Školní systémy / kalendář',frequency:'1× za 15 minut'},
    {name:'Fotogalerie',source:'Publikovaná alba',frequency:'Webové album: 1× za 5 minut',detail:'Nahraná alba se mění při publikaci.'},
    {name:'Svátky a jmeniny',source:'Kalendářní data',frequency:'1× za minutu'},
    {name:'Moudrost dne',source:'Publikovaný obsah',frequency:'Při publikaci',detail:'Výstup kontroluje novou publikaci každou minutu.'},
    {name:'Kiosek',source:'Publikované výstupy aplikací',frequency:'Při publikaci',detail:'Výstup kontroluje novou publikaci každou minutu.'},
    {name:'Přehrávač',source:'Publikované obrazovky',frequency:'1× za 30 sekund',detail:'Kontrola nastavení přehrávače.'}
  ];
  const auth=window.EduvizeAdminAuth;
  const access=document.getElementById('service-access');
  const content=document.getElementById('service-content');
  const school=document.getElementById('service-school');
  const body=document.getElementById('service-rows');
  const button=document.getElementById('service-refresh');
  let generation=0;
  const permitted=status=>!!(status?.connected&&status.scopes?.includes('styles')&&(!status.schoolId||status.support===true));
  const cell=value=>{const node=document.createElement('td');node.textContent=value;return node;};
  function draw(systems,status){
    body.replaceChildren(...rows.map(item=>{
      const tr=document.createElement('tr');
      const frequency=cell(item.key==='school-systems'&&systems?.minutes?`1× za ${systems.minutes} minut`:item.frequency);
      if(item.detail){const small=document.createElement('small');small.textContent=item.detail;frequency.append(small);}
      const setting=cell('Pevné pravidlo');
      if(item.key==='school-systems'){
        setting.textContent='';
        if(!status.schoolId)setting.textContent='Vyberte školu';
        else if(!systems)setting.textContent='Načítám nastavení…';
        else if(systems?.error)setting.textContent='Nepodařilo se načíst';
        else if(!systems?.connected)setting.textContent='Připojte školní systém';
        else if(!systems?.editable)setting.textContent='Úprava v aplikaci';
        else {
          const label=document.createElement('label');label.className='service-interval';label.textContent='Interval';
          const select=document.createElement('select');select.setAttribute('aria-label','Interval školních systémů');
          for(const minutes of allowed){const option=document.createElement('option');option.value=String(minutes);option.textContent=`${minutes} min`;select.append(option);}
          select.value=String(systems.minutes);
          const save=document.createElement('button');save.type='button';save.textContent='Uložit';save.disabled=true;
          const message=document.createElement('small');message.setAttribute('role','status');
          select.addEventListener('change',()=>{save.disabled=Number(select.value)===systems.minutes;message.textContent='';});
          save.addEventListener('click',async()=>{
            const minutes=Number(select.value);if(!allowed.includes(minutes))return;
            const current=auth.status(),token=auth.getToken('configurations');
            if(!permitted(current)||current.schoolId!==status.schoolId||!token)return;
            save.disabled=true;select.disabled=true;message.textContent='Ukládám…';
            try{
              const response=await fetch('/skolni-systemy/api/admin/refresh-interval',{method:'POST',headers:{Authorization:'Bearer '+token,Accept:'application/json','Content-Type':'application/json'},body:JSON.stringify({minutes}),credentials:'same-origin',cache:'no-store',signal:AbortSignal.timeout(10000)});
              if(!response.ok)throw Error('Uložení se nezdařilo.');
              if(auth.status().schoolId!==status.schoolId)return;
              systems.minutes=minutes;message.textContent='Uloženo.';
            }catch(error){message.textContent=error.message;select.value=String(systems.minutes);}
            finally{select.disabled=false;save.disabled=Number(select.value)===systems.minutes;}
          });
          label.append(select);setting.append(label,save,message);
        }
      }
      tr.append(cell(item.name),cell(item.source),frequency,setting);return tr;
    }));
  }
  async function loadSchoolSystems(status){
    if(!status.support||!status.schoolId)return null;
    const token=auth.getToken('configurations')||auth.getToken('styles');
    if(!token)return {error:true};
    const response=await fetch('/skolni-systemy/api/admin/status',{headers:{Authorization:'Bearer '+token,Accept:'application/json'},cache:'no-store',credentials:'same-origin',signal:AbortSignal.timeout(10000)});
    if(!response.ok)throw Error('Stav školních systémů není dostupný.');
    const value=await response.json();
    const minutes=Number(value.refreshMinutes);
    return {minutes:allowed.includes(minutes)?minutes:null,connected:value.connected===true,editable:value.connected===true&&allowed.includes(minutes)&&!!auth.getToken('configurations')};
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
    draw(null,status);button.disabled=true;
    let systems=null;
    try{systems=await loadSchoolSystems(status);}catch{systems={error:true};}
    if(current===generation){draw(systems,status);button.disabled=false;}
  }
  button.addEventListener('click',refresh);
  window.addEventListener('eduvize-admin-auth-change',refresh);
  Promise.resolve(auth?.ready).then(refresh,refresh);
})();
