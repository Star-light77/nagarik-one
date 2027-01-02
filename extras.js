// NAGARIK ONE extras: text size, share, install, offline, photo shrinking, nearest places, My Activity link
(()=>{
const page=location.pathname.split('/').pop()||'index.html';
const T=(en,np)=>localStorage.getItem('lang')==='ne'?np:en;
const make=(tag,text,parent,cls)=>{const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;parent?.append(e);return e};
const button=(text,parent,fn)=>{const b=make('button',text,parent,'x-btn');b.type='button';b.onclick=fn;return b};

// shrink photos before upload (videos, GIFs and small files stay as they are)
window.shrink=async file=>{
  if(!/^image\/(jpe?g|png|webp)$/.test(file.type)||file.size<3e5)return file;
  try{
    const img=await createImageBitmap(file),k=Math.min(1,1600/Math.max(img.width,img.height));
    const c=make('canvas');c.width=img.width*k;c.height=img.height*k;
    const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(img,0,0,c.width,c.height);
    const blob=await new Promise(r=>c.toBlob(r,'image/jpeg',.8));
    return blob&&blob.size<file.size?new File([blob],file.name.replace(/\.\w+$/,'')+'.jpg',{type:'image/jpeg'}):file;
  }catch(e){return file}
};

// install as an app + offline
const head=(tag,attrs)=>document.head.append(Object.assign(document.createElement(tag),attrs));
head('link',{rel:'manifest',href:'manifest.webmanifest'});
head('link',{rel:'apple-touch-icon',href:'app-192.png'});
document.querySelectorAll('link[rel~="icon"]').forEach(l=>l.remove());
head('link',{rel:'icon',type:'image/png',href:'app-192.png'});
head('meta',{name:'theme-color',content:'#0b2a5b'});
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
let installEvent;
addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvent=e;installButton()});
function installButton(){
  const box=document.querySelector('#bar .acts');
  if(!installEvent||!box||document.getElementById('x-install'))return;
  button(T('Install app','एप राख्नुहोस्'),box,async e=>{installEvent.prompt();e.target.remove();installEvent=null}).id='x-install';
}

function share(title,url){
  if(navigator.share)return navigator.share({title,text:title,url}).catch(()=>{});
  const text=encodeURIComponent(title+' '+url),old=document.getElementById('x-share');old?.remove();
  const box=make('div','',document.body);box.id='x-share';
  [['WhatsApp','https://wa.me/?text='],['Viber','viber://forward?text=']].forEach(([n,u])=>{const a=make('a',n,box);a.href=u+text;a.target='_blank'});
  button(T('Copy link','लिङ्क कपी'),box,()=>navigator.clipboard.writeText(url).then(()=>box.remove()));
  button('✕',box,()=>box.remove());
}
function addShare(){
  const sel=page==='notices.html'?'.notice-content':page==='opportunity.html'?'#list>article':null;
  if(sel)document.querySelectorAll(sel).forEach(card=>{
    if(card.querySelector('.x-share'))return;
    const title=(card.closest('details')?.querySelector('summary h2,summary h3,.notice-title,summary')||card.querySelector('h3')).textContent.trim();
    button(T('Share','सेयर गर्नुहोस्'),card,()=>share(title,card.querySelector('a.original-link')?.href||location.href.split('#')[0])).classList.add('x-share');
  });
}

// Place Finder: list the closest places from the layers shown on the map
function nearestPlaces(){
  if(typeof layers==='undefined'||document.getElementById('x-near'))return;
  const wrap=make('div','',document.body);wrap.id='x-near';
  const list=make('ol');
  button(T('Nearest to me','मेरो नजिक'),wrap,()=>{
    if(!userPos){startGPS();list.textContent=T('Allow location, then tap again.','स्थान अनुमति दिएर फेरि थिच्नुहोस्।');return}
    const found=Object.values(layers).filter(l=>map.hasLayer(l)).flatMap(l=>l.getLayers())
      .filter(m=>m.getLatLng).map(m=>[map.distance(userPos,m.getLatLng()),m]).sort((a,b)=>a[0]-b[0]).slice(0,8);
    list.textContent=found.length?'':T('Choose a category first.','पहिले प्रकार छान्नुहोस्।');
    found.forEach(([d,m])=>{
      const c=m.getPopup()?.getContent(),name=c?.querySelector?.('b')?.textContent||'';
      button(name+' — '+(d<1000?Math.round(d)+' m':(d/1000).toFixed(1)+' km'),make('li','',list),()=>{list.textContent='';map.setView(m.getLatLng(),17);m.openPopup()});
    });
  });
  wrap.append(list);
}

function start(){
  const css=make('style','',document.head);
  css.textContent=`.x-btn{cursor:pointer;width:auto;margin:6px 6px 0 0;padding:7px 12px;border:1px solid #173e78;border-radius:8px;background:#fff;color:#173e78;font:600 14px sans-serif}
#x-share{position:fixed;left:50%;bottom:90px;transform:translateX(-50%);z-index:2000;display:flex;gap:10px;align-items:center;padding:10px 14px;background:#fff;border:1px solid #173e78;border-radius:10px;white-space:nowrap}
#x-near{position:fixed;right:10px;bottom:24px;z-index:1200;max-width:min(320px,90vw);max-height:60vh;overflow:auto;text-align:right}
#x-near ol{margin:6px 0 0;padding:0;list-style:none;background:#fff;text-align:left}#x-near li .x-btn{width:100%;text-align:left}`;
  const acts=document.querySelector('#bar .acts'),prefs=document.getElementById('prefs');
  if(prefs&&!page.startsWith('place-finder')){
    let size=+localStorage.getItem('size')||1;
    const apply=step=>{size=Math.min(1.4,Math.max(.9,+(size+step).toFixed(1)));localStorage.setItem('size',size);document.querySelectorAll('main').forEach(m=>m.style.zoom=size)};
    [['A−',-.1],['A+',.1]].forEach(([t,s])=>{const b=make('button',t,prefs);b.type='button';b.onclick=()=>apply(s)});
    apply(0);
  }
  const loggedIn=Object.keys(localStorage).some(k=>/^sb-.*-auth-token$/.test(k));
  if(acts&&loggedIn&&!page.startsWith('admin')&&page!=='my-activity.html')make('a',T('My Activity','मेरो गतिविधि'),acts).href='my-activity.html';
  // roomier header: language, theme and text size on the top line, page links below
  const gov=document.querySelector('#bar .gov');
  if(gov&&prefs){
    const top=make('div','',null,'x-top');gov.before(top);top.append(gov,prefs);
    make('style',`#bar .x-top{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;padding-bottom:10px;margin-bottom:12px;border-bottom:1px solid rgba(255,255,255,.18)}
#bar .x-top #prefs{margin:0 0 0 auto;padding:0;gap:8px;flex-wrap:wrap}
#bar .x-top #prefs button{padding:5px 12px!important;font-size:13px!important}
#bar .row{row-gap:14px}
#bar .acts{display:flex;flex-wrap:wrap;gap:12px;align-items:center}
#bar .prototype-label{margin-top:12px}`,document.head);
  }
  // logo beside the page title
  const title=document.querySelector('#bar .title');
  if(title){
    const logo=make('img');logo.src='app-192.png';logo.alt='Nagarik One';
    logo.style.cssText='width:52px;height:52px;border-radius:10px;background:#fff;margin-right:12px;vertical-align:middle;flex:none';
    title.prepend(logo);
  }
  installButton();addShare();
  if(page.startsWith('place-finder'))nearestPlaces();
  new MutationObserver(addShare).observe(document.body,{childList:true,subtree:true});
}
const wait=()=>setTimeout(start,200);
document.readyState==='complete'?wait():addEventListener('load',wait);
})();
