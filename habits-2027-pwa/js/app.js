const html=htm.bind(React.createElement),{useState,useEffect,useRef}=React;
/* ---------- Dates (cadenes AAAA-MM-DD, càlcul en UTC) ---------- */
const D=s=>new Date(s+'T00:00:00Z'),S=d=>d.toISOString().slice(0,10);
const add=(s,n)=>{const d=D(s);d.setUTCDate(d.getUTCDate()+n);return S(d)};
const now=()=>{const d=new Date();return S(new Date(d-d.getTimezoneOffset()*6e4))};
const wd=s=>(D(s).getUTCDay()+6)%7, monday=s=>add(s,-wd(s));
const mStart=s=>s.slice(0,7)+'-01', mEnd=s=>{const d=D(mStart(s));d.setUTCMonth(d.getUTCMonth()+1);d.setUTCDate(0);return S(d)};
const range=(a,b)=>{const r=[];for(let d=a;d<=b;d=add(d,1))r.push(d);return r};
const fmt=(s,o={day:'numeric',month:'short'})=>D(s).toLocaleDateString('ca',{...o,timeZone:'UTC'});
const WD=['Dl','Dt','Dc','Dj','Dv','Ds','Dg'];
const num=x=>x==null||!isFinite(x)?'–':(Math.round(x*10)/10).toLocaleString('ca'), pct=x=>x==null?'–':Math.round(x*100)+' %';
/* ---------- Dades ---------- */
const KEY='habits2027.v1';
const H=(id,name,type,unit,f,min,ideal,x={})=>({id,name,type,unit,freq:{k:f,x:3,days:[0,1,2,3,4]},min,ideal,excl:false,start:now()>'2027-01-01'?now():'2027-01-01',...x});
const fresh=()=>({v:1,theme:'auto',pauses:[],logs:{},habits:[
H('pes','Pes','num','kg','daily',0,0,{excl:true}),
H('cames','Estiraments de cames','bool','','daily',1,1),
H('postura','Estiraments de postura','bool','','daily',1,1),
H('exercici','Exercici','bool','','daily',1,1),
H('llegir','Llegir','num','min','daily',10,30),
H('dents','Rentar-se les dents','count','cops','daily',2,2),
H('org','Organitzar-me','bool','','weekly',1,1),
H('estudi','Estudiar sense distraccions','num','min','daily',30,90),
H('nova','Aprendre una habilitat nova','num','min','xweek',15,30)]});
const DEF={c:['#ef4444','#f97316','#facc15','#86efac','#16a34a','#a855f7'],t:[2,5,10,30]},LV=['Alerta','Represa','Inici','Constant','Fort','Llegenda'];
const up=d=>({stretch:{},goals:[],ach:{},colors:DEF,...d,theme:d.ui2?d.theme:'dark',ui2:1});
const extra=d=>(!d.stretch||Object.values(d.stretch).every(v=>v&&Object.values(v).every(Array.isArray)))&&(!d.goals||Array.isArray(d.goals)&&d.goals.every(g=>g&&typeof g.name==='string'&&g.target>0&&g.entries&&Object.values(g.entries).every(Number.isFinite)))&&(!d.colors||d.colors.c?.length===6&&d.colors.c.every(c=>/^#[0-9a-f]{6}$/i.test(c))&&d.colors.t?.length===4&&d.colors.t.every(Number.isInteger));
const valid=d=>d&&extra(d)&&d.v===1&&Array.isArray(d.habits)&&Array.isArray(d.pauses)&&d.logs&&typeof d.logs==='object'&&d.habits.every(h=>h&&/^[\w-]+$/.test(h.id)&&typeof h.name==='string'&&['bool','num','count'].includes(h.type)&&h.freq&&typeof h.unit==='string'&&/^\d{4}-\d\d-\d\d$/.test(h.start)&&Array.isArray(h.freq.days)&&isFinite(h.min)&&isFinite(h.ideal))&&Object.entries(d.logs).every(([k,v])=>/^\d{4}-\d\d-\d\d$/.test(k)&&v&&Object.values(v).every(Number.isFinite))&&d.pauses.every(p=>p&&p.from<=p.to&&p.hid);
let corrupt=false;
function load(){try{const r=localStorage.getItem(KEY);if(r){const d=JSON.parse(r);if(valid(d))return up(d);corrupt=true}}catch(e){corrupt=true}return up(fresh())}
/* ---------- Càlculs ---------- */
const val=(d,h,day)=>d.logs[day]?.[h.id];
const paused=(d,h,day)=>d.pauses.some(p=>(p.hid==='*'||p.hid===h.id)&&day>=p.from&&day<=p.to);
const target=h=>h.type==='bool'?1:h.min;
function status(d,h,day){if(paused(d,h,day))return'p';const v=val(d,h,day);if(v==null)return'none';if(h.excl&&!h.min)return'done';if(h.type!=='bool'&&h.ideal>h.min&&v>=h.ideal)return'ideal';return v>=target(h)&&v>0?'done':'no'}
const ok=s=>s==='done'||s==='ideal';
const SYM={done:'✓',ideal:'★',no:'✕',p:'‖',none:''}, NAME={done:'completat',ideal:'ideal assolit',no:'no completat',p:'pausat',none:'no registrat'};
const startOf=(d,h)=>Object.keys(d.logs).reduce((a,k)=>d.logs[k][h.id]!=null&&k<a?k:a,h.start);
const daily=h=>h.freq.k==='daily'||h.freq.k==='days';
const expected=(h,day)=>h.freq.k!=='days'||h.freq.days.includes(wd(day));
/* Unitats avaluables: un dia, una setmana o un mes segons la freqüència */
function units(d,h){const t=now(),s=startOf(d,h),res=[],k=h.freq.k;
 if(daily(h)){for(const day of range(s,t)){const st=status(d,h,day);if(expected(h,day)&&st!=='p')res.push({a:day,b:day,done:ok(st),open:day===t})}return res}
 const week=k==='weekly'||k==='xweek';
 for(let a=week?monday(s):mStart(s);a<=t;){const b=week?add(a,6):mEnd(a),all=range(a,b),act=all.filter(x=>x>=s&&!paused(d,h,x));
  if(act.length){const share=act.length/all.length;let done;
   if(k[0]==='x'){done=act.filter(x=>ok(status(d,h,x))).length>=Math.max(1,Math.ceil(h.freq.x*share))}
   else{const sum=act.reduce((n,x)=>n+(val(d,h,x)||0),0);done=h.type==='bool'?sum>0:sum>0&&sum>=h.min*share}
   res.push({a,b,done,open:b>=t})}
  a=add(b,1)}
 return res}
const closed=(u,a,b)=>u.filter(x=>(!x.open||x.done)&&(x.open?now():x.b)>=a&&(x.open?now():x.b)<=b);
const rate=u=>u.length?u.filter(x=>x.done).length/u.length:null;
function streaks(u){let c=0,m=0;for(const x of u){if(x.done){c++;m=Math.max(m,c)}else if(!x.open)c=0}return{c,m}}
/* Compliment d’un dia: només hàbits diaris o de dies concrets; amb filtre, qualsevol */
function dayScore(d,day,only){if(day>now()||!d.logs[day])return null;
 if(only){const h=d.habits.find(x=>x.id===only);if(!h)return null;const v=val(d,h,day);if(v==null||paused(d,h,day))return null;return h.excl&&!h.min?1:Math.min(1,v/(target(h)||1))}
 const l=d.habits.filter(h=>!h.excl&&daily(h)&&day>=startOf(d,h)&&expected(h,day)&&!paused(d,h,day));
 return l.length&&l.some(h=>val(d,h,day)!=null)?l.filter(h=>ok(status(d,h,day))).length/l.length:null}
const shade=x=>x==null?'var(--gray)':`color-mix(in srgb,var(--acc) ${Math.round(18+x*82)}%,var(--card))`;
const values=(d,h,a,b)=>range(a,b).filter(x=>val(d,h,x)!=null&&!paused(d,h,x)).map(x=>({x,v:val(d,h,x)}));
const sum=l=>l.reduce((n,p)=>n+p.v,0), mean=l=>l.length?sum(l)/l.length:null;
function pearson(p){const n=p.length,mx=p.reduce((s,q)=>s+q[0],0)/n,my=p.reduce((s,q)=>s+q[1],0)/n;let a=0,b=0,c=0;for(const[x,y]of p){a+=(x-mx)*(y-my);b+=(x-mx)**2;c+=(y-my)**2}return b&&c?a/Math.sqrt(b*c):null}
/* ---------- Nivells, assoliments i objectius ---------- */
function info(d,h){const u=units(d,h),s=streaks(u),c=closed(u,'0000','9999');let f=0;for(let i=c.length-1;i>=0&&!c[i].done;i--)f++;
 const[r,a,b,top]=d.colors.t,lv=!c.length?-1:f?(f>=r?0:1):s.c>=top?5:s.c>=b?4:s.c>=a?3:2;
 const per=daily(h)?'dies':h.freq.k.includes('week')?'setmanes':'mesos',next=[[a,3],[b,4],[top,5]].find(x=>x[0]>s.c);
 let msg;if(lv<0)msg='Completa el primer període per encendre la flama.';
 else if(f)msg=`${f>=r?'Avui és un bon moment per tornar-hi.':'Un ensopec no esborra el camí.'} Et falta 1 període complert per al nivell ${LV[2]}.`+(s.m?` Rècord: ${s.m} ${per}.`:'');
 else{const n=next&&next[0]-s.c;msg=(n&&n<=2?'Ja gairebé hi ets! ':s.c>=top?'Constància extraordinària. ':'Bon ritme, continua. ')+(next?`Nivell ${LV[next[1]]}: falten ${n} ${per}. `:'Ets al nivell màxim. ')+(s.c>=s.m?`Ets al teu rècord (${s.m}).`:`Rècord ${s.m}: falten ${s.m-s.c} per igualar-lo.`)}
 return{u,s,msg,col:lv<0?'var(--mut)':d.colors.c[lv],name:lv<0?'Sense dades':LV[lv]}}
const Flame=({i})=>html`<span class="flame" title=${'Nivell: '+i.name} aria-label=${`Ratxa ${i.s.c}, nivell ${i.name}`}><svg width="16" height="16" viewBox="0 0 24 24" style=${{width:16}} fill="currentColor" aria-hidden="true"><path d="M13 2c1 5 7 7 7 13a8 8 0 0 1-16 0c0-3 2-5 3-6 0 2 1 3 2 3 0-4 1-7 4-10z"/></svg>${i.s.c}</span>`;
const ACH=[['first','Primer dia',1],['d7','7 dies',7],['d30','30 dies',30],['d100','100 dies',100],['best','Millor ratxa'],['month','Mes complet']];
function earned(d){const days=new Set(Object.keys(d.logs).filter(k=>k<=now()&&d.habits.some(h=>!h.excl&&ok(status(d,h,k)))));
 const best=d.habits.some(h=>{let c=0,m=0;return!h.excl&&units(d,h).some(x=>{if(x.done){c++;return m>=2&&c>m}if(!x.open){m=Math.max(m,c);c=0}return false})});
 const month=[...new Set([...days].map(mStart))].some(a=>mEnd(a)<now()&&range(a,mEnd(a)).every(k=>days.has(k)||d.habits.every(h=>h.excl||paused(d,h,k))));
 return ACH.filter(([id,,n])=>n?days.size>=n:id==='best'?best:month).map(a=>a[0])}
const Y0='2027-01-01',Y1='2027-12-31';
function gval(d,g){const end=now()<Y1?now():Y1,inY=k=>k>=Y0&&k<=end;
 if(!g.hid)return Object.entries(g.entries).reduce((n,[k,v])=>n+(inY(k)?v:0),0);
 const h=d.habits.find(x=>x.id===g.hid);if(!h)return 0;
 const vs=Object.keys(d.logs).filter(k=>inY(k)&&val(d,h,k)!=null).map(k=>val(d,h,k));
 if(g.mode==='days')return vs.filter(v=>h.excl&&!h.min||v>0&&v>=target(h)).length;
 const t=vs.reduce((a,b)=>a+b,0);return g.mode==='hours'?t/60:t}
function GoalEdit({d,g,save,close}){const[f,setF]=useState(g),set=o=>setF({...f,...o}),h=d.habits.find(x=>x.id===f.hid);
 const link=id=>{const x=d.habits.find(y=>y.id===id);set({hid:id,mode:'days',unit:x?'dies':f.unit})},md=m=>set({mode:m,unit:m==='days'?'dies':m==='hours'?'hores':h.unit});
 return html`<div class="modal" role="dialog" aria-modal="true" aria-label="Objectiu anual"><div><h1>Objectiu anual</h1><label>Nom<input autoFocus placeholder="Llegir 12 llibres" value=${f.name} onChange=${e=>set({name:e.target.value})}/></label>
 <label>Origen<${Pick} d=${d} v=${f.hid} set=${link} all=${['','Registre manual']} label="Origen"/></label>
 ${h&&html`<label>Què compta<select value=${f.mode} onChange=${e=>md(e.target.value)}><option value="days">Dies complerts</option>${h.type!=='bool'&&!(h.excl&&!h.min)&&html`<option value="sum">Suma de ${h.unit}</option>`}${h.unit==='min'&&html`<option value="hours">Hores (a partir de minuts)</option>`}</select></label>`}
 <label>Meta <${Num} v=${f.target||null} set=${v=>set({target:v||0})} label="Meta"/></label>${!h&&html`<label>Unitat<input placeholder="llibres" value=${f.unit} onChange=${e=>set({unit:e.target.value})}/></label>`}
 <div class="row"><button class="on" disabled=${!f.name.trim()||!(f.target>0)} onClick=${()=>save(f)}>Desa l’objectiu</button><button onClick=${close}>Cancel·la</button></div></div></div>`}
function GoalCard({d,g,change,edit,remove}){const[date,setDate]=useState(now()),[n,setN]=useState(1),[ask,setAsk]=useState(false);
 const t=now(),cur=gval(d,g),el=t<Y0?0:t>Y1?365:(D(t)-D(Y0))/864e5+1,left=t<Y0?365:t>Y1?0:366-el,exp=g.target*el/365,rest=Math.max(0,g.target-cur),diff=cur-exp,u=g.unit;
 const h=d.habits.find(x=>x.id===g.hid),imp=g.mode==='days'&&rest>left;
 return html`<div class="card"><h2>${g.name}</h2><div class="mut">${h?'Vinculat a '+h.name:'Registre manual'}</div>
 <div class="bar"><i style=${{width:Math.min(100,cur/g.target*100)+'%'}}/></div><p><b>${num(cur)} / ${num(g.target)} ${u}</b> (${pct(cur/g.target)}). Queden ${left} dies de 2027.</p>
 <p class="mut">${!rest?'Objectiu assolit.':!left?'L’any ha acabat.':imp?'Ja no hi ha prou dies per arribar-hi.':`Cal fer ${num(rest/left*7)} ${u} per setmana. `}${t<Y0?' El recompte comença l’1 de gener.':rest&&left?`Vas ${diff>=0?'per davant':'per darrere'} del previst: ${num(Math.abs(diff))} ${u}.`:''}</p>
 ${!g.hid&&html`<div class="row"><input type="date" aria-label="Data" min=${Y0} max=${t<Y1?t:Y1} value=${date} onChange=${e=>setDate(e.target.value)}/><${Num} v=${n} set=${setN} label="Quantitat"/><button class="on" disabled=${!n||date<Y0||date>t||date>Y1} onClick=${()=>change({...g,entries:{...g.entries,[date]:(g.entries[date]||0)+n}})}>Suma</button></div>
 <details><summary>Registres</summary>${Object.keys(g.entries).sort().reverse().map(k=>html`<div class="row" key=${k}><span class="grow">${fmt(k)}: ${num(g.entries[k])} ${u}</span><button aria-label=${'Esborra '+fmt(k)} onClick=${()=>{const e={...g.entries};delete e[k];change({...g,entries:e})}}>×</button></div>`)}</details>`}
 <div class="row"><button onClick=${edit}>Edita</button><button class="bad" onClick=${()=>ask?remove():setAsk(true)}>${ask?'Confirma l’eliminació':'Elimina'}</button></div></div>`}
function Goals({d,set}){const[ed,setEd]=useState(null),put=g=>set(o=>({...o,goals:o.goals.some(x=>x.id===g.id)?o.goals.map(x=>x.id===g.id?g:x):[...o.goals,g]}));
 return html`${!d.goals.length&&html`<p class="mut">Crea el primer objectiu per al 2027.</p>`}${d.goals.map(g=>html`<${GoalCard} key=${g.id} d=${d} g=${g} change=${put} edit=${()=>setEd(g)} remove=${()=>set(o=>({...o,goals:o.goals.filter(x=>x.id!==g.id)}))}/>`)}
 <button class="on" onClick=${()=>setEd({id:'g'+Date.now(),name:'',target:0,unit:'',hid:'',mode:'days',entries:{}})}>Afegeix un objectiu</button>${ed&&html`<${GoalEdit} d=${d} g=${ed} close=${()=>setEd(null)} save=${g=>{put(g);setEd(null)}}/>`}`}
const Achievements=({d})=>ACH.map(([id,l])=>html`<div class="card" key=${id} style=${{opacity:d.ach[id]?1:.45}}><b>${d.ach[id]?'🏆':'🔒'} ${l}</b><div class="mut">${d.ach[id]?'Obtingut el '+fmt(d.ach[id],{day:'numeric',month:'long',year:'numeric'}):'Pendent'}. ${id==='best'?'Supera una ratxa anterior d’almenys 2 períodes.':id==='month'?'Un mes tancat amb algun hàbit complert cada dia.':'Dies acumulats amb algun hàbit complert.'}</div></div>`);
function Colors({d,set}){const c=d.colors,put=(k,i,v)=>set({...d,colors:{...c,[k]:c[k].map((x,j)=>j===i?v:x)}}),[r,a,b,t]=c.t;
 return html`<h2>Colors de ratxa</h2><div class="card">${c.c.map((x,i)=>html`<label class="row" key=${i}><input type="color" value=${x} onChange=${e=>put('c',i,e.target.value)}/>${LV[i]}</label>`)}
 ${['Alerta: períodes fallats','Constant: ratxa des de','Fort: ratxa des de','Llegenda: ratxa des de'].map((l,i)=>html`<label class="row" key=${l}><span class="grow">${l}</span><input class="n" type="number" min="2" value=${c.t[i]} onChange=${e=>put('t',i,Math.max(0,parseInt(e.target.value)||0))}/></label>`)}
 ${!(r>=2&&a>1&&b>a&&t>b)&&html`<p class="bad">Els llindars han de ser com a mínim 2 i, els de ratxa, creixents.</p>`}<button onClick=${()=>set({...d,colors:DEF})}>Restaura els colors</button></div>`}
/* ---------- PWA ---------- */
let promptEv=null;const subs=new Set(),ping=()=>subs.forEach(f=>f({}));
addEventListener('beforeinstallprompt',e=>{e.preventDefault();promptEv=e;ping()});
addEventListener('appinstalled',()=>{promptEv=null;ping()});
const isIOS=/iphone|ipad|ipod/i.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1;
function Install(){const[,set]=useState();useEffect(()=>{subs.add(set);return()=>subs.delete(set)},[]);
 const app=matchMedia('(display-mode: standalone)').matches||navigator.standalone;
 return html`<h2>Instal·lació</h2><div class="card">${app?html`<p>Ja fas servir l’app instal·lada.</p>`:promptEv?html`<button class="on" onClick=${async()=>{const e=promptEv;promptEv=null;await e.prompt();ping()}}>Instal·la l’app</button>`
 :isIOS?html`<p>A l’iPhone o iPad: obre aquesta adreça amb Safari, toca <b>Compartir</b>, després <b>Afegeix a la pantalla d’inici</b> i <b>Afegeix</b>.</p>`
 :html`<p>Obre el menú del navegador i tria <b>Instal·la l’app</b> o <b>Afegeix a la pantalla d’inici</b>. A Safari per a Mac: <b>Arxiu</b> i <b>Afegeix al Dock</b>. Alguns navegadors no permeten instal·lar-la.</p>`}</div>`}
async function saveFile(data,filename){const f=new File([data],filename,{type:'application/json'});
 if(isIOS&&navigator.canShare?.({files:[f]})){await navigator.share({files:[f]});return}
 const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),1e4)}
/* ---------- Estiraments (apartat independent) ---------- */
// E(nom, pauta, indicació, sèries, segons de treball, repeticions per sèrie, costats, descans)
const E=(n,p,c,s,w,r=1,l=1,rest=30)=>({n,p,c,s,w,r,l,rest});
const ROUTINES={A:{name:'Coll, espatlles i mobilitat toràcica',goal:'Treballar el cap avançat, les espatlles projectades endavant i la mobilitat de la zona toràcica.',ex:[
E('Chin tucks (retracció cervical)','2 × 12 rep., mantenint 5 s','Porta la barbeta enrere, com fent papada, sense inclinar el cap.',2,5,12),
E('Estirament de pectoral a la porta','2 × 30–40 s','Avantbraços al marc i un pas endavant, sense arquejar la zona lumbar.',2,35),
E('Extensió toràcica','2 × 10 rep.','Sobre una cadira o tovallola enrotllada, obre el pit a poc a poc.',2,0,10),
E('Wall angels','2 × 10 rep.','Esquena a la paret, llisca els braços amunt i avall.',2,0,10),
E('Elevacions Y estirat boca avall','2 × 12 rep.','Braços en Y, aixeca’ls poc i sense tensar el coll.',2,0,12)]},
B:{name:'Pelvis, abdomen i glutis',goal:'Millorar el control de la pelvis, reforçar l’abdomen i els glutis i treballar la mobilitat dels flexors del maluc.',ex:[
E('Estirament del flexor del maluc','2 × 35–40 s per cama','Genoll a terra, contrau el gluti i avança la pelvis.',2,40,1,2),
E('Estirament de quàdriceps','2 × 30 s per cama','Taló cap al gluti, genolls junts.',2,30,1,2),
E('Retroversió pèlvica','2 × 12 rep., mantenint 3–5 s','Estirat, enganxa la zona lumbar a terra.',2,4,12),
E('Dead bug','2 × 10 rep. per costat','Estén braç i cama contraris sense aixecar la zona lumbar.',2,0,10,2,45),
E('Pont de glutis','2 × 15 rep., mantenint 2–3 s','Puja el maluc prement els glutis.',2,3,15,1,45),
E('Planxa lateral','2 × 25–30 s per costat','Cos en línia, colze sota l’espatlla.',2,30,1,2,45)]}};
function phases(e){const out=[{t:'Prepara’t',s:5}],side=i=>e.l>1?`, costat ${i+1}`:'';
 for(let s=0;s<e.s;s++){for(let l=0;l<e.l;l++){if(e.r===1){if(l)out.push({t:'Canvia de costat',s:8});out.push({t:`Sèrie ${s+1}${side(l)}`,s:e.w,go:1})}
   else for(let r=0;r<e.r;r++){out.push({t:`Mantén: sèrie ${s+1}, rep. ${r+1}/${e.r}`,s:e.w,go:1});if(r<e.r-1)out.push({t:'Relaxa',s:2})}}
  if(s<e.s-1)out.push({t:'Descans',s:e.rest})}return out}
let audio;
function beep(){try{const o=audio.createOscillator(),g=audio.createGain();g.gain.value=.08;o.frequency.value=660;o.connect(g).connect(audio.destination);o.start();o.stop(audio.currentTime+.18)}catch(e){}navigator.vibrate?.(120)}
function Timer({title,list,done,close}){const[i,setI]=useState(0),[end,setEnd]=useState(()=>Date.now()+list[0].s*1000),[hold,setHold]=useState(null),[,tick]=useState(0),ph=list[i];
 const left=hold??Math.max(0,end-Date.now());
 const next=()=>{beep();if(i+1>=list.length){done();close();return}setI(i+1);setEnd(Date.now()+list[i+1].s*1000);if(hold!=null)setHold(list[i+1].s*1000)};
 useEffect(()=>{if(hold!=null)return;const t=setInterval(()=>{if(Date.now()>=end){clearInterval(t);next()}else tick(x=>x+1)},200);return()=>clearInterval(t)},[i,end,hold]);
 useEffect(()=>{let lock;navigator.wakeLock?.request('screen').then(l=>lock=l).catch(()=>{});return()=>{lock?.release()}},[]);
 return html`<div class="modal" role="dialog" aria-modal="true" aria-label=${'Temporitzador: '+title}><div class="timer"><h2>${title}</h2><p class=${ph.go?'phase go':'phase'} aria-live="polite">${ph.t}</p><div class="clock">${Math.ceil(left/1000)}</div><div class="bar"><i style=${{width:(1-left/(ph.s*1000))*100+'%'}}/></div>
 <div class="row"><button class="on grow" onClick=${()=>{if(hold==null)setHold(left);else{setEnd(Date.now()+hold);setHold(null)}}}>${hold==null?'Pausa':'Continua'}</button><button class="grow" onClick=${next}>Salta</button><button class="grow" onClick=${close}>Atura</button></div></div></div>`}
function Stretch({d,set}){const[k,setK]=useState('A'),[run,setRun]=useState(null),R=ROUTINES[k],day=now(),done=d.stretch[day]?.[k]||[];
 const mark=(n,on)=>set(o=>{const cur=o.stretch[day]?.[k]||[],l=on?[...new Set([...cur,n])]:cur.filter(x=>x!==n);return{...o,stretch:{...o.stretch,[day]:{...o.stretch[day],[k]:l}}}});
 const start=(title,list,n)=>{try{audio=audio||new(window.AudioContext||window.webkitAudioContext)();audio.resume()}catch(e){}setRun({title,list,n})};
 return html`<h1>Estiraments</h1><${Seg} o=${[['A','Rutina A'],['B','Rutina B']]} v=${k} set=${setK}/>
 <div class="card hero"><h2>${R.name}</h2><p class="mut">${R.goal}</p><p>12–15 minuts, ${R.ex.length} exercicis, abans d’anar a dormir</p><div class="bar"><i style=${{width:done.length/R.ex.length*100+'%'}}/></div>
 <div class="row"><span class="grow mut">${done.length===R.ex.length?'Rutina completada. Bona nit!':`${done.length} de ${R.ex.length} completats avui`}</span>${done.length>0&&html`<button onClick=${()=>set(o=>({...o,stretch:{...o.stretch,[day]:{...o.stretch[day],[k]:[]}}}))}>Reinicia</button>`}</div></div>
 ${R.ex.map((e,n)=>{const ok=done.includes(n);return html`<div class=${'card ex'+(ok?' fet':'')} key=${k+n}><div class="row top"><button class=${'num'+(ok?' on':'')} aria-pressed=${ok} aria-label=${(ok?'Desmarca ':'Marca com a completat: ')+e.n} onClick=${()=>mark(n,!ok)}>${ok?'✓':n+1}</button><div class="grow"><h2>${e.n}</h2><div class="dose">${e.p}</div><div class="mut">${e.c}</div><div class="mut">Descans: ${e.rest} s entre sèries</div></div></div>
 <div class="row acts">${e.w>0?html`<button class="on" onClick=${()=>start(e.n,phases(e),n)}>▶ Temporitzador</button>`:html`<button onClick=${()=>start(e.n,[{t:'Descans',s:e.rest}])}>▶ Descans ${e.rest} s</button>`}</div></div>`})}
 <p class="mut">Si notes dolor, formigueig o mareig, atura’t i consulta un professional.</p>
 ${run&&html`<${Timer} title=${run.title} list=${run.list} done=${()=>run.n!=null&&mark(run.n,true)} close=${()=>setRun(null)}/>`}`}
/* ---------- Components ---------- */
const Seg=({o,v,set})=>html`<div class="seg" role="group">${o.map(([k,l])=>html`<button key=${k} class=${v===k?'on':''} aria-pressed=${v===k} onClick=${()=>set(k)}>${l}</button>`)}</div>`;
const Pick=({d,v,set,all,label})=>html`<select aria-label=${label} value=${v} onChange=${e=>set(e.target.value)}>${all&&html`<option value=${all[0]}>${all[1]}</option>`}${d.habits.map(h=>html`<option key=${h.id} value=${h.id}>${h.name}</option>`)}</select>`;
function Num({v,set,label}){const[t,setT]=useState(v??'');const ref=useRef();
 useEffect(()=>{if(document.activeElement!==ref.current)setT(v??'')},[v]);
 return html`<input ref=${ref} class="n" inputMode="decimal" aria-label=${label} placeholder="—" value=${t} onChange=${e=>{const s=e.target.value;setT(s);const n=Number(s.replace(',','.'));if(!s.trim())set(null);else if(isFinite(n)&&n>=0)set(n)}} onBlur=${()=>setT(v??'')}/>`}
function Today({d,day,setDay,log}){const t=now(),fut=day>t,sc=dayScore(d,day);
 return html`<div class="row"><button aria-label="Dia anterior" onClick=${()=>setDay(add(day,-1))}>‹</button><input class="grow" type="date" aria-label="Data" value=${day} onChange=${e=>e.target.value&&setDay(e.target.value)}/><button aria-label="Dia següent" onClick=${()=>setDay(add(day,1))}>›</button><button onClick=${()=>setDay(t)}>Avui</button></div>
 <h1>${fmt(day,{weekday:'long',day:'numeric',month:'long'})}</h1><p class="mut">${fut?'Dia futur: només lectura.':'Compliment del dia: '+pct(sc)}</p>
 ${!d.habits.length&&html`<p>Encara no hi ha hàbits. Afegeix-ne un a Configuració.</p>`}
 ${d.habits.map(h=>{const v=val(d,h,day),st=status(d,h,day),set=x=>log(day,h.id,x),off=fut||st==='p',top=Math.max(h.ideal,h.min,1);
  const u=!daily(h)&&units(d,h).find(x=>day>=x.a&&day<=x.b);
  const i=info(d,h);return html`<div class="card lv" style=${{'--s':i.col}} key=${h.id+day}><div class="row"><div class="grow"><h2><${Flame} i=${i}/> ${h.name}</h2><div class="mut">${NAME[st]}${!expected(h,day)?', avui no toca':''}${u?`, ${h.freq.k.includes('week')?'setmana':'mes'} ${u.done?'complert ✓':'pendent'}`:''}${h.type!=='bool'&&h.min?`, mín. ${num(h.min)}, ideal ${num(h.ideal)} ${h.unit}`:''}</div></div>
  <fieldset disabled=${off} style=${{border:0,padding:0,margin:0}}><div class="row">
  ${h.type==='bool'?html`<button class=${v===1?'on':''} aria-pressed=${v===1} aria-label=${'Fet: '+h.name} onClick=${()=>set(v===1?null:1)}>Sí</button><button class=${v===0?'on':''} aria-pressed=${v===0} aria-label=${'No fet: '+h.name} onClick=${()=>set(v===0?null:0)}>No</button>`
  :h.type==='count'?html`<button aria-label=${'Resta a '+h.name} onClick=${()=>set(Math.max(0,(v||0)-1))}>−</button><b aria-live="polite">${v??'—'} / ${top}</b><button class="on" aria-label=${'Suma a '+h.name} onClick=${()=>set(Math.min(top,(v||0)+1))}>+</button>`
  :html`<${Num} v=${v} set=${set} label=${h.name}/><span class="mut">${h.unit}</span>`}
  ${v!=null&&html`<button aria-label=${'Esborra el registre de '+h.name} onClick=${()=>set(null)}>×</button>`}</div></fieldset></div>
  ${h.type!=='bool'&&h.min>0&&html`<div class=${'bar'+(st==='ideal'?' top':'')}><i style=${{width:Math.min(100,(v||0)/top*100)+'%'}}/><b style=${{left:`calc(${h.min/top*100}% - 2px)`}}/></div>`}<div class="mut" style=${{marginTop:6}}>${i.msg}</div></div>`})}`}
function Calendar({d,day,setDay,open}){const[m,setM]=useState('setmana'),[f,setF]=useState('');
 const move=n=>{if(m==='setmana')setDay(add(day,7*n));else setDay(n>0?add(mEnd(day),1):mStart(add(mStart(day),-1)))};
 const week=range(monday(day),add(monday(day),6)),month=range(mStart(day),mEnd(day)),y=range('2027-01-01','2027-12-31');
 return html`<h1>Calendari</h1><${Seg} o=${[['setmana','Setmana'],['mes','Mes'],['any','Any 2027']]} v=${m} set=${setM}/>
 ${m!=='any'&&html`<div class="row"><button aria-label="Anterior" onClick=${()=>move(-1)}>‹</button><b class="grow" style=${{textAlign:'center'}}>${m==='mes'?fmt(day,{month:'long',year:'numeric'}):fmt(week[0])+' a '+fmt(week[6],{day:'numeric',month:'short',year:'numeric'})}</b><button aria-label="Següent" onClick=${()=>move(1)}>›</button></div>`}
 ${m!=='setmana'&&html`<p><${Pick} d=${d} v=${f} set=${setF} all=${['','Tots els hàbits']} label="Filtre per hàbit"/></p>`}
 ${m==='setmana'&&html`<div class="card scroll"><table><thead><tr><th>Hàbit</th>${week.map((x,i)=>html`<th key=${x}>${WD[i]}<br/>${+x.slice(8)}</th>`)}</tr></thead><tbody>${d.habits.map(h=>html`<tr key=${h.id}><th>${h.name}</th>${week.map(x=>{const s=status(d,h,x);return html`<td key=${x}><button class=${'c '+s} aria-label=${`${h.name}, ${fmt(x)}: ${NAME[s]}`} onClick=${()=>open(x)}>${SYM[s]}</button></td>`})}</tr>`)}</tbody></table></div>`}
 ${m==='mes'&&html`<div class="card month">${WD.map(w=>html`<b key=${w}>${w}</b>`)}${Array.from({length:wd(month[0])},(_,i)=>html`<i key=${i}/>`)}${month.map(x=>{const s=dayScore(d,x,f);return html`<button key=${x} style=${{background:shade(s),padding:0,color:s>.5?'var(--on)':'inherit'}} aria-label=${fmt(x)+': '+pct(s)} onClick=${()=>open(x)}>${+x.slice(8)}</button>`})}</div>`}
 ${m==='any'&&html`<div class="card scroll"><div class="heat">${Array.from({length:wd(y[0])},(_,i)=>html`<i key=${i}/>`)}${y.map(x=>{const s=dayScore(d,x,f),l=fmt(x)+': '+(s==null?'sense dades':pct(s));return html`<button key=${x} title=${l} aria-label=${l} style=${{background:shade(s)}} onClick=${()=>open(x)}/>`})}</div></div><div class="row mut">Menys ${[0,.33,.66,1].map(x=>html`<i key=${x} style=${{width:14,height:14,borderRadius:3,background:shade(x)}}/>`)} Més. En gris: futur o sense dades.</div>`}
 <p class="mut">✓ completat, ★ ideal, ✕ no completat, ‖ pausat, buit: no registrat.</p>`}
function Chart({pts,a,b,goal}){if(!pts.length)return html`<p class="mut">Sense registres en aquest període.</p>`;
 const vs=pts.map(p=>p.v),lo=Math.min(...vs),hi=Math.max(...vs,goal||0),base=goal==null?lo:0,sp=hi-base||1,len=Math.max(1,(D(b)-D(a))/864e5);
 const X=p=>6+(D(p.x)-D(a))/864e5/len*308,Y=v=>85-(v-base)/sp*75;
 return html`<svg viewBox="0 0 320 92" role="img" aria-label=${`Evolució: ${pts.length} registres, mínim ${num(lo)}, màxim ${num(Math.max(...vs))}`}>${goal>0&&html`<line x1="0" x2="320" y1=${Y(goal)} y2=${Y(goal)} stroke="var(--mut)" stroke-dasharray="4"/>`}<polyline fill="none" stroke="var(--acc)" strokeWidth="2" points=${pts.map(p=>X(p)+','+Y(p.v)).join(' ')}/>${pts.map(p=>html`<circle key=${p.x} cx=${X(p)} cy=${Y(p.v)} r="2.5" fill="var(--acc)"/>`)}</svg><div class="row mut"><span class="grow">${fmt(a)}</span>rang ${num(lo)} a ${num(Math.max(...vs))}<span>${fmt(b)}</span></div>`}
const Box=(l,v)=>html`<div class="mut"><b style=${{color:'var(--ink)'}}>${v}</b>${l}</div>`;
function PerHabit({d}){const[n,setN]=useState(30),t=now(),a=add(t,1-n);
 return html`<${Seg} o=${[7,30,90,365].map(x=>[x,x+' dies'])} v=${n} set=${setN}/>
 ${d.habits.map(h=>{const u=units(d,h),s=streaks(u),p=values(d,h,a,t),all=values(d,h,startOf(d,h),t),per=daily(h)?'dies':h.freq.k.includes('week')?'setm.':'mesos';
  const i=info(d,h);return html`<div class="card lv" style=${{'--s':i.col}} key=${h.id}><h2><${Flame} i=${i}/> ${h.name}</h2><div class="mut">${i.msg}</div><div class="stats">
  ${h.excl&&!h.min?[Box('últim',num(p.at(-1)?.v)),Box('mitjana',num(mean(p))),Box('canvi',p.length>1?num(p.at(-1).v-p[0].v):'–')]:[Box('compliment',pct(rate(closed(u,a,t)))),Box('ratxa ('+per+')',s.c),Box('ratxa màxima',s.m)]}
  ${h.type!=='bool'&&!h.excl&&[Box('total '+h.unit,num(sum(p))),Box('mitjana per registre',num(mean(p))),Box('total històric',num(sum(all)))]}</div>
  <${Chart} pts=${p} a=${a} b=${t} goal=${h.excl&&!h.min?null:target(h)}/>
  <details><summary>Historial (${all.length})</summary>${[...all].reverse().slice(0,60).map(q=>html`<div class="row mut" key=${q.x}><span class="grow">${fmt(q.x,{day:'numeric',month:'short',year:'numeric'})}</span>${h.type==='bool'?(q.v?'Sí':'No'):num(q.v)+' '+h.unit}</div>`)}${all.length>60&&html`<p class="mut">Es mostren els 60 més recents; l’exportació els inclou tots.</p>`}</details></div>`})}`}
function Month({d}){const[m,setM]=useState(now().slice(0,7)),a=m+'-01',b=mEnd(a),pb=add(a,-1),pa=mStart(pb),t=now();
 const rows=d.habits.map(h=>{const u=units(d,h),get=(x,y)=>rate(closed(u,x,y));return{h,r:h.excl?null:get(a,b),q:h.excl?null:get(pa,pb),s:streaks(closed(u,a,b)),n:closed(u,a,b),o:closed(u,pa,pb),p:values(d,h,a,b<t?b:t),pp:values(d,h,pa,pb)}});
 const glob=k=>rate(rows.filter(x=>!x.h.excl).flatMap(x=>x[k])),g=glob('n'),pg=glob('o'),rk=rows.filter(x=>x.r!=null).sort((x,y)=>y.r-x.r),top=Math.max(0,...rows.filter(x=>!x.h.excl).map(x=>x.s.m));
 const diff=(x,y,f)=>x==null||y==null?'sense comparació':(x-y>=0?'+':'')+num((x-y)*f);
 return html`<p><input type="month" aria-label="Mes" value=${m} onChange=${e=>e.target.value&&setM(e.target.value)}/></p><div class="card"><div class="stats">${Box('compliment',pct(g))}${Box('punts vs. mes anterior',diff(g,pg,100))}${Box('ratxa màxima del mes',top)}</div>
 ${rk.length>1&&rk[0].r!==rk.at(-1).r?html`<div>Millor: <b>${rk[0].h.name}</b> (${pct(rk[0].r)})<br/>Pitjor: <b>${rk.at(-1).h.name}</b> (${pct(rk.at(-1).r)})</div>`:html`<div class="mut">Encara no hi ha prou diferències per triar el millor i el pitjor.</div>`}</div>
 ${rows.map(x=>html`<div class="card" key=${x.h.id}><b>${x.h.name}</b><div class="mut">${!x.h.excl&&`Compliment ${pct(x.r)} (${diff(x.r,x.q,100)} punts). Ratxa màx. ${x.s.m}. `}${x.h.type!=='bool'&&`${x.h.excl?'':`Total ${num(sum(x.p))} ${x.h.unit}. `}Mitjana ${num(mean(x.p))} ${x.h.unit} (${diff(mean(x.p),mean(x.pp),1)}).`}</div></div>`)}`}
function Corr({d}){const[x,setX]=useState(d.habits[0]?.id),[y,setY]=useState(d.habits[4]?.id||d.habits[0]?.id),[n,setN]=useState(90);
 const A=d.habits.find(h=>h.id===x)||d.habits[0],B=d.habits.find(h=>h.id===y)||d.habits[0];if(!A)return html`<p>Afegeix hàbits per comparar-los.</p>`;
 const pts=range(add(now(),1-n),now()).filter(k=>val(d,A,k)!=null&&val(d,B,k)!=null&&!paused(d,A,k)&&!paused(d,B,k)).map(k=>[val(d,A,k),val(d,B,k),k]);
 const r=pts.length>=10&&A!==B?pearson(pts):null,sc=i=>{const v=pts.map(p=>p[i]),lo=Math.min(...v),sp=Math.max(...v)-lo;return q=>sp?(q-lo)/sp:.5},X=pts.length&&sc(0),Y=pts.length&&sc(1);
 return html`<${Seg} o=${[7,30,90,365].map(v=>[v,v+' dies'])} v=${n} set=${setN}/><div class="row"><${Pick} d=${d} v=${A.id} set=${setX} label="Hàbit horitzontal"/><${Pick} d=${d} v=${B.id} set=${setY} label="Hàbit vertical"/></div>
 <div class="card"><p><b>${pts.length}</b> observacions (dies amb les dues dades). ${A===B?'Tria dos hàbits diferents.':pts.length<10?'En calen almenys 10 per calcular la correlació.':r==null?'Un dels hàbits no varia: no es pot calcular.':html`Coeficient de Pearson <b>r = ${r.toFixed(2)}</b>. ${pts.length<30?'Mostra petita: resultat orientatiu. ':''}Una correlació no implica causalitat.`}</p>
 ${pts.length>0&&html`<svg viewBox="0 0 320 200" role="img" aria-label="Diagrama de dispersió"><path d="M10 5V190H315" fill="none" stroke="var(--line)"/>${pts.map(p=>html`<circle key=${p[2]} cx=${18+X(p[0])*290} cy=${182-Y(p[1])*170} r="4" fill="var(--acc)" opacity=".55"/>`)}</svg><div class="mut">Horitzontal: ${A.name}. Vertical: ${B.name}.</div>`}</div>`}
function Stats({d,set}){const[m,setM]=useState('h');return html`<h1>Estadístiques</h1><${Seg} o=${[['h','Per hàbit'],['m','Resum mensual'],['c','Correlacions'],['o','Objectius'],['a','Assoliments']]} v=${m} set=${setM}/><${({h:PerHabit,m:Month,c:Corr,o:Goals,a:Achievements})[m]} d=${d} set=${set}/>`}
function Editor({h,save,close}){const[f,setF]=useState(h),isNew=!h.name,set=o=>setF({...f,...o}),fq=o=>set({freq:{...f.freq,...o}});
 const bad=!f.name.trim()?'Cal un nom.':f.type!=='bool'&&!(f.excl&&!f.min)&&!(f.min>0&&f.ideal>=f.min)?'El mínim ha de ser més gran que 0 i l’ideal igual o superior.':f.freq.k==='days'&&!f.freq.days.length?'Tria almenys un dia.':f.freq.k[0]==='x'&&!(f.freq.x>=1&&f.freq.x<=(f.freq.k==='xweek'?7:31))?'Nombre de cops no vàlid.':'';
 return html`<div class="modal" role="dialog" aria-modal="true" aria-label="Editar hàbit" onKeyDown=${e=>e.key==='Escape'&&close()}><div><h1>${isNew?'Nou hàbit':'Edita l’hàbit'}</h1>
 <label>Nom<input autoFocus value=${f.name} onChange=${e=>set({name:e.target.value})}/></label>
 <label>Tipus<select disabled=${!isNew} value=${f.type} onChange=${e=>set({type:e.target.value,min:1,ideal:e.target.value==='count'?2:1})}><option value="bool">Sí / no</option><option value="num">Numèric</option><option value="count">Comptador</option></select></label>
 ${f.type!=='bool'&&html`<label>Unitat<input value=${f.unit} onChange=${e=>set({unit:e.target.value})}/></label><label>Objectiu mínim <${Num} v=${f.min} set=${v=>set({min:v||0})} label="Mínim"/></label><label>Objectiu ideal <${Num} v=${f.ideal} set=${v=>set({ideal:v||0})} label="Ideal"/></label>`}
 <label>Freqüència<select value=${f.freq.k} onChange=${e=>fq({k:e.target.value})}>${[['daily','Cada dia'],['weekly','Setmanal (total de la setmana)'],['monthly','Mensual (total del mes)'],['days','Dies concrets'],['xweek','X cops per setmana'],['xmonth','X cops per mes']].map(([k,l])=>html`<option key=${k} value=${k}>${l}</option>`)}</select></label>
 ${f.freq.k==='days'&&html`<div class="seg">${WD.map((w,i)=>html`<button key=${w} class=${f.freq.days.includes(i)?'on':''} aria-pressed=${f.freq.days.includes(i)} onClick=${()=>fq({days:f.freq.days.includes(i)?f.freq.days.filter(x=>x!==i):[...f.freq.days,i]})}>${w}</button>`)}</div>`}
 ${f.freq.k[0]==='x'&&html`<label>Cops <${Num} v=${f.freq.x} set=${v=>fq({x:v||0})} label="Cops"/></label>`}
 <label><input type="checkbox" checked=${f.excl} onChange=${e=>set({excl:e.target.checked})}/> Exclou del compliment global</label>
 ${!isNew&&html`<p class="mut">Canviar objectius o freqüència recalcula també l’historial.</p>`}<p class="bad" role="alert">${bad}</p>
 <div class="row"><button class="on" disabled=${!!bad} onClick=${()=>save({...f,name:f.name.trim()})}>Desa l’hàbit</button><button onClick=${close}>Cancel·la</button></div></div></div>`}
function Config({d,set,replace}){const[ed,setEd]=useState(null),[ask,setAsk]=useState(''),[p,setP]=useState({hid:'*',from:now(),to:now()}),[msg,setMsg]=useState(''),[txt,setTxt]=useState('');
 const hs=d.habits,move=(i,n)=>{const l=[...hs];[l[i],l[i+n]]=[l[i+n],l[i]];set({...d,habits:l})};
 const del=id=>{const logs={};for(const[k,v]of Object.entries(d.logs)){const c={...v};delete c[id];if(Object.keys(c).length)logs[k]=c}set({...d,logs,goals:d.goals.map(g=>{if(g.hid!==id)return g;const v=gval(d,g),k=now()<Y1?now():Y1;return{...g,hid:'',entries:v?{[k]:v}:{}}}),habits:hs.filter(h=>h.id!==id),pauses:d.pauses.filter(x=>x.hid!==id)})};
 const exp=async()=>{const data=JSON.stringify(d,null,1);try{await saveFile(data,`habits-2027-${now()}.json`);setMsg('Còpia generada. Comprova que el fitxer s’ha desat.')}catch(e){setTxt(data);setMsg('No s’ha desat el fitxer. Pots copiar el text de sota.')}};
 const imp=s=>{try{const n=JSON.parse(s);if(!valid(n))throw 0;setAsk('imp');setTxt(s);setMsg(`Còpia vàlida: ${n.habits.length} hàbits, ${Object.keys(n.logs).length} dies. Substituirà les dades actuals.`)}catch(e){setMsg('Aquest text no és una còpia vàlida d’aquesta aplicació.')}};
 return html`<h1>Configuració</h1><h2>Hàbits</h2>${hs.map((h,i)=>html`<div class="card row" key=${h.id}><b class="grow">${h.name}</b><button disabled=${!i} aria-label=${'Puja '+h.name} onClick=${()=>move(i,-1)}>↑</button><button disabled=${i===hs.length-1} aria-label=${'Baixa '+h.name} onClick=${()=>move(i,1)}>↓</button><button onClick=${()=>setEd(h)}>Edita</button><button class="bad" onClick=${()=>ask===h.id?del(h.id):setAsk(h.id)}>${ask===h.id?'Confirma: esborra historial':'Elimina'}</button></div>`)}
 <button class="on" onClick=${()=>setEd(H('h'+Date.now(),'','bool','','daily',1,1,{start:now()}))}>Afegeix un hàbit</button>
 <h2 style=${{marginTop:18}}>Descans i vacances</h2><div class="card"><${Pick} d=${d} v=${p.hid} set=${v=>setP({...p,hid:v})} all=${['*','Tots els hàbits']} label="Hàbit a pausar"/><div class="row">Del <input type="date" aria-label="Inici" value=${p.from} onChange=${e=>setP({...p,from:e.target.value})}/> al <input type="date" aria-label="Final" value=${p.to} onChange=${e=>setP({...p,to:e.target.value})}/><button class="on" disabled=${!p.from||!p.to||p.to<p.from} onClick=${()=>set({...d,pauses:[...d.pauses,{...p,id:Date.now()}]})}>Pausa</button></div>
 ${d.pauses.map(x=>html`<div class="row" key=${x.id}><span class="grow">${hs.find(h=>h.id===x.hid)?.name||'Tots'}: ${fmt(x.from)} a ${fmt(x.to)} ${x.to.slice(0,4)}</span><button onClick=${()=>set({...d,pauses:d.pauses.filter(y=>y.id!==x.id)})}>Treu la pausa</button></div>`)}</div>
 <${Colors} d=${d} set=${set}/><${Install}/><h2>Aparença</h2><${Seg} o=${[['auto','Automàtic'],['light','Clar'],['dark','Fosc']]} v=${d.theme} set=${theme=>set({...d,theme})}/>
 <h2>Còpies de seguretat</h2><div class="card"><div class="row"><button class="on" onClick=${exp}>Exporta JSON</button><label style=${{margin:0}}>Importa <input type="file" accept=".json,application/json" onChange=${e=>{const f=e.target.files[0];f&&f.text().then(imp);e.target.value=''}}/></label></div>
 <textarea aria-label="Text JSON" placeholder="També pots enganxar aquí una còpia JSON" value=${txt} onChange=${e=>{setTxt(e.target.value);setAsk('')}}/><p role="status">${msg}</p><div class="row"><button disabled=${!txt} onClick=${()=>imp(txt)}>Comprova el text</button>${ask==='imp'&&html`<button class="on" onClick=${()=>{replace(JSON.parse(txt));setAsk('');setTxt('');setMsg('Còpia importada.')}}>Substitueix les dades</button>`}
 <button class="bad" onClick=${()=>{if(ask==='all'){replace(fresh());setAsk('');setMsg('Dades esborrades.')}else setAsk('all')}}>${ask==='all'?'Confirma: esborra-ho tot':'Esborra totes les dades'}</button></div></div>
 ${ed&&html`<${Editor} h=${ed} close=${()=>setEd(null)} save=${h=>{set({...d,habits:hs.some(x=>x.id===h.id)?hs.map(x=>x.id===h.id?h:x):[...hs,h]});setEd(null)}}/>`}`}
const TABS=[['avui','Avui','M3 9v6M6 6v12M18 6v12M21 9v6M6 12h12'],['calendari','Calendari','M4 6h16v15H4zM4 11h16M8 3v5M16 3v5'],['estiraments','Estiraments','M12 3a2 2 0 1 0 .01 0M4 8l8 2 8-2M12 10v5M12 15l-5 6M12 15l5 6'],['estadistiques','Estadístiques','M4 20h16M7 20v-7M12 20V5M17 20v-11'],['config','Configuració','M12 9a3 3 0 1 0 .01 0M10.5 3h3l.5 2.5 2 1.2 2.4-.9 1.5 2.6-1.9 1.700v2.400l1.900 1.700-1.500 2.600-2.400-.900-2 1.200-.500 2.500h-3l-.500-2.500-2-1.200-2.400.900-1.500-2.600 1.900-1.700v-2.400L4.100 8.400l1.500-2.600 2.400.900 2-1.200z']];
function App(){const[d,setD]=useState(load),[tab,setTab]=useState(()=>location.hash.slice(1)||'avui'),[day,setDay]=useState(now),[err,setErr]=useState(''),[lock,setLock]=useState(corrupt),skip=useRef(true);
 useEffect(()=>{navigator.storage?.persist?.().catch(()=>{});let last=now();const vis=()=>{const t=now();if(t!==last){const old=last;setDay(x=>x===old?t:x);last=t}};document.addEventListener('visibilitychange',vis);const h=()=>setTab(location.hash.slice(1)||'avui'),s=e=>{if(e.key===KEY&&e.newValue){try{const n=JSON.parse(e.newValue);if(valid(n)){skip.current=true;setD(up(n))}}catch(x){}}};addEventListener('hashchange',h);addEventListener('storage',s);return()=>{removeEventListener('hashchange',h);removeEventListener('storage',s);document.removeEventListener('visibilitychange',vis)}},[]);
 useEffect(()=>{if(d.theme==='auto')delete document.documentElement.dataset.theme;else document.documentElement.dataset.theme=d.theme;document.querySelector('meta[name=theme-color]').content=getComputedStyle(document.documentElement).getPropertyValue('--bg').trim()},[d.theme]);
 useEffect(()=>{if(lock)return;if(skip.current){skip.current=false;try{if(localStorage.getItem(KEY))return}catch(e){}}try{localStorage.setItem(KEY,JSON.stringify(d));setErr('')}catch(e){setErr('No s’ha pogut desar en aquest navegador. Exporta una còpia des de Configuració.')}},[d,lock]);
 const[toast,setToast]=useState('');
 useEffect(()=>{if(lock)return;const n=earned(d).filter(id=>!d.ach[id]);if(!n.length)return;setD(o=>({...o,ach:{...o.ach,...Object.fromEntries(n.map(id=>[id,now()]))}}));setToast(ACH.filter(a=>n.includes(a[0])).map(a=>a[1]).join(', '))},[d,lock]);
 useEffect(()=>{if(!toast)return;const t=setTimeout(()=>setToast(''),5000);return()=>clearTimeout(t)},[toast]);
 const log=(k,id,v)=>setD(o=>{const c={...o.logs[k]};if(v==null)delete c[id];else c[id]=v;const logs={...o.logs,[k]:c};if(!Object.keys(c).length)delete logs[k];return{...o,logs}});
 const go=t=>{setTab(t);try{location.hash=t}catch(e){}scrollTo(0,0)};
 const p={d,day,setDay};
 return html`<main>${lock&&html`<p class="bad" role="alert">Les dades desades estan malmeses i no s’han sobreescrit. Importa una còpia o esborra les dades a Configuració.</p>`}${err&&html`<p class="bad" role="alert">${err}</p>`}
 ${tab==='calendari'?html`<${Calendar} ...${p} open=${x=>{setDay(x);go('avui')}}/>`:tab==='estadistiques'?html`<${Stats} d=${d} set=${setD}/>`:tab==='estiraments'?html`<${Stretch} d=${d} set=${setD}/>`:tab==='config'?html`<${Config} d=${d} set=${setD} replace=${n=>{skip.current=false;setLock(false);setD(up(n))}}/>`:html`<${Today} ...${p} log=${log}/>`}</main>
 <div role="status">${toast&&html`<button class="card toast" onClick=${()=>setToast('')}>🏆 Assoliment desbloquejat: <b>${toast}</b></button>`}</div>
 <nav aria-label="Menú principal">${TABS.map(([k,l,ic])=>html`<button key=${k} class=${tab===k?'on':''} aria-current=${tab===k?'page':undefined} onClick=${()=>go(k)}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d=${ic}/></svg><span>${l}</span></button>`)}</nav>`}
ReactDOM.createRoot(document.getElementById('root')).render(html`<${App}/>`);

if('serviceWorker' in navigator)addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
