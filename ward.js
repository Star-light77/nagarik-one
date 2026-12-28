// Public Voice: ward-based views, four section tabs and admin delete
(()=>{
const admin=location.pathname.includes('admin-'),KEY=admin?'pvAdminWard':'pvWard';
const get=()=>{try{return localStorage.getItem(KEY)||''}catch(e){return''}};
const set=v=>{try{localStorage.setItem(KEY,v)}catch(e){}};
const num=v=>(String(v||'').match(/\d+/)||[''])[0];
const W=get(),mine=x=>admin&&!W?true:!!W&&num(x&&x.ward)===W;
const T=(en,ne)=>document.documentElement.lang==='ne'?ne:en;
// show only this ward's records
for(const n of ['getAllComplaints','getAllMunicipalProjects','getAllSuggestions']){
  const f=window[n];if(f)window[n]=async(...a)=>(await f(...a)).filter(mine);
}
const votes=window.getAllPriorityPollVotes,projects=window.getAllMunicipalProjects;
window.getAllPriorityPollVotes=async()=>{const ids=(await projects()).map(p=>p.id);return (await votes()).filter(v=>ids.includes(v.projectId))};
// stamp new records with the chosen ward
if(!admin)for(const n of ['saveComplaint','addSuggestion']){const f=window[n];if(f)window[n]=x=>f({...x,ward:W})}
async function remove(store,id){
  const db=await openComplaintDatabase();
  await new Promise((ok,no)=>{const t=db.transaction(store,'readwrite');t.objectStore(store).delete(id);t.oncomplete=ok;t.onerror=no});
}
window.addDelete=(card,type,item,index)=>{
  const b=document.createElement('button');b.type='button';b.className='pv-del';
  b.textContent=type==='poll'?'Delete poll votes':'Delete';
  b.onclick=async()=>{
    if(!await siteConfirm('Delete this item? This cannot be undone.'))return;
    try{
      if(type==='complaint')await remove(STORE_NAME,item.id);
      if(type==='suggestion')await deleteSuggestion(item.id);
      if(type==='project'||type==='poll'){
        for(const v of await votes())if(v.projectId===item.id)await remove(POLL_VOTE_STORE,v.id);
        if(type==='project')await deleteMunicipalProject(item.id);
      }
      if(type==='report'){item.contentReports.splice(index,1);await updateComplaint(item)}
      location.reload();
    }catch(e){alert('Could not delete.')}
  };
  card.append(b);
};
const wards=Array.from({length:32},(_,i)=>String(i+1));
const css=document.createElement('style');
css.textContent=`main button,.complaint-card button,.admin-project-card button,.admin-suggestion-card button{border-radius:8px;border:0;padding:10px 18px;margin:6px 6px 0 0;cursor:pointer}
main .pv-del{background:#c8102e!important;color:#fff}
.pv-bar{max-width:900px;margin:16px auto;padding:0 16px}.pv-bar select{width:100%;padding:12px;border-radius:8px;font:inherit}
.pv-tabs{display:grid;grid-template-columns:1fr 1fr;gap:6px;background:#e6ebf5;padding:6px;border-radius:14px;margin-top:10px}
@media(min-width:700px){.pv-tabs{grid-template-columns:repeat(4,1fr)}}
.pv-tabs button,.pv-wards button{font:600 .9rem inherit;border:0;border-radius:10px;padding:13px 6px;background:#fff;color:#0b2a5b;cursor:pointer}
.pv-tabs button[aria-pressed=true]{background:#0b2a5b;color:#fff}
.pv-wards{display:grid;grid-template-columns:repeat(auto-fill,minmax(90px,1fr));gap:8px;margin-top:12px}.pv-wards button{border:1px solid #b9c3d6}
#publicVoiceMenu{display:none!important}`;
document.head.append(css);
function el(tag,cls,parent,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;parent.append(e);return e}
function adminUI(){
  const bar=el('div','pv-bar',document.body),s=el('select','',bar);document.getElementById('bar')?.after(bar);
  s.add(new Option(T('All wards','सबै वडा'),''));wards.forEach(w=>s.add(new Option(T('Ward ','वडा ')+w,w)));
  s.value=W;s.onchange=()=>{set(s.value);location.reload()};
}
async function publicUI(){
  const sections=[...document.querySelectorAll('.content-section')];
  const bar=document.createElement('div');bar.className='pv-bar';sections[0].before(bar);
  let db,user;
  try{db=supabase.createClient(SUPABASE_URL,SUPABASE_KEY);user=(await db.auth.getSession()).data.session?.user}catch(e){}
  const locked=num(user?.user_metadata?.ward);
  if(locked&&locked!==W){set(locked);return location.reload()}
  const hide=()=>sections.forEach(s=>s.style.display='none');
  function chooser(){
    hide();bar.textContent='';
    el('h2','',bar,T('Choose your ward','आफ्नो वडा छान्नुहोस्'));
    if(user)el('p','',bar,T('Your account stays linked to this ward.','तपाईंको खाता यही वडासँग जोडिन्छ।'));
    const g=el('div','pv-wards',bar);
    wards.forEach(w=>el('button','',g,T('Ward ','वडा ')+w).onclick=async()=>{
      if(user){const r=await db.auth.updateUser({data:{ward:w}});if(r.error)return alert(r.error.message)}
      set(w);location.reload();
    });
  }
  if(!W||(user&&!locked))return chooser();
  el('h2','',bar,T('Ward ','वडा ')+W);
  if(!locked){const c=el('button','pv-del',bar,T('Change ward','वडा बदल्नुहोस्'));c.type='button';c.onclick=chooser}
  const tabs=el('div','pv-tabs',bar),names=[['complaints','Complaints & Reports','गुनासो र रिपोर्ट'],['work-progress','Work Progress & Public Review','कार्य प्रगति र जनसमीक्षा'],['priority-poll','Citizen Priority Poll','नागरिक प्राथमिकता मतदान'],['suggestions','Suggestions & Ideas','सुझाव र विचार']];
  const open=id=>{sections.forEach(s=>s.style.display=s.id===id?'block':'none');[...tabs.children].forEach(b=>b.setAttribute('aria-pressed',b.dataset.id===id))};
  names.forEach(([id,en,ne])=>{const b=el('button','',tabs,T(en,ne));b.type='button';b.dataset.id=id;b.onclick=()=>open(id)});
  open(location.hash.slice(1)&&document.getElementById(location.hash.slice(1))?location.hash.slice(1):'complaints');
  // the ward is already chosen, so fill and hide the form's ward box
  document.querySelectorAll('#complaints select').forEach(s=>{
    const o=[...s.options].find(o=>num(o.textContent)===W);if(!o||s.options.length<30)return;
    const fill=()=>{s.value=o.value};fill();s.style.display='none';
    if(s.id)document.querySelector(`label[for="${s.id}"]`)?.style.setProperty('display','none');
    s.form?.addEventListener('reset',()=>setTimeout(fill));
  });
}
addEventListener('DOMContentLoaded',admin?adminUI:publicUI);
})();
