/* Fit complete quotations to the actual content box in both NSP and kiosk. */
(function(root){
 function setWisdomGeometry({mode,short,width,height}){
  const side=Number(short),w=Number(width),h=Number(height),compact=mode==='nsp'&&side<720;
  const html=document.documentElement;
  html.toggleAttribute('data-wisdom-compact',compact);
  if(!root.EduvizeOutputFooter?.apply)throw new Error('Shared output footer policy unavailable');
  root.EduvizeOutputFooter.apply({width:w,height:h,mode,interaction:root.EduvizePublishedOutput?.presentation?.interaction||root.EduvizeOutputModes?.interaction?.()});
  html.dataset.wisdomWide=String(mode!=='web'&&w/h>=2.7);
  html.dataset.wisdomLarge=String(mode==='nsp'&&w>1200&&h>720);
  if(mode!=='web'&&Number.isFinite(side)&&side>0)html.style.setProperty('--edu-output-physical-vmin',side/100+'px');
  else html.style.removeProperty('--edu-output-physical-vmin');
  if(compact)html.style.setProperty('--wisdom-segment-vmin',side/100+'px');
  else html.style.removeProperty('--wisdom-segment-vmin');
 }
 function applyWisdomPublished({shell,presentation:p,metrics:m}){
  const html=document.documentElement;
  setWisdomGeometry({mode:p.mode,...m.geometry});
  for(const mode of ['web','nsp','kiosk'])html.classList.toggle(mode+'-output',p.mode===mode);
  if(p.mode==='web'&&!shell.querySelector('.edu-web-header'))root.EduvizeBrand?.mount('web');
  html.dataset.secondarySources=p.mode!=='web'&&(m.geometry.width/m.geometry.height>=2.7||(m.geometry.width<=1200&&m.geometry.height<=720))?'hidden':'visible';
  for(const [k,v] of Object.entries(m.header))shell.style.setProperty('--edu-header-'+k,v+'px');
  for(const [k,v] of Object.entries(m.text))shell.style.setProperty('--edu-text-'+k,v+'px');
  root.EduvizeWisdomPublishedHeaderMetrics={width:m.geometry?.width||root.innerWidth,height:m.geometry?.height||root.innerHeight,header:m.header};
  if(p.mode==='web'){
   for(const k of ['width','height','min-height','position','left','top','transform','transform-origin'])shell.style.removeProperty(k);
  }else{
   const w=m.geometry.width,h=m.geometry.height;
   const placement=root.EduvizePreviewViewport?.fitGeometry?.(w,h,root.innerWidth,root.innerHeight);
   if(!placement)throw new Error('Shared output viewport unavailable');
   Object.assign(shell.style,{width:w+'px',height:h+'px',minHeight:'0',position:'absolute',left:placement.left+'px',top:placement.top+'px',transform:placement.transform,transformOrigin:placement.transformOrigin});
  }
  root.EduvizeOutputHeader?.update?.();
 }
 root.EduvizeWisdomLayout=Object.freeze({setGeometry:setWisdomGeometry,applyPublished:applyWisdomPublished});
 let queued=false;
 function fit(){
  queued=false;
  if(root.EduvizeOutputModes?.mode?.()==='web')return;
  const quote=document.querySelector('.edu-wisdom-output .quote');if(!quote)return;
  const content=quote.closest('.content');if(!content||!content.clientHeight||!content.clientWidth)return;
  quote.style.removeProperty('font-size');
  const cs=getComputedStyle(content),visible=[...content.children].filter(e=>e.getBoundingClientRect().height>0);
  const other=visible.filter(e=>e!==quote).reduce((sum,e)=>sum+e.getBoundingClientRect().height,0);
  const available=content.clientHeight-(parseFloat(cs.paddingTop)||0)-(parseFloat(cs.paddingBottom)||0)-other-(parseFloat(cs.rowGap)||0)*Math.max(0,visible.length-1);
  const base=parseFloat(getComputedStyle(quote).fontSize);if(available<=0)return;
  function fits(size){quote.style.setProperty('font-size',size+'px','important');return quote.scrollHeight<=available+1&&quote.scrollWidth<=quote.clientWidth+1;}
  // Empty space is intentional. Fitting may shrink text, never enlarge its role.
  const target=base;
  if(fits(target))return;
  let low=Math.min(12,base),high=target;
  for(let step=0;step<12;step++){const mid=(low+high)/2;if(fits(mid))low=mid;else high=mid;}
  fits(low);
 }
 function schedule(){if(!queued){queued=true;requestAnimationFrame(fit);}}
 function start(){
  const content=document.querySelector('.edu-wisdom-output .content');if(!content)return;
  const topic=document.querySelector('.edu-wisdom-output #topic');
  if(topic){
   const category=document.createElement('div');category.className='wisdom-category';
   content.prepend(category);
   const syncTopic=()=>{const text=topic.textContent.trim()?'Citát':'';if(category.textContent!==text)category.textContent=text;};
   new MutationObserver(syncTopic).observe(topic,{childList:true,characterData:true,subtree:true});syncTopic();
  }
  new MutationObserver(schedule).observe(content,{childList:true,characterData:true,subtree:true});
  const observer=new ResizeObserver(schedule);observer.observe(content);
  const header=document.querySelector('.edu-output-header');if(header)observer.observe(header);
  document.fonts?.ready.then(schedule);root.addEventListener('load',schedule);root.addEventListener('resize',schedule);schedule();
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})(window);

/* One Wisdom view for the native preview and every published presentation.
   Entry points supply verified data; this module owns DOM, geometry and rotation. */
(function(root){'use strict';
 let current=null,timer=null;
 const $=id=>root.document.getElementById(id);
 function stop(){root.clearInterval(timer);timer=null;current=null;}
 function previewPresentation(){
  const query=new URLSearchParams(root.location.search);
  const display=$('display');
  const mode=query.get('viewMode')==='nsp'||display?.dataset.signage==='true'?'nsp':query.get('viewMode')==='kiosk'?'kiosk':'web';
  const rect=root.EduvizeNSPLayouts?.layouts?.[query.get('segment_orientation')||query.get('orientation')]
   ?.[query.get('segment_style')||query.get('style')]
   ?.[Number(query.get('segment_block')||query.get('block'))-1];
  const [width,height]=rect||[root.innerWidth,root.innerHeight];
  return {mode,width,height,short:Math.min(width,height)};
 }
 function layout(){
  if(!current){
   if($('wisdom-loading')){
    const display=$('display');
    display.dataset.mode=display.dataset.signage==='true'?'panel':'full';
    display.dataset.size='auto';display.dataset.header='yes';display.dataset.footer='yes';
    root.EduvizeWisdomLayout.setGeometry(previewPresentation());
   }
   return;
  }
  if(current.metrics)root.EduvizeWisdomLayout.applyPublished({shell:current.shell,presentation:current.presentation,metrics:current.metrics});
  else root.EduvizeWisdomLayout.setGeometry(previewPresentation());
 }
 function renderQuote(quote){
  const q=quote||null;
  const loading=$('wisdom-loading');if(loading)loading.hidden=true;
  $('quote').textContent=q?.text||'Pro zvolené nastavení nejsou dostupné citáty.';
  $('quote').dataset.length=q?.text?.length>300?'long':q?.text?.length>170?'medium':'short';
  $('author').textContent=q?.author||'';
  $('topic').textContent=q?.topic||'';
  const title=String(q?.work_title||'').trim();
  $('work').textContent=/^(Rozhovor nebo doložený veřejný výrok|.*u zahraničních autorů český překlad)/i.test(title)?'':title;
  $('work').hidden=!$('work').textContent;
  const footer=$('footer'),source=$('footer-source');
  if(!footer||!source)throw Error('Wisdom footer structure is missing');
  const provenance=String(q?.source||'').trim();
  source.textContent=provenance?'Původ citátu: '+provenance:'';
  source.title=source.textContent;
  footer.hidden=!provenance;
  footer.dataset.rights=String(q?.license||q?.rights||'');
 }
 function show(){if(current)renderQuote(root.EduvizeWisdomSelection.choose(current.payload));}
 function mount({payload,presentation,metrics=null,shell=root.document.querySelector('.web-shell'),status=null,signal=null,allowEmpty=false}){
  if(!payload?.settings||!Array.isArray(payload.quotes)||(!allowEmpty&&!payload.quotes.length)||payload.quotes.length>1000
   ||!Number.isInteger(payload.settings.dailyCount)||payload.settings.dailyCount<1||payload.settings.dailyCount>3)throw Error('Invalid Wisdom output');
  stop();if(signal?.aborted)return;
  const entry={payload,presentation,metrics,shell};current=entry;
  signal?.addEventListener('abort',()=>{if(current===entry)stop();},{once:true});
  if(shell)shell.hidden=false;
  if(status)status.hidden=true;
  layout();show();
  timer=root.setInterval(()=>{if(!root.document.hidden)show();},60000);
 }
 function clear({shell=root.document.querySelector('.web-shell'),status=null,message='Výstup není dostupný.'}={}){
  stop();if(shell)shell.hidden=true;
  $('quote').textContent='';
  if(status){status.hidden=false;status.textContent=message;}
 }
 function previewError(message){renderQuote(null);$('quote').textContent=message;}
 function statusError(status,message){if(status){status.hidden=false;status.textContent=message;}}
 root.addEventListener('resize',layout);
 root.EduvizeWisdomView=Object.freeze({mount,layout,clear,renderQuote,previewError,statusError,previewPresentation});
})(window);

/* News cards adapt to their available content area; shared headers keep their geometry. */
(function(root){
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 function resolve(width,height,{signage=true,images=true,count=6,portrait=height>width,mode}={}){
  if(mode!==undefined&&!'web nsp kiosk'.split(' ').includes(mode))throw new TypeError('Invalid verified News mode');
  const outputMode=mode===undefined?root.EduvizeOutputModes?.mode?.():mode;
  let columns=signage?(width>=2600?3:width>=1500?2:1):(width>=780?2:1);
  let rows=signage?clamp(Math.floor(height/(images?480:380)),1,3):1;
  // Near-square portrait segments need wider cards, rather than six shallow photo strips.
  const proposedRatio=(width/columns)/(height/rows);
  if(signage&&images&&columns===2&&rows===3&&proposedRatio>=1.15&&proposedRatio<1.45)columns=1;
  const capacity=signage?Math.min(6,columns*rows):count;
  columns=Math.max(1,Math.min(columns,count||1,capacity||1));
  rows=signage?Math.max(1,Math.ceil(Math.min(capacity,count||1)/columns)):1;
  const gap=clamp(Math.min(width,height)*.014,10,28);
  const cardWidth=(width-gap*(columns-1))/columns;
  const cardHeight=(height-gap*(rows-1))/rows;
  const font=outputMode==='kiosk'?root.EduvizeSegmentProfile.text(root.EduvizeSegmentProfile.resolve(width,height),'kiosk').body:signage?clamp(Math.min(cardWidth/24,cardHeight/15),20,58):(outputMode==='kiosk'?clamp(width/100,20,32):16);
  return {columns,rows,capacity,side:images&&(signage||!portrait),font,pad:clamp(font*.65,14,32),gap,cardHeight,cardWidth};
 }
 function apply(body,grid,options){
  const policy=resolve(grid.clientWidth,grid.clientHeight||root.innerHeight*.78,{portrait:root.innerHeight>root.innerWidth,...options});
  for(const [key,value] of Object.entries({body:policy.font,title:policy.font*1.25,meta:Math.max(14,policy.font*.68),pad:policy.pad,gap:policy.gap,'media-height':Math.max(40,Math.min(policy.side?policy.cardHeight-policy.pad*2:policy.cardHeight*.4,policy.cardWidth*.4))}))body.style.setProperty('--news-card-'+key,value+'px');
  return policy;
 }
 root.EduvizeNewsLayout=Object.freeze({resolve,apply});
})(window);

