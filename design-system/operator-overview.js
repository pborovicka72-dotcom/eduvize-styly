(function(root){
 'use strict';
 const auth=root.EduvizeAdminAuth,school=document.getElementById('workflow-school-overview'),operator=document.getElementById('workflow-operator-overview');
 if(!school||!operator)return;
 const stats=document.getElementById('operator-overview-stats'),status=document.getElementById('operator-overview-status');
 let generation=0,loadedToken='',resolved=false;
 function card(title,value,description,href){
  const article=document.createElement('article'),heading=document.createElement('h2'),number=document.createElement('strong'),hint=document.createElement('p'),link=document.createElement('a');
  article.className='workflow-panel';heading.textContent=title;number.textContent=String(value);number.style.cssText='display:block;font-size:2.3rem;line-height:1.2;margin:12px 0;color:var(--edu-admin-primary)';hint.textContent=description;link.href=href;link.textContent='Otevřít →';article.append(heading,number,hint,link);return article;
 }
 async function update(){
  const state=auth?.status(),cached=!resolved&&!state?.connected?auth?.cachedStatus():null,display=state?.connected?state:cached;
  const allowed=!!(display&&!display.schoolId&&display.scopes?.includes('styles'));
  school.hidden=allowed;operator.hidden=!allowed;
  const token=allowed?auth.getToken('styles'):'';
  if(allowed&&!token)return;
  if(!allowed){++generation;loadedToken='';stats.replaceChildren();return;}
  if(location.hash&&location.hash!=='#prehled')return;
  if(token===loadedToken)return;loadedToken=token;const request=++generation;
  status.textContent='Načítám provozní přehled…';
  try{
   const paths=['/api/operator/schools','/api/operator/licenses'];
   const responses=await Promise.all(paths.map(path=>fetch(location.origin+path,{headers:{Authorization:'Bearer '+token},cache:'no-store',redirect:'error',signal:AbortSignal.timeout(30000)})));
   if(responses.some(response=>!response.ok))throw Error('Provozní přehled se nepodařilo načíst.');
   const [schools,licenses]=await Promise.all(responses.map(response=>response.json()));
   if(request!==generation||token!==auth.getToken('styles'))return;
   const schoolItems=schools.items||[],licenseItems=licenses.items||[];
   stats.replaceChildren(
    card('Školy',schoolItems.length,'Účty škol v registru.','#skoly'),
    card('Licence',licenseItems.length,'Vydané a aktivní licence.','#licence'),
    card('Čeká na aktivaci',licenseItems.filter(item=>item.status==='issued').length,'Licence s dosud nepoužitým kódem.','#licence'),
    card('Vyžaduje pozornost',licenseItems.filter(item=>['expiring','grace','expired'].includes(item.status)).length,'Licence před koncem platnosti nebo po něm.','#licence')
   );
   status.textContent='Přehled je aktuální.';
  }catch(error){if(request===generation){loadedToken='';status.textContent=error.message;}}
 }
 root.addEventListener('eduvize-admin-auth-change',update);
 root.addEventListener('hashchange',()=>{if(location.hash==='#prehled')loadedToken='',update();});
 Promise.resolve(auth?.ready).then(()=>{resolved=true;update()},()=>{resolved=true;update()});update();
})(window);
