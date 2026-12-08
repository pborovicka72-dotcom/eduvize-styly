/* Shared animated Eduvize identity for ordinary output pages; administration retains its application logo. */
(function(root){
 'use strict';
 const source=new URL('assets/eduvize-logo-compact-animated.svg?v=1',document.currentScript.src).href;
 function logo(){const image=document.createElement('img');image.src=source;image.alt='Eduvize';image.className='edu-brand-logo';image.width=220;image.height=64;return image;}
 function mount(mode){
  const html=document.documentElement,app=html.dataset.kioskApp;
  const admin=/\/(?:config(?:\.html)?|editor\.html|aplikace\.html)\/?$/.test(location.pathname)||(!app&&!!document.querySelector('.edu-admin-page'));
  if(admin)return;
  if(!app||app==='kiosk'||(mode||root.EduvizeOutputModes?.mode())!=='web')return;
  let header=document.querySelector('.edu-web-header,.web-header,.site-header');
  if(!header){header=document.createElement('header');document.body.prepend(header);}
  header.classList.add('edu-web-header');header.replaceChildren(logo());
  const title=document.createElement('span');title.className='edu-web-heading';
  title.textContent=html.dataset.eduOutputTitle||({menu:'Jídelníček',weather:'Počasí ČHMÚ',transport:'Jízdní řády',documents:'Dokumenty školy',news:'Aktuality školy',wisdom:'Moudrost dne',holidays:'Svátky a jmeniny'})[app]||'';header.append(title);
 }
 root.EduvizeBrand=Object.freeze({mount,source});
 function autoMount(){if(document.documentElement.dataset.kioskApp==='menu'&&document.documentElement.dataset.menuPublished==='true')return;mount();}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',autoMount,{once:true});else autoMount();
})(window);
