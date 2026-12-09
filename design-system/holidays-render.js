/* One content renderer for the Holidays draft, published NSP, kiosk and web page. */
(function(root){'use strict';
 const $=id=>document.getElementById(id);
 const iso=date=>[date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
 const locale=cfg=>cfg.country==='sk'?'sk-SK':'cs-CZ';
 const visibleEvent=(event,cfg)=>event.type==='significant'?cfg.significant:cfg.holidays;
 const eventsFor=(data,cfg)=>(data?.holidays||[]).filter(event=>visibleEvent(event,cfg));
 const setText=(id,value)=>{$(id).textContent=value;};
 function renderDay(date,data,tomorrow,cfg,policy){
  const day=iso(date),events=eventsFor(data,cfg);
  const hasNameday=data.nameday_status!=='unavailable'&&Boolean(String(data.nameday||'').trim());
  $('names-card').querySelector('.metric-name').textContent=cfg.country==='sk'?'Dnes oslavuje':'Dnes slaví';
  $('holiday-card').querySelector('.metric-name').textContent=cfg.country==='sk'?'Kalendárne sviatky':'Kalendářní svátky';
  setText('weekday',new Intl.DateTimeFormat(locale(cfg),{weekday:'long'}).format(date));
  setText('date',new Intl.DateTimeFormat(locale(cfg),cfg.monthFormat==='number'?{day:'numeric',month:'2-digit'}:{day:'numeric',month:'long'}).format(date));
  setText('year',String(date.getFullYear()));
  $('calendar-status').hidden=true;
  $('names-card').classList.toggle('hidden',!hasNameday);setText('names',hasNameday?data.nameday:'');
  $('holiday-card').classList.toggle('hidden',events.length===0);
  setText('holiday',events.map(event=>event.name).join(' • '));
  setText('holiday-note',events.length?events.map(event=>event.type==='significant'?(cfg.country==='sk'?'Pamätný deň':'Významný den'):event.type==='state'?(cfg.country==='sk'?'Štátny sviatok':'Státní svátek'):event.day_off?(cfg.country==='sk'?'Deň pracovného pokoja':'Den pracovního klidu'):(cfg.country==='sk'?'Sviatok – pracovný deň':'Svátek – pracovní den')).filter((value,index,all)=>all.indexOf(value)===index).join(' • '):'');
  $('names').classList.toggle('long',(data.nameday||'').length>19);
  $('tomorrow').classList.toggle('hidden',!cfg.tomorrow||policy.upcomingDays>0);setText('tomorrow',tomorrow);
  root.EduvizeHolidayArt.present(day,data,events,cfg);
  return {day,events,hasNameday};
 }
 async function renderUpcoming(today,cfg,policy,loadDay,isCurrent=()=>true){
  const visibleDays=policy.upcomingDays;
  const panel=$('upcoming'),grid=$('upcoming-grid');
  const heading=root.EduvizeCalendarCopy.daysHeading(visibleDays,cfg.country);
  panel.querySelector('h2').textContent=heading;panel.setAttribute('aria-label',heading);
  panel.classList.toggle('hidden',visibleDays===0);
  panel.querySelector('.section-heading').hidden=visibleDays===0;grid.hidden=visibleDays===0;
  if(visibleDays===0){grid.replaceChildren();return;}
  const dates=Array.from({length:visibleDays},(_,index)=>{const date=new Date(today);date.setDate(today.getDate()+index+1);return date;});
  const results=await Promise.all(dates.map(async date=>{try{return await loadDay(cfg.country,iso(date));}catch{return null;}}));
  if(!isCurrent())return;
  const cards=dates.map((date,index)=>{
   const data=results[index],card=document.createElement('article');card.className='upcoming-day';
   const title=document.createElement('div');title.className='upcoming-date';title.textContent=new Intl.DateTimeFormat(locale(cfg),{weekday:'short',day:'numeric',month:cfg.monthFormat==='number'?'numeric':'short'}).format(date);
   const names=document.createElement('div');names.className='upcoming-name';names.textContent=data?.nameday||'';if(!names.textContent)names.classList.add('empty');
   card.append(title,names);
   const events=eventsFor(data,cfg);
   if(events.length){card.classList.add(events.some(event=>event.type==='public')?'is-public-holiday':events.some(event=>event.type==='state')?'is-state-holiday':'is-significant-day');const note=document.createElement('div');note.className='upcoming-event'+(!names.textContent?' primary-event':'');note.textContent=events.map(event=>event.name).join(' • ');card.append(note);}
   return card;
  });
  grid.replaceChildren(...cards);
  const columns=Math.max(1,Math.min(visibleDays,policy.columns));
  grid.style.setProperty('--calendar-columns',String(columns));
  grid.style.setProperty('--calendar-rows',String(Math.ceil(visibleDays/columns)));
  requestAnimationFrame(()=>requestAnimationFrame(()=>root.EduvizeHolidaysLayout.fit(document.body,policy.minFont||12)));
 }
 async function renderOutput(now,cfg,policy,loadDay,isCurrent=()=>true){
  const day=iso(now),next=new Date(now);
  next.setDate(next.getDate()+1);
  $('holiday-card').classList.add('hidden');$('names-card').classList.add('hidden');
  const data=await loadDay(cfg.country,day);
  if(!isCurrent())return null;
  let tomorrow='';
  if(cfg.tomorrow&&policy.upcomingDays===0){
   try{const following=await loadDay(cfg.country,iso(next));tomorrow=following.nameday_status==='unavailable'?'':(cfg.country==='sk'?'Zajtra: ':'Zítra: ')+(following.nameday||'—');}catch{}
  }
  if(!isCurrent())return null;
  const rendered=renderDay(now,data,tomorrow,cfg,policy);
  await renderUpcoming(now,cfg,policy,loadDay,isCurrent);
  if(!isCurrent())return null;
  await root.EduvizeNameProfiles.present(rendered.hasNameday?data.nameday:'',cfg.nameDetails,rendered.day,rendered.events,cfg);
  if(!isCurrent())return null;
  root.EduvizeNameProfiles.bindInteractiveNames();
  return rendered;
 }
 root.EduvizeHolidaysRender=Object.freeze({iso,eventsFor,renderDay,renderUpcoming,renderOutput});
})(window);
