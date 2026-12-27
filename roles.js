// admin.html: show only what this admin's role allows
(()=>{
  const panel=document.getElementById('panel');
  const box=document.createElement('div');panel.prepend(box);
  const tools=[...panel.children].filter(e=>e.id==='f'||e.id==='list'||e.tagName==='H2');
  async function apply(){
    tools.forEach(e=>e.style.display='none');box.textContent='';
    if(panel.hidden)return;
    const {data:{session}}=await db.auth.getSession();if(!session)return;
    const {data}=await db.from('admins').select('role').eq('email',session.user.email);
    const has=r=>(data||[]).some(x=>x.role===r||x.role==='super');
    if(has('notices'))tools.forEach(e=>e.style.display='');
    if(has('publicvoice'))box.innerHTML='<p><a href="admin-dashboard.html">Public Voice dashboard ›</a></p>';
    if(!(data||[]).length)box.textContent='This account has no admin access.';
  }
  new MutationObserver(apply).observe(panel,{attributes:true,attributeFilter:['hidden']});
  apply();
})();
