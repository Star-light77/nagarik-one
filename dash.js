// Builds the same side menu on every dashboard. Clicks are passed to the page's own menu.
addEventListener('load',()=>{
  const brand='<b class="ds-brand">NAGARIK <span>ONE</span></b>';
  const own=[...document.querySelectorAll('.admin-sidebar nav a,#side .links a,.sidebar nav a')];
  const icons={dashboard:'⌂',complaint:'▤',project:'▦',poll:'◉',report:'⚑',suggestion:'✧',new:'✎',publish:'▤',listing:'▤',application:'▣',pledge:'▦',hospital:'✚',vaccin:'♥',history:'◷'};
  const side=document.createElement('aside');side.id='ds';
  side.innerHTML=brand+'<small>Administration</small><nav></nav><div class="ds-status">Admin workspace</div>';
  const nav=side.querySelector('nav');
  const clean=a=>a.textContent.replace(/^[^\p{L}]+/u,'').trim();
  const pairs=own.map((a,i)=>{
    const key=((a.getAttribute('href')||'')+' '+(a.dataset.v||'')+' '+clean(a)).toLowerCase();
    const name=Object.keys(icons).find(k=>k==='dashboard'?i===0:key.includes(k));
    const b=document.createElement('button');b.type='button';
    b.innerHTML='<i aria-hidden="true">'+(icons[name]||'◆')+'</i><span></span>';
    b.onclick=()=>{a.click();pairs.forEach(p=>p[1].classList.toggle('on',p[1]===b))};
    nav.append(b);return [a,b];
  });
  const back=document.querySelector('body>header:not(#bar) a[href="notices.html"]');
  if(back){const l=back.cloneNode();l.innerHTML='<i>↗</i><span>View notice page</span>';nav.append(l)}
  document.body.prepend(side);document.body.classList.add('ds');
  // Pages without a welcome heading get one, like the others
  const NE={'Administration':'प्रशासन','Admin workspace':'प्रशासक कार्यक्षेत्र','View notice page':'सूचना पृष्ठ हेर्नुहोस्','Notice Administration':'सूचना प्रशासन','Publish and manage official notices.':'आधिकारिक सूचना प्रकाशित र व्यवस्थापन गर्नुहोस्।','Opportunity Administration':'अवसर प्रशासन','Manage opportunity listings and applications.':'अवसर सूची र आवेदन व्यवस्थापन गर्नुहोस्।'};
  const page=location.pathname.split('/').pop();
  const head={'admin.html':['#content','Notice Administration','Publish and manage official notices.'],'admin-opportunity.html':['#dashboard','Opportunity Administration','Manage opportunity listings and applications.']}[page]||(document.getElementById('content')?['#content','Notice Administration','Publish and manage official notices.']:null);
  const words=[];
  const word=(el,en)=>{el.dataset.en=en;words.push(el)};
  if(head&&document.querySelector(head[0])){
    const w=document.createElement('div');w.className='ds-welcome';w.innerHTML='<h1></h1><p></p>';
    word(w.firstChild,head[1]);word(w.lastChild,head[2]);document.querySelector(head[0]).prepend(w);
  }
  word(side.querySelector('small'),'Administration');word(side.querySelector('.ds-status'),'Admin workspace');
  const view=side.querySelector('a span');if(view)word(view,'View notice page');
  const text=(el,t)=>{if(el.textContent!==t)el.textContent=t};
  function sync(){
    pairs.forEach(([a,b])=>{text(b.lastChild,clean(a));b.classList.toggle('on',a.matches('.on,.active'));b.hidden=a.hidden});
    const ne=localStorage.getItem('lang')==='ne';
    words.forEach(el=>text(el,ne?NE[el.dataset.en]:el.dataset.en));
    const panel=document.getElementById('panel');
    document.body.classList.toggle('ds-on',!panel||(!panel.hidden&&document.body.classList.contains('in')));
    const bar=document.getElementById('bar');
    if(bar&&bar.nextElementSibling!==side)bar.after(side);
    const gov=document.querySelector('#bar .gov');
    if(gov&&!gov.querySelector('.ds-brand'))gov.innerHTML=brand;
  }
  const watch=new MutationObserver(sync),opt={attributes:true,attributeFilter:['class','hidden'],childList:true,subtree:true,characterData:true};
  own.forEach(a=>watch.observe(a,opt));
  const panel=document.getElementById('panel');if(panel)watch.observe(panel,{attributes:true});
  watch.observe(document.body,{attributes:true,attributeFilter:['class'],childList:true});
  addEventListener('click',()=>setTimeout(sync,50));
  sync();
});
