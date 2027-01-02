// admin.html: show only what this admin's role allows
(()=>{
  const panel=document.getElementById('panel');
  const voice=panel.querySelector('a[href="admin-dashboard.html"]');
  const box=document.createElement('div');box.style.gridColumn='1/-1';panel.prepend(box);
  const tools=[...panel.children].filter(e=>e.id==='side'||e.id==='content');
  async function apply(){
    tools.forEach(e=>e.style.display='none');box.textContent='';box.hidden=true;
    if(voice)voice.hidden=true;
    if(panel.hidden)return;
    const {data:{session}}=await db.auth.getSession();if(!session)return;
    const {data}=await db.from('admins').select('role').eq('email',session.user.email);
    const has=r=>(data||[]).some(x=>x.role===r||x.role==='super');
    // Super admins use the public homepage as their landing page.
    if((data||[]).some(x=>x.role==='super')){tools.forEach(e=>e.style.display='');if(voice)voice.hidden=false;return}
    if(has('notices'))tools.forEach(e=>e.style.display='');
    if(has('publicvoice'))return location.replace('admin-dashboard.html');
    if(has('opportunity')&&!has('notices'))return location.replace('admin-opportunity.html');
    if(has('health')&&!has('notices'))return location.replace('admin-health.html');
    if(has('flood')&&!has('notices'))return location.replace('admin-flood.html');
    if((data||[]).length&&!has('notices'))box.textContent=(localStorage.getItem('lang')==='ne'?'तपाईंको विभागको ड्यासबोर्ड अझै बनेको छैन।':'The dashboard for your department is not built yet.');
    if(!(data||[]).length)box.textContent=(localStorage.getItem('lang')==='ne'?'यो खातालाई प्रशासक पहुँच छैन।':'This account has no admin access.');
    box.hidden=!box.textContent;
  }
  new MutationObserver(apply).observe(panel,{attributes:true,attributeFilter:['hidden']});
  apply();
})();
