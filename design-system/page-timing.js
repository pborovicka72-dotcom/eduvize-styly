/* Operator-wide first-page delay shared with the kiosk player. */
(function(root){
 root.EduvizePageTiming||(root.EduvizePageTiming=(()=>{let extra=5,configured=false,loading=null;const used=new Set(),usedHosts=new WeakSet();const visible=()=>{try{const frame=root.frameElement;return !frame?.classList?.contains('kiosk-cached-frame')||frame.classList.contains('is-active');}catch{return true;}};const set=value=>{if(Number.isInteger(value)&&value>=0&&value<=120){extra=value;configured=true;}};const load=()=>configured?Promise.resolve():loading||(loading=root.fetch('/api/public/v1/outputs/00000000000000000000000000000000/theme',{cache:'no-store',credentials:'same-origin'}).then(r=>r.ok?r.json():null).then(v=>set(v?.firstPageExtraSeconds)).catch(()=>{}));function firstInterval(callback,ms,key){
  let timeout=0,interval=0,observer=null,stopped=false,started=false,first=true;
  let frame=null;
  try{frame=root.frameElement;}catch{}
  const cachedFrame=frame?.classList?.contains('kiosk-cached-frame')?frame:null;
  const clear=()=>{root.clearTimeout(timeout);root.clearInterval(interval);timeout=interval=0;};
  function start(){
   if(stopped||!visible())return;
   if(!started){
    started=true;
    if(key){const hosts=typeof key==='object'?usedHosts:used;if(hosts.has(key))first=false;else hosts.add(key);}
   }
   clear();
   timeout=root.setTimeout(()=>{
    timeout=0;
    if(stopped||!visible())return;
    callback();
    if(!stopped)interval=root.setInterval(()=>{if(visible())callback();},ms);
   },ms+(first?extra:0)*1000);
   first=false;
  }
  load().then(()=>{
   if(stopped)return;
   if(cachedFrame){
    observer=new MutationObserver(()=>{if(visible()){if(!timeout&&!interval)start();}else clear();});
    observer.observe(cachedFrame,{attributes:true,attributeFilter:['class']});
   }
   start();
  });
  return()=>{stopped=true;observer?.disconnect();clear();};
 }return Object.freeze({load,set,extra:()=>extra,visible,firstInterval});})());
})(window);
