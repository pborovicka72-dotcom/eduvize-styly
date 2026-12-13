/* Physical preview resolution is independent of the administrator's browser size. */
(function(root){
 if(root.EduvizePreviewViewport)return;
 const mounted=new WeakMap();
 function fitGeometry(width,height,availableWidth,availableHeight){
  if(![width,height].every(n=>Number.isFinite(n)&&n>0))throw new Error('Neplatné rozlišení výstupu');
  if(![availableWidth,availableHeight].every(n=>Number.isFinite(n)&&n>0))return null;
  return Object.freeze({left:0,top:0,transformOrigin:'top left',transform:'scale('+Math.min(availableWidth/width,availableHeight/height)+')'});
 }
 function mount(frame,options={}){
  if(mounted.has(frame)){const existing=mounted.get(frame);existing.setSize(options.width||3840,options.height||2160);return existing;}
  let host=options.host;if(!host){host=document.createElement('div');frame.before(host);host.append(frame);}
  if(getComputedStyle(host).position==='static')host.style.position='relative';host.classList.add('edu-preview-viewport');frame.classList.add('edu-preview-frame');
  // Required geometry must survive missing or cached preview stylesheets.
  host.style.setProperty('overflow','hidden','important');
  for(const [name,value] of Object.entries({position:'absolute','max-width':'none','max-height':'none','min-width':'0','min-height':'0',border:'0',display:'block',margin:'0'}))frame.style.setProperty(name,value,'important');
  let width=3840,height=2160,renderWidth=width,renderHeight=height;
  function applyPlacement(placement){
   if(!placement)return;
   frame.style.setProperty('left',placement.left+'px','important');
   frame.style.setProperty('top',placement.top+'px','important');
   frame.style.setProperty('transform-origin',placement.transformOrigin,'important');
   frame.style.setProperty('transform',placement.transform,'important');
  }
  function mobilePreview(){return options.preservePhysicalResolution!==true&&root.matchMedia?.('(max-width: 1100px) and (pointer: coarse)').matches===true;}
  const guardedDocuments=new WeakSet();
  function guardDocument(doc){
   if(!doc||guardedDocuments.has(doc))return;
   guardedDocuments.add(doc);
   doc.documentElement.style.setProperty('touch-action','pan-x pan-y');
   const stopGesture=event=>{if(event.cancelable)event.preventDefault();};
   const stopMultitouch=event=>{if(event.touches.length>1&&event.cancelable)event.preventDefault();};
   doc.addEventListener('gesturestart',stopGesture,{passive:false});
   doc.addEventListener('gesturechange',stopGesture,{passive:false});
   doc.addEventListener('touchstart',stopMultitouch,{passive:false});
   doc.addEventListener('touchmove',stopMultitouch,{passive:false});
   function guardNested(child){
    if(child.dataset.eduPreviewPinchGuard)return;
    child.dataset.eduPreviewPinchGuard='1';
    child.style.setProperty('touch-action','pan-x pan-y');
    child.addEventListener('load',()=>{try{guardDocument(child.contentDocument)}catch{}});
    try{guardDocument(child.contentDocument)}catch{}
   }
   doc.querySelectorAll('iframe').forEach(guardNested);
   new MutationObserver(records=>{for(const record of records)for(const node of record.addedNodes){
    if(node.nodeType!==1)continue;
    if(node.tagName==='IFRAME')guardNested(node);
    node.querySelectorAll?.('iframe').forEach(guardNested);
   }}).observe(doc.documentElement,{childList:true,subtree:true});
  }
  function guardPreview(){if(!mobilePreview())return;try{guardDocument(frame.contentDocument)}catch{}}
  function fit(){
   if(options.scaleInsideFrame===true){
    // The application owns the physical canvas and its final scale. Scaling
    // this iframe as well changes glyph rasterization between preview and /o/.
    const availableWidth=host.clientWidth,availableHeight=host.clientHeight;
    if(availableWidth<=0||availableHeight<=0)return;
    renderWidth=availableWidth;renderHeight=availableHeight;
    frame.style.setProperty('width',availableWidth+'px','important');
    frame.style.setProperty('height',availableHeight+'px','important');
    frame.style.setProperty('left','0px','important');
    frame.style.setProperty('top','0px','important');
    frame.style.setProperty('transform','none','important');
    frame.style.removeProperty('zoom');
    return;
   }
   if(mobilePreview()){
    // Render the selected output at its aspect ratio, then reduce its paint
    // surface before scaling the whole iframe into the editor thumbnail.
    const ratio=Math.min(1,960/Math.max(width,height),Math.sqrt(600000/(width*height)));
    renderWidth=Math.max(1,Math.round(width*ratio));
    renderHeight=Math.max(1,Math.round(height*ratio));
    const placement=fitGeometry(renderWidth,renderHeight,host.clientWidth,host.clientHeight);
    frame.style.setProperty('width',renderWidth+'px','important');
    frame.style.setProperty('height',renderHeight+'px','important');
    frame.style.removeProperty('zoom');
    applyPlacement(placement);
    host.style.setProperty('touch-action','pan-x pan-y');
    frame.style.setProperty('touch-action','pan-x pan-y','important');
    guardPreview();
    return;
   }
   host.style.removeProperty('touch-action');
   frame.style.removeProperty('touch-action');
   frame.style.removeProperty('zoom');
   if(renderWidth!==width||renderHeight!==height){
    renderWidth=width;renderHeight=height;
    frame.style.setProperty('width',width+'px','important');
    frame.style.setProperty('height',height+'px','important');
   }
   const placement=fitGeometry(renderWidth,renderHeight,host.clientWidth,host.clientHeight);
   applyPlacement(placement);
  }
  function setSize(w,h){
   if(!(Number.isFinite(w)&&Number.isFinite(h)&&w>0&&h>0))throw new Error('Neplatné rozlišení náhledu');
   width=w;height=h;
   renderWidth=w;renderHeight=h;
   frame.style.setProperty('width',renderWidth+'px','important');frame.style.setProperty('height',renderHeight+'px','important');
   if(options.aspect!==false)host.style.setProperty('aspect-ratio',w+' / '+h,'important');
   host.dataset.previewResolution=w+' × '+h;frame.setAttribute('data-preview-width',String(w));frame.setAttribute('data-preview-height',String(h));fit();
  }
  const observer=new ResizeObserver(fit);observer.observe(host);frame.addEventListener('load',fit);frame.addEventListener('load',guardPreview);
  const api={setSize,fit,getSize:()=>({width,height}),destroy(){observer.disconnect();frame.removeEventListener('load',fit);frame.removeEventListener('load',guardPreview);mounted.delete(frame);}};mounted.set(frame,api);setSize(options.width||3840,options.height||2160);return api;
 }
 root.EduvizePreviewViewport=Object.freeze({fitGeometry,mount,unmount:frame=>mounted.get(frame)?.destroy()});
})(window);
