/* One operator policy for every school. The service, not a selected profile,
   owns and validates each application's data refresh interval. */
(() => {
  'use strict';
  const rows=[
    {key:'day',name:'Průběh dne',source:'Školní systémy'},
    {key:'school-systems',name:'Školní systémy',source:'EduPage / školní systém'},
    {key:'news',name:'Aktuality školy',source:'Publikované aktuality'},
    {key:'documents',name:'Dokumenty školy',source:'Publikované dokumenty'},
    {key:'weather-station',name:'Počasí ČHMÚ · stanice',source:'Naměřená data'},
    {key:'weather-forecast',name:'Počasí ČHMÚ · předpověď',source:'Předpověď'},
    {key:'weather-alerts',name:'Počasí ČHMÚ · výstrahy',source:'Výstrahy'},
    {key:'transit',name:'Jízdní řády',source:'Dopravní data'},
    {key:'menu',name:'Jídelníček',source:'Nastavený zdroj jídelníčku'},
    {key:'calendar',name:'Školní kalendář',source:'Školní systémy / kalendář'},
    {key:'gallery',name:'Fotogalerie',source:'Webová alba'},
    {key:'holidays',name:'Svátky a jmeniny',source:'Kalendářní data'},
    {key:'wisdom',name:'Moudrost dne',source:'Publikovaný obsah'},
    {key:'kiosk',name:'Kiosek',source:'Publikované výstupy aplikací'},
    {key:'player',name:'Přehrávač',source:'Publikované obrazovky'}
  ];
  const auth=window.EduvizeAdminAuth;
  const access=document.getElementById('service-access');
  const content=document.getElementById('service-content');
  const school=document.getElementById('service-school');
  const body=document.getElementById('service-rows');
  const refreshButton=document.getElementById('service-refresh');
  let generation=0;
  const permitted=status=>!!(status?.connected&&status.scopes?.includes('styles')&&!status.schoolId);
  const cell=value=>{const node=document.createElement('td');node.textContent=value;return node;};
  const label=seconds=>seconds<60?`${seconds} s`:seconds<3600?`${seconds/60} min`:`${seconds/3600} h`;
  function draw(data){
    body.replaceChildren(...rows.map(item=>{
      const tr=document.createElement('tr');
      const seconds=data?.intervals?.[item.key],choices=data?.choices?.[item.key];
      const frequency=cell(Number.isInteger(seconds)?`1× za ${label(seconds)}`:'Načítám…');
      const setting=cell('');
      if(Array.isArray(choices)&&choices.includes(seconds)){
        const select=document.createElement('select');select.setAttribute('aria-label',`Interval: ${item.name}`);
        for(const value of choices){const option=document.createElement('option');option.value=String(value);option.textContent=label(value);select.append(option);}
        select.value=String(seconds);
        const save=document.createElement('button');save.type='button';save.textContent='Uložit';save.disabled=true;
        const message=document.createElement('small');message.setAttribute('role','status');
        select.addEventListener('change',()=>{save.disabled=Number(select.value)===data.intervals[item.key];message.textContent='';});
        save.addEventListener('click',async()=>{
          const value=Number(select.value),token=auth.getToken('styles');
          if(!permitted(auth.status())||!choices.includes(value)||!token)return;
          save.disabled=true;select.disabled=true;message.textContent='Ukládám…';
          try{
            const response=await fetch('/api/design-system/refresh-intervals',{method:'PUT',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify({key:item.key,seconds:value}),credentials:'same-origin',cache:'no-store',signal:AbortSignal.timeout(10000)});
            if(!response.ok)throw Error('Interval se nepodařilo uložit.');
            if(!permitted(auth.status()))return;
            data.intervals[item.key]=value;frequency.textContent=`1× za ${label(value)}`;message.textContent='Uloženo.';
          }catch(error){select.value=String(data.intervals[item.key]);message.textContent=error.message;}
          finally{select.disabled=false;save.disabled=Number(select.value)===data.intervals[item.key];}
        });
        setting.append(select,save,message);
      }else setting.textContent=data?'Interval není dostupný':'Načítám nastavení…';
      tr.append(cell(item.name),cell(item.source),frequency,setting);return tr;
    }));
  }
  async function refresh(){
    const current=++generation,status=auth?.status();
    if(!permitted(status)){
      content.hidden=true;access.hidden=false;
      access.textContent=status?.connected?'Globální intervaly smí měnit správce Eduvize mimo podporu konkrétní školy.':'Přihlaste se jako správce Eduvize.';
      return;
    }
    access.hidden=true;content.hidden=false;school.textContent='Globální nastavení · platí pro všechny školy';
    draw(null);refreshButton.disabled=true;
    try{
      const response=await fetch('/api/design-system/refresh-intervals',{cache:'no-store',credentials:'same-origin',signal:AbortSignal.timeout(10000)});
      if(!response.ok)throw Error('Intervaly se nepodařilo načíst.');
      const data=await response.json();if(current===generation)draw(data);
    }catch(error){if(current===generation){body.replaceChildren();school.textContent=error.message;}}
    finally{if(current===generation)refreshButton.disabled=false;}
  }
  refreshButton.addEventListener('click',refresh);
  window.addEventListener('eduvize-admin-auth-change',refresh);
  Promise.resolve(auth?.ready).then(refresh,refresh);
})();
