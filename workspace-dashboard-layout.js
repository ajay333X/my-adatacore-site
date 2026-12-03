(()=>{
  'use strict';
  const body=document.body;
  const key=body.dataset.dashboardLayoutKey;
  const toggle=document.getElementById('dashboardLayoutToggle');
  const status=document.getElementById('dashboardLayoutStatus');
  if(!key||!toggle||!status)return;
  const newClass='ac-contributor-dashboard';

  function updateLabel(){
    toggle.textContent=body.classList.contains(newClass)?'Switch to classic dashboard':'Switch to new dashboard';
  }
  function apply(classic,announce){
    body.classList.toggle(newClass,!classic);
    const overview=document.getElementById('view-overview');
    const projects=document.getElementById('acHomeProjects');
    const summary=overview?.querySelector(':scope > .quick-stats');
    if(projects&&projects.parentElement===overview){
      if(classic){
        if(overview.firstElementChild!==projects)overview.prepend(projects);
      }else if(summary&&summary.nextElementSibling!==projects){
        summary.after(projects);
      }
    }
    updateLabel();
    if(announce)status.textContent=classic?'Classic dashboard enabled.':'New dashboard enabled.';
  }

  updateLabel();
  toggle.hidden=false;
  status.hidden=false;
  toggle.addEventListener('click',()=>{
    const classic=body.classList.contains(newClass);
    try{localStorage.setItem(key,classic?'classic':'new')}catch(_){}
    apply(classic,true);
  });
  window.addEventListener('storage',e=>{
    if(e.key===key)apply(e.newValue==='classic',false);
  });
})();
