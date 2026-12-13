/* Transport-specific content sizing. Shared header geometry remains the authority. */
(function(root){
 function headerLabel(stops,minutes){
  const count=stops.length;
  const subject=count===1?String(stops[0]).replace(/,\s*/g,', ').replace(/\s+/g,' ').trim():count+' '+(count>=2&&count<=4?'zastávky':'zastávek');
  return subject.charAt(0).toLocaleUpperCase('cs-CZ')+subject.slice(1)+' · Následujících '+minutes+' minut';
 }
 function visibleWindowMinutes(items,departureTime,fallback,now=Date.now()){
  let latest=0;
  for(const item of items){const value=Date.parse(departureTime(item));if(Number.isFinite(value)&&value>now)latest=Math.max(latest,value);}
  return latest?Math.max(1,Math.min(fallback,Math.ceil((latest-now)/60000))):fallback;
 }
 function fitHeader(station){
  const name=station.querySelector('.transport-station-name');
  const dot=station.querySelector('.transport-station-separator');
  const range=station.querySelector('.transport-station-range');
  if(!name||!dot||!range)return;
  dot.hidden=false;range.hidden=false;
  const identity=station.closest('.identity');
  const identityBox=identity?.getBoundingClientRect();
  const scale=identityBox&&identity.clientWidth?identityBox.width/identity.clientWidth:1;
  const available=identityBox?identity.clientWidth-(station.getBoundingClientRect().left-identityBox.left)/scale:station.clientWidth;
  if(available<=0)return;
  const gap=parseFloat(root.getComputedStyle(station).columnGap)||0;
  const required=name.scrollWidth+dot.getBoundingClientRect().width+range.getBoundingClientRect().width+2*gap;
  const compact=required>available+1;
  dot.hidden=compact;range.hidden=compact;
  station.dataset.compact=String(compact);
  station.setAttribute('aria-label',compact?name.textContent:station.dataset.fullLabel);
 }
 function setHeader(station,stops,minutes){
  const label=headerLabel(stops,minutes),separator=label.lastIndexOf(' · '),doc=station.ownerDocument;
  const name=doc.createElement('span'),dot=doc.createElement('span'),range=doc.createElement('span');
  name.className='transport-station-name';name.textContent=label.slice(0,separator);
  dot.className='transport-station-separator';dot.textContent='·';
  range.className='transport-station-range';range.textContent=label.slice(separator+3);
  station.dataset.fullLabel=label;station.setAttribute('aria-label',label);
  station.replaceChildren(name,dot,range);
  if(root.requestAnimationFrame)root.requestAnimationFrame(()=>fitHeader(station));
  if(root.ResizeObserver&&!station._transportFitObserver){
   const identity=station.closest('.identity');
   if(identity){station._transportFitObserver=new root.ResizeObserver(()=>fitHeader(station));station._transportFitObserver.observe(identity);}
  }
  root.document?.fonts?.ready.then(()=>fitHeader(station));
 }
 function apply(body,{web=false}={},width=root.innerWidth,height=root.innerHeight){
  const geometry=root.EduvizeSegmentProfile.resolve(width,height);
  const html=body.ownerDocument.documentElement;
  for(const name of ['--edu-footer-text-size','--edu-footer-control-size','--edu-footer-control-font','--edu-footer-row-height'])html.style.removeProperty(name);
  if(!web){
   const short=Math.min(width,height),control=Math.max(48,Math.min(76,short*.038));
   html.style.setProperty('--edu-footer-text-size',Math.max(18,Math.min(28,short*.015))+'px');
   html.style.setProperty('--edu-footer-control-size',control+'px');
   html.style.setProperty('--edu-footer-control-font',Math.max(17,Math.min(25,control*.33))+'px');
   html.style.setProperty('--edu-footer-row-height',control+16+'px');
  }
  body.dataset.compact=String(!web&&(width/height>=2.7||(width<=1200&&height<=720)));
  const kiosk=root.EduvizeOutputModes?.mode?.()==='kiosk'||root.document?.documentElement?.dataset.outputMode==='kiosk';
  const text=kiosk?root.EduvizeSegmentProfile.text(geometry,'kiosk').body:web?18:Math.max(28,Math.min(80,geometry.short*.034));
  const px={text,time:text*1.08,route:text*.9,stop:text*.88,label:text*.7,footer:Math.max(12,Math.min(28,geometry.short*.025)),gap:Math.max(6,text*.3),pad:Math.max(8,Math.min(30,geometry.short*.014)),rowPad:text*.18,rowGap:Math.max(3,text*.08),'route-icon':text*.72};
  for(const [key,value] of Object.entries(px))body.style.setProperty('--transport-'+key,value+'px');
  body.dataset.transportLayout=width<1400||width/text<38?'stacked':'table';
  body.dataset.segmentLayout=geometry.kind;
  const heading=body.querySelector('.destination-heading');if(heading)heading.textContent=body.ownerDocument.documentElement.dataset.transportSingleStop==='true'?'Směr':width<1400||width/text<38?'Směr / zastávka':'Směr';
  return Object.freeze({geometry,px:Object.freeze(px)});
 }
 function frame(host,{web=false,width=root.innerWidth,height=root.innerHeight,viewportWidth=root.innerWidth,viewportHeight=root.innerHeight}={}){
  if(!host||width<=0||height<=0)return null;
  const fixed=!web;
  host.style.width=fixed?width+'px':'100%';
  host.style.height=fixed?height+'px':'auto';
  host.style.minHeight=fixed?'0':'100vh';
  const scale=fixed?Math.min(viewportWidth/width,viewportHeight/height):1;
  host.style.transform=fixed?'scale('+scale+')':'';
  host.style.marginLeft=fixed?Math.max(0,(viewportWidth-width*scale)/2)+'px':'';
  host.style.marginTop='';
  return apply(host,{web},width,height);
 }
 root.EduvizeTransportLayout=Object.freeze({apply,frame,headerLabel,visibleWindowMinutes,setHeader});
})(window);
