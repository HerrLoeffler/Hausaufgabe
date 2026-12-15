// Reuse GradeCrew's normal guarded admin navigation. No admin data is loaded by the shortcut itself.
function focusOskar(document,getScope,actor,key){
  const win=document.defaultView;
  if(win?.location.origin!=='https://gradecrew-staging-2026.web.app'||!actor||key(getScope())!==actor)return false;
  const byId=id=>document.getElementById(id);
  const admin=byId('adminTopBtn'), overview=byId('adminTabOverview'), dashboard=byId('dashboardView');
  const visible=e=>e&&!e.hidden&&!e.disabled&&!e.classList.contains('hidden')&&e.getAttribute('aria-hidden')!=='true';
  if(!visible(admin)||!visible(dashboard)||!overview||!byId('adminPanelOverview')||!byId('adminView')||
    visible(byId('studentView'))||document.body.classList.contains('gcOnlinePupilMode')||new URLSearchParams(win.location.search).has('test'))return false;
  admin.click();
  const permitted=()=>actor===key(getScope())&&visible(admin)&&visible(byId('adminView'))&&!visible(byId('studentView'));
  if(!permitted())return false;
  if(overview.getAttribute('aria-selected')!=='true')overview.click();
  win.requestAnimationFrame(()=>{
    const title=byId('oskarTitle');
    if(!permitted()||!title||!visible(byId('adminPanelOverview')))return;
    title.tabIndex=-1;
    title.focus({preventScroll:true});
    title.scrollIntoView({block:'center',behavior:'instant'});
  });
  return true;
}
