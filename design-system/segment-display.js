/* One segment viewport for every app. No template dimensions are duplicated here. */
(function(root){
 if(new URLSearchParams(root.location.search).has('edu-output'))return; // v1 publication owns context and lifecycle.
 'use strict';
 const p=new URLSearchParams(location.search);
 if(root.EduvizeOutputModes.mode()!=='nsp'||p.get('ev_inner')==='1')return;
 if(!['segment_style','segment_block','orientation','style','block'].some(key=>p.has(key)))return;
 const orientation=p.get('segment_orientation')||p.get('orientation')||'landscape';
 const style=Number(p.get('segment_style')||p.get('style')||(p.get('layout')!=='signage'?p.get('layout'):1)||1);
 const block=Number(p.get('segment_block')||p.get('block')||1);
 const rect=root.EduvizeNSPLayouts.layouts[orientation]?.[style]?.[block-1];if(!rect)return;
 if(document.documentElement.dataset.kioskApp==='gallery'&&root.EduvizeGallery?.segmentAllowed&&!root.EduvizeGallery.segmentAllowed(...rect,orientation,style,block))return;
 if(document.getElementById('edu-segment-host'))return;
 // The segment owns its layout dependency; apps need only include this script.
 const stylesheet=document.createElement('link');
 stylesheet.rel='stylesheet';
 stylesheet.href=new URL('segment-display.css?v=71d22a46bba8006dd932',document.currentScript.src).href;
 stylesheet.addEventListener('load',mount,{once:true});
 document.head.append(stylesheet);
 function mount(){
 if(document.getElementById('edu-segment-host'))return;
 const host=document.createElement('div');host.id='edu-segment-host';
 const frame=document.createElement('iframe'),u=new URL(location.href);u.searchParams.set('ev_inner','1');u.searchParams.set('segment_orientation',orientation);u.searchParams.set('segment_style',style);u.searchParams.set('segment_block',block);
 frame.src=u.href;frame.title='Eduvize – vybraný segment';frame.allow='autoplay; fullscreen';frame.allowFullscreen=true;frame.style.width=rect[0]+'px';frame.style.height=rect[1]+'px';
 host.append(frame);document.body.classList.add('edu-segment-wrapper');document.body.append(host);
 function fit(){const native=root.EduvizeNSPViewportFit.native(innerWidth,innerHeight,rect[0],rect[1]);frame.style.left=native?'0':'50%';frame.style.top=native?'0':'50%';frame.style.transform=native?'none':'translate(-50%,-50%) scale('+root.EduvizeNSPViewportFit.scale(innerWidth,innerHeight,rect[0],rect[1])+')';}
 root.addEventListener('resize',fit);fit();
 }
})(window);
