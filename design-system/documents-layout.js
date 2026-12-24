/* One physical layout and catalogue policy for the Documents preview and publication. */
(function(root){'use strict';
 function catalog(width,height,{heading=64,count=1,folder=true,mode='nsp',geometry}={}){
  const physical=geometry||root.EduvizeSegmentProfile.resolve(width,height);
  const referenceHeading=mode==='kiosk'?root.EduvizeSegmentProfile.header(physical,'nsp').title:heading;
  return root.EduvizeCatalogLayout.calculate(width,height,{heading,count,folder,mode,referenceHeading});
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
    const native=root.EduvizeNSPViewportFit.native(root.innerWidth,root.innerHeight,geometry.width,geometry.height);
    const transform=native?'none':'translateX(-50%) '+root.EduvizeNSPViewportFit.transform(root.innerWidth,root.innerHeight,geometry.width,geometry.height);
    for(const [key,value] of Object.entries({width:geometry.width+'px',height:geometry.height+'px','min-height':'0','max-width':'none',margin:'0',position:'absolute',left:native?'0':'50%',top:'0',transform,'transform-origin':'top center'}))stage.style.setProperty(key,value,'important');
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
