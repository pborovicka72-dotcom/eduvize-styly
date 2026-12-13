/* One physical layout and catalogue policy for the Documents preview and publication. */
(function(root){'use strict';
 const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
 function catalog(width,height,{heading=64,count=1,folder=true,mode='nsp',geometry}={}){
  const physical=geometry||root.EduvizeSegmentProfile.resolve(width,height);
  const referenceHeading=mode==='kiosk'?root.EduvizeSegmentProfile.header(physical,'nsp').title:heading;
  const gap=clamp(Math.min(width,height)*.018,12,24);
  const compact=height<540,minWidth=folder?300:360,preferredWidth=folder?640:520;
  let columns=clamp(Math.floor((width+gap)/(preferredWidth+gap)),1,Math.min(count,6));
  if(!folder&&count>1&&width>=minWidth*2+gap&&columns===1)columns=2;
  if(folder&&count>4&&width>=minWidth*2+gap&&columns===1)columns=2;
  const maxRows=folder?4:3,minHeight=folder?260:compact?150:Math.ceil(minWidth*1.42);
  const rows=clamp(Math.floor((height+gap)/(minHeight+gap)),1,Math.min(maxRows,Math.ceil(count/columns)));
  const slotWidth=(width-gap*(columns-1))/columns,slotHeight=(height-gap*(rows-1))/rows;
  let cardWidth,cardHeight;
  if(folder){cardWidth=Math.min(slotWidth,width<height*.9?Math.max(preferredWidth,Math.min(width,1000)):preferredWidth);cardHeight=Math.min(slotHeight,Math.max(270,cardWidth*.7),420);}
  else if(compact){cardWidth=Math.min(slotWidth,900);cardHeight=Math.min(slotHeight,240);}
  else{cardWidth=Math.min(slotWidth,preferredWidth,slotHeight/1.42);cardHeight=cardWidth*1.42;}
  const titleBase=folder&&mode!=='web'?clamp(heading*.75,30,48):clamp(referenceHeading*.65,36,46);
  const title=Math.min(titleBase,Math.max(compact?22:28,cardHeight*(folder?.17:.16)));
  return Object.freeze({columns,rows,title,label:clamp(title*.6,16,30),gap,pad:clamp(title*.46,12,28),icon:clamp(title*1.12,38,64),cardHeight,gridWidth:Math.min(width,columns*cardWidth+gap*(columns-1))});
 }
 function create(stage){
  const html=stage.ownerDocument.documentElement,body=stage.ownerDocument.body;
  const frameKeys=['width','height','min-height','max-width','margin','position','left','top','transform','transform-origin'];
  let current=null;
  function fit(){
   if(!current)return;
   const {presentation,geometry}=current;
   if(presentation.mode==='web'){
    for(const key of frameKeys)stage.style.removeProperty(key);
    body.style.removeProperty('overflow');
   }else{
    if(!(root.innerWidth>0&&root.innerHeight>0))return;
    const scale=Math.min(root.innerWidth/geometry.width,root.innerHeight/geometry.height);
    for(const [key,value] of Object.entries({width:geometry.width+'px',height:geometry.height+'px','min-height':'0','max-width':'none',margin:'0',position:'absolute',left:'50%',top:'0',transform:'translateX(-50%) scale('+scale+')','transform-origin':'top center'}))stage.style.setProperty(key,value,'important');
    body.style.setProperty('overflow','hidden');
   }
   root.EduvizeOutputHeader?.update();
  }
  function apply(p,metrics){
   if(!['web','nsp','kiosk'].includes(p?.mode))throw Error('Neplatný režim Dokumentů.');
   const geometry=metrics?.geometry||root.EduvizeSegmentProfile.resolve(root.innerWidth,root.innerHeight);
   if(![geometry.width,geometry.height,geometry.short].every(value=>Number.isFinite(value)&&value>0))throw Error('Neplatná geometrie Dokumentů.');
   current={presentation:p,geometry,published:!!metrics};
   root.EduvizeDocumentsFrame=Object.freeze({geometry,mode:p.mode});
   html.dataset.outputMode=p.mode;
   for(const mode of ['web','nsp','kiosk'])html.classList.toggle(mode+'-output',p.mode===mode);
   html.style.setProperty('--edu-output-physical-vmin',geometry.short/100+'px');
   html.style.setProperty('--edu-footer-physical-short',geometry.short+'px');
   root.EduvizeOutputFooter?.apply({width:geometry.width,height:geometry.height,mode:p.mode,interaction:p.interaction});
   fit();
   return geometry;
  }
  function resize(){if(!current)return;if(current.published)fit();else apply(current.presentation);}
  root.addEventListener('resize',resize);
  return Object.freeze({apply,geometry:()=>current?.geometry||null,queueHeader:()=>root.EduvizeOutputHeader?.update(),destroy(){root.removeEventListener('resize',resize);current=null;}});
 }
 root.EduvizeDocumentsLayout=Object.freeze({create,catalog});
})(window);
