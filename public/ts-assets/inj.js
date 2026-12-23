(()=>{const A=window.TSA,MODE=window.TSM,RAW=localStorage,K=KEY,one=v=>v!==''&&v!=null;
const tot=a=>a.reduce((t,v)=>t+num(v),0);
function build(a){ let s;
 if(a.seed==='goc'){s=sampleState()} else {s=blankState();
  if(a.seed){let x=a.seed;const r=(l,h)=>{x=(x*16807)%2147483647;return l+x%(h-l+1)};
   s.sample=true;s.plan.start=r(20,40);
   s.plan.rows.forEach((p,i)=>Object.assign(p,{nr:r(2,9),ter:r(0,4),active:r(5,18),cc:r(10,18)/10,cs:r(18,32)*1000,actual:i<11?r(100,600)*1000:''}));
   s.seg.forEach(g=>{const c=r(3,20);Object.assign(g,{count:c,act:r(1,c),cc:r(10,18)/10,cs:r(18,32)*1000})});
   s.agents=Array.from({length:5},(_,i)=>newAgent({name:'ĐL thử '+a.code+'-'+(i+1),code:a.code+(101+i),nr:r(1,4),fyp:r(20,90)*1000,cs:r(18,30)*1000}));
   s.agents.forEach(g=>s.daily[g.id]={0:Object.fromEntries(ACTS.map(([k])=>[k,Array.from({length:7},()=>r(0,2))]))});
  }}
 Object.assign(s.info,{name:a.name,area:a.code,region:a.code});return s;}
const get=a=>{try{const t=top_().TSmk(a.code).getItem(K);if(t)return clean(JSON.parse(t))}catch(e){}return build(a)};
function top_(){let w=parent;while(!w.TSmk)w=w.parent;return w}
if(MODE!=='agg'){ if(!RAW.getItem(K)){S=build(A[0]);save();render()} }
else{
 const R=A.map(get),o=blankState(),PL=planCalc,P=R.map(s=>PL(s)),join=f=>[...new Set(R.flatMap(f))];
 o.sample=R.some(s=>s.sample);Object.assign(o.info,{name:window.TSN,area:'Thái Sơn Group',region:'Thái Sơn Group',month:R[0]?R[0].info.month:'01',date:R[0]?R[0].info.date:'',cutoff:R[0]?R[0].info.cutoff:''});
 const area=top_().TSinfo('area');if(area)o.info.area=area;
 o.plan.start=tot(R.map(s=>s.plan.start));
 const NS=[];
 o.plan.rows.forEach((r,i)=>{const x=P.map(p=>p.rows[i]),ac=tot(R.map(s=>s.plan.rows[i].active)),cases=tot(x.map(v=>v.cases)),fyp=tot(x.map(v=>v.fyp));
  NS[i]=tot(x.map(v=>v.n));
  Object.assign(r,{nr:tot(R.map(s=>s.plan.rows[i].nr)),ter:tot(R.map(s=>s.plan.rows[i].ter)),active:ac,cc:ac?cases/ac:0,cs:cases?fyp/cases:0,actual:x.some(v=>v.hasActual)?tot(x.map(v=>v.actual)):''})});
 planCalc=s=>{const c=PL(s);if(s===o||s.tsAgg){c.rows.forEach((r,i)=>r.n=NS[i]);c.T.n=tot(NS);c.T.quarters.forEach((q,j)=>q.fyc=tot(NS.slice(j*3,j*3+3)))}return c};o.tsAgg=true;
 o.seg.forEach((g,i)=>{const x=R.map(s=>segCalc(s).r[i]),act=tot(x.map(v=>v.act)),cases=tot(x.map(v=>v.cases)),fyp=tot(x.map(v=>v.fyp));
  Object.assign(g,{count:tot(x.map(v=>v.count)),act,cc:act?cases/act:0,cs:cases?fyp/cases:0})});
 o.review.rows.forEach((r,i)=>{['target','actual'].forEach(k=>{const l=R.filter(s=>one(s.review.rows[i][k]));if(!l.length)return;
   let v=tot(l.map(s=>s.review.rows[i][k]));if(i>=3&&i<=5)v=Math.round(v/l.length*100)/100;r[k]=v});
  r.note=R.filter(s=>s.review.rows[i].note).map(s=>s.info.area+': '+s.review.rows[i].note).join('; ')});
 ['strong','weak','need'].forEach(k=>{const l=join(s=>s.review[k].filter(one));if(l.length)o.review[k]=l});
 const g=R.map(s=>goalCalc(s));
 Object.keys(o.goals).forEach(k=>{const l=R.filter(s=>one(s.goals[k]));if(l.length)o.goals[k]=tot(l.map(s=>s.goals[k]))});
 o.goals.fyp=tot(g.map(v=>v.fyp));o.goals.nr=tot(g.map(v=>v.nr));
 ['m0','ffm'].forEach(k=>{const n=tot(g.map(v=>v.nr));o.goals[k]=n?tot(g.map(v=>v.nr*v[k]))/n:''});
 ['recA','recO','proA','proO','support','sched','sign'].forEach(k=>{const l=join(s=>(s[k]||[]).filter(one));if(l.length)o[k]=l});
 Object.keys(o.focus).forEach(k=>{const l=R.map(s=>s.focus[k]).filter(one);o.focus[k]=l.every(v=>!isNaN(+v))?(l.length?tot(l):''):l.join('; ')});
 ['umsm','mba','mdrt','commit'].forEach(k=>{const l=R.flatMap(s=>s[k].filter(x=>Object.values(x).some(v=>v&&v!==true)));if(l.length)o[k]=l});
 Object.keys(o.seminar).forEach(k=>o.seminar[k]=o.seminar[k].map((_,i)=>{const l=R.map(s=>s.seminar[k][i]).filter(one);return l.length?tot(l):''}));
 const ag=[];R.forEach((s,j)=>s.agents.filter(a=>a.name||a.fyp||a.nr).forEach(a=>{const id=A[j].code+'_'+a.id;ag.push({...a,id,_r:j});if(s.daily[a.id])o.daily[id]=s.daily[a.id]}));
 if(ag.length)o.agents=ag;
 const mc=R.map(monthCalc);o.agentCount=tot(mc.map(m=>m.count));
 o.weeks.forEach((w,i)=>{const c=R.map((s,j)=>has(s.weeks[i].c1)?num(s.weeks[i].c1):s.agents.filter(a=>a.name).length),n=tot(c);w.c1=n;
  if(n)['cs','pct'].forEach(k=>w[k]=tot(R.map((s,j)=>num(s.weeks[i][k])*c[j]))/n)});
 const MT=monthTarget,WT=weekTarget;monthTarget=(s,a)=>MT(R[a._r]||s,a);weekTarget=(s,a,w)=>WT(R[a._r]||s,a,w);
 S=o;render();
}
if(MODE!=='edit'){const st=document.createElement('style');st.textContent='#main input:not(.set input),#main textarea:not(.set textarea),#main select:not(.set select){pointer-events:none}[data-act=add],[data-act=add5],[data-act=del],[data-act=addline],[data-act=clearpage],[data-act=reset],[data-act=sample],[data-act=restore],[data-act=undo]{display:none!important}';document.head.append(st);
 ['beforeinput','change'].forEach(t=>document.addEventListener(t,e=>{const t=e.target,set=t.closest('.set')&&!(MODE==='view'&&t.dataset.p);
   if(set){{if(MODE==='agg'&&e.type==='change'&&(t.dataset.p==='info.name'||t.dataset.p==='info.area')&&t.value.trim())top_().TSinfo(t.dataset.p.slice(5),t.value.trim().replace(/[<>'"\\`$]/g,''))}return}
   if(t.closest('#main')){e.preventDefault();e.stopImmediatePropagation()}},true))}
})();
/* phóng to / thu nhỏ hình đại diện trong khung */
(()=>{const q=s=>document.querySelector(s),KZ='hcm16.zoom';let z=+localStorage.getItem(KZ)||100;
const paint=()=>[q('.brand img'),q('#prev')].forEach(im=>{if(!im)return;
 if(!im.parentElement.classList.contains('zw')){const c=getComputedStyle(im),w=document.createElement('span');w.className='zw';
  Object.assign(w.style,{display:'block',overflow:'hidden',flex:'none',boxSizing:c.boxSizing,width:c.width,height:c.height,border:c.border,borderRadius:c.borderRadius,margin:c.margin});
  im.before(w);w.append(im);Object.assign(im.style,{display:'block',width:'100%',height:'100%',border:'0',borderRadius:'0',margin:'0'})}
 const t=`scale(${z/100})`,o=im.style.objectPosition||'50% 50%';if(im.style.transform!==t)im.style.transform=t;if(im.style.transformOrigin!==o)im.style.transformOrigin=o});
const add=()=>{const d=q('#def');if(d&&!q('#zm'))d.insertAdjacentHTML('beforebegin',`<label>Phóng to / thu nhỏ hình: <b id="zv">${z}%</b><input type="range" id="zm" min="30" max="300" value="${z}"></label>`);paint()};
let _mz=0;new MutationObserver(()=>{if(_mz)return;_mz=requestAnimationFrame(()=>{_mz=0;add()})}).observe(q('#main'),{childList:true,subtree:true});
document.addEventListener('input',e=>{if(e.target.id==='zm'){z=+e.target.value;localStorage.setItem(KZ,z);q('#zv').textContent=z+'%'}paint()});
document.addEventListener('click',e=>{if(e.target.id==='def'){z=100;localStorage.setItem(KZ,z);setTimeout(()=>{const s=q('#zm');if(s){s.value=z;q('#zv').textContent=z+'%'}paint()},50)}});
add()})();
