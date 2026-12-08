(() => {
  const page = document.querySelector('[data-portal-role="supervisor"]');
  if (!page) return;

  let controller = null;
  let currentUserId = null;

  document.addEventListener('busho:authenticated', event => {
    const profile = event.detail?.profile;
    if (!profile?.id || !['supervisor','district_admin','state_admin'].includes(profile.role)) return;
    currentUserId = profile.id;
    controller?.stop();
    const clientFactory = window.BUSHO_SUPABASE_CLIENT;
    const config = window.BUSHO_SUPABASE_CONFIG;
    if (!clientFactory || !config) {
      const inbox = document.querySelector('[data-module="reports"]');
      if (inbox) inbox.innerHTML = '<p class="portal-login-error">Secure data access is not configured. Contact the BUSHO administrator.</p>';
      return;
    }
    try {
      const client = window.BUSHO_AUTH_CLIENT || clientFactory.createClient(config);
      controller = window.BUSHO_SUPERVISOR_OPERATIONS.createController({
        client,
        document,
        role: profile.role,
        profile
      });
      window.BUSHO_SUPERVISOR_OPERATIONS_CONTROLLER=controller;
      const activeController=controller;
      activeController.start({deferLoad:true});
      window.setTimeout(()=>{
        if(controller!==activeController)return;
        Promise.allSettled([
          activeController.load(),
          profile.role==='supervisor'&&typeof client.listMyFacilityAssignments==='function'?client.listMyFacilityAssignments():Promise.resolve([]),
          profile.role==='supervisor'&&typeof client.listVerifiedFacilityLinks==='function'?client.listVerifiedFacilityLinks():Promise.resolve([])
        ]).then(results=>{
          const controllerLoad=results[0];
          if(controllerLoad.status==='rejected'){
            const cause=controllerLoad.reason;
            const overview=document.querySelector('[data-module="overview"]');
            if(overview)overview.innerHTML='<div class="module-heading"><div><p class="section-kicker">SUPERVISOR WORKSPACE</p><h2>Workspace could not finish loading</h2><p class="portal-login-error" role="alert">'+window.BUSHO_SUPERVISOR_OPERATIONS.escapeHtml(cause?.message||'Please refresh and try again.')+'</p><button type="button" class="btn btn-primary" id="supervisor-retry-load">Retry loading</button></div></div>';
            document.getElementById('supervisor-retry-load')?.addEventListener('click',()=>activeController.load());
            return;
          }
          if(profile.role!=='supervisor')return;
          const assignments=results[1].status==='fulfilled'?results[1].value:[];
          const links=results[2].status==='fulfilled'?results[2].value:[];
          const phcAssignments=(Array.isArray(assignments)?assignments:[])
            .filter(row=>row.assignment_role==='supervisor'&&row.facilities?.facility_type==='phc');
          const uniquePHCs=[...new Map(phcAssignments.map(row=>[row.facility_id,row.facilities])).values()];
          const relevantLinks=(Array.isArray(links)?links:[]).filter(link=>
            link.relationship_type==='shc_reports_to_phc'&&link.verification_status==='verified'&&
            uniquePHCs.some(phc=>phc.id===link.phc_facility_id)
          );
          if(uniquePHCs.length===1){
            const phc=uniquePHCs[0];
            document.dispatchEvent(new CustomEvent('busho:supervisor-facility-context',{detail:{
              facility:{id:phc.id,name:phc.name,district:phc.district,facility_type:'phc'},
              linkedSHCs:[...new Map(relevantLinks.map(link=>[link.shc_facility_id,link.shc?.name]).filter(([,name])=>Boolean(name))).values()]
            }}));
          }else{
            document.dispatchEvent(new CustomEvent('busho:supervisor-facility-context',{detail:{
              facility:{name:'PHC assignment not resolved',facility_type:'unresolved'},linkedSHCs:[]
            }}));
          }
        });},0);
    } catch (cause) {
      const inbox = document.querySelector('[data-module="reports"]');
      if (inbox) inbox.innerHTML = '<p class="portal-login-error">' + window.BUSHO_SUPERVISOR_OPERATIONS.escapeHtml(cause.message) + '</p>';
    }
  });

  document.addEventListener('busho:unauthenticated', () => {
    currentUserId = null;
    controller?.stop();
    controller = null;
    window.BUSHO_SUPERVISOR_OPERATIONS_CONTROLLER = null;
  });
})();
