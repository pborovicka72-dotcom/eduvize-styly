/* Canonical Newline Signage Pro geometry */
/* Cover matching segment shapes at any display scale; contain previews with another shape. */
window.EduvizeNSPViewportFit=Object.freeze({
 native(viewWidth,viewHeight,width,height){
  if(![viewWidth,viewHeight,width,height].every(value=>Number.isFinite(value)&&value>0))throw Error('Neplatná geometrie segmentu.');
  return viewWidth===width&&viewHeight===height;
 },
 scale(viewWidth,viewHeight,width,height){
  if(![viewWidth,viewHeight,width,height].every(value=>Number.isFinite(value)&&value>0))throw Error('Neplatná geometrie segmentu.');
  const widthScale=viewWidth/width,heightScale=viewHeight/height;
  const sameShape=Math.abs(widthScale-heightScale)/Math.max(widthScale,heightScale)<=0.01;
  return sameShape?Math.max(widthScale,heightScale):Math.min(widthScale,heightScale);
 },
 transform(viewWidth,viewHeight,width,height){
  return this.native(viewWidth,viewHeight,width,height)?'none':'scale('+this.scale(viewWidth,viewHeight,width,height)+')';
 },
 placement(viewWidth,viewHeight,width,height){
  const scale=this.scale(viewWidth,viewHeight,width,height);
  return Object.freeze({
   left:(viewWidth-width*scale)/2,
   top:(viewHeight-height*scale)/2,
   transform:this.native(viewWidth,viewHeight,width,height)?'none':'scale('+scale+')',
   transformOrigin:'top left'
  });
 }
});
/* Canonical Newline Signage Pro geometry */
window.EduvizeNSPLayouts=Object.freeze({interactionAllowed(w,h,app,mode='nsp'){if(mode!=='nsp'||app==='holidays'||app==='menu')return true;if(!(Number.isFinite(w)&&Number.isFinite(h)&&w>0&&h>0))return false;return Math.min(w,h)>=720&&!(w<=1280&&h>=1600)},contentAllowed(w,h,orientation,style,block){style=Number(style);block=Number(block);if(!this.layouts?.[orientation]?.[style]?.[block-1])return false;if(orientation==='landscape'&&style===6&&block===3)return false;if(orientation==='landscape'&&block===1&&[3,6].includes(style))return true;const shortSide=Math.min(w,h),longSide=Math.max(w,h);return !(shortSide<=1080&&longSide/shortSide>=1.9)},kioskAllowed(w,h,orientation,style,block){style=Number(style);block=Number(block);if(orientation==='portrait'&&[3,4].includes(style)&&block===2)return false;if(orientation==='landscape'&&([5,7].includes(style)||(style===2&&block===1)))return false;if(style===1)return true;const ratio=w/h;return w>=1200&&h>=1000&&w*h>=1900000&&ratio>=.55&&ratio<=2.65},layouts:{"landscape":{"1":[[3840,2160]],"2":[[1200,2160],[2640,1480],[2640,680]],"3":[[960,2160],[2880,2160]],"4":[[1680,1080],[2160,2160],[1680,1080]],"5":[[1920,1080],[1920,1080],[1920,1080],[1920,1080]],"6":[[872,1672],[2968,1672],[872,488],[2968,488]],"7":[[1280,2160],[1280,2160],[1280,2160]],"8":[[3840,1672],[3840,488]]},"portrait":{"1":[[2160,3840]],"2":[[2160,960],[2160,2880]],"3":[[2160,560],[2160,1216],[1080,2064],[1080,2064]],"4":[[2160,560],[2160,1390],[2160,1890]],"5":[[1080,1920],[1080,1920],[1080,1920],[1080,1920]]}},positions:{"landscape":{"1":[[0,0]],"2":[[0,0],[1200,0],[1200,1480]],"3":[[0,0],[960,0]],"4":[[0,0],[1680,0],[0,1080]],"5":[[0,0],[1920,0],[0,1080],[1920,1080]],"6":[[0,0],[872,0],[0,1672],[872,1672]],"7":[[0,0],[1280,0],[2560,0]],"8":[[0,0],[0,1672]]},"portrait":{"1":[[0,0]],"2":[[0,0],[0,960]],"3":[[0,0],[0,560],[0,1776],[1080,1776]],"4":[[0,0],[0,560],[0,1950]],"5":[[0,0],[1080,0],[0,1920],[1080,1920]]}}});
