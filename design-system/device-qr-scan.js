/* Scan the pairing QR shown by an Android screen into the account form. */
(function(root){
 'use strict';
 const host=document.getElementById('android-devices');
 if(!host||location.origin!=='https://test.skola.eduvize.cz')return;
 const $=id=>document.getElementById(id),button=$('device-scan-screen'),panel=$('device-scan-view'),video=$('device-scan-video'),canvas=$('device-scan-canvas'),form=$('device-pair-form');
 let stream=null,active=false,serial=0,decoderPromise=null,timer=null;
 const parse=value=>{
  const match=/^eduvize-test:pair:([A-F0-9]{12}):([a-f0-9]{64})$/.exec(value);
  return match?{code:match[1],fingerprint:match[2]}:null;
 };
 function stop(){serial++;active=false;clearTimeout(timer);timer=null;if(stream)stream.getTracks().forEach(track=>track.stop());stream=null;video.pause();video.srcObject=null;panel.hidden=true;}
 function decoder(){
  if(root.jsQR)return Promise.resolve(root.jsQR);
  if(!decoderPromise)decoderPromise=new Promise((resolve,reject)=>{
   const script=document.createElement('script');script.src='/eduvize-kiosek/qr-reader.js';
   script.onload=()=>root.jsQR?resolve(root.jsQR):reject(Error('Čtečka QR se nenačetla.'));
   script.onerror=()=>reject(Error('Čtečka QR se nenačetla.'));
   document.head.append(script);
  }).catch(error=>{decoderPromise=null;throw error;});
  return decoderPromise;
 }
 function status(message){$('device-scan-status').textContent=message;}
 button.addEventListener('click',async()=>{
  if(active||host.hidden||$('device-code').disabled)return;
  if(!$('device-screen').value||!$('device-output').value.trim()){status('Nejprve vyberte místo a zveřejněný kiosek.');return;}
  if(!navigator.mediaDevices?.getUserMedia){status('Kamera není v tomto prohlížeči dostupná.');return;}
  const run=++serial;active=true;panel.hidden=false;status('Spouštím kameru…');
  try{
   const acquired=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false});
   if(!active||run!==serial){acquired.getTracks().forEach(track=>track.stop());return;}
   stream=acquired;const read=await decoder();if(!active||run!==serial)return;
   video.srcObject=stream;await video.play();if(!active||run!==serial)return;
   status('Namiřte kameru na QR kód na obrazovce Android.');
   const frame=()=>{
    if(!active||run!==serial)return;
    if(host.hidden||$('device-code').disabled){stop();return;}
    if(video.readyState>=2&&video.videoWidth){
     const scale=Math.min(1,960/video.videoWidth);canvas.width=Math.round(video.videoWidth*scale);canvas.height=Math.round(video.videoHeight*scale);
     const context=canvas.getContext('2d',{willReadFrequently:true});context.drawImage(video,0,0,canvas.width,canvas.height);
     const pixels=context.getImageData(0,0,canvas.width,canvas.height);const found=read(pixels.data,pixels.width,pixels.height,{inversionAttempts:'dontInvert'});
     if(found){const pairing=parse(found.data);if(pairing){$('device-code').value=pairing.code;$('device-fingerprint').value=pairing.fingerprint;stop();status('QR načten. Přiřazuji kiosek k obrazovce…');form.requestSubmit();return;}status('Toto není párovací QR kód Android obrazovky Eduvize.');}
    }
    timer=setTimeout(frame,180);
   };frame();
  }catch(error){if(run!==serial)return;stop();status(error.name==='NotAllowedError'?'Povolte přístup ke kameře v prohlížeči.':error.message||'Kameru se nepodařilo spustit.');}
 });
 $('device-scan-stop').addEventListener('click',stop);
 root.addEventListener('pagehide',stop);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
 root.addEventListener('eduvize-admin-auth-change',()=>{if(!root.EduvizeLicensing?.auth.status().connected)stop();});
})(window);
