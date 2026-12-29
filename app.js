{
const BOOKS='Genesis,Exodus,Leviticus,Numbers,Deuteronomy,Joshua,Judges,Ruth,1 Samuel,2 Samuel,1 Kings,2 Kings,1 Chronicles,2 Chronicles,Ezra,Nehemiah,Esther,Job,Psalms,Proverbs,Ecclesiastes,Song of Solomon,Isaiah,Jeremiah,Lamentations,Ezekiel,Daniel,Hosea,Joel,Amos,Obadiah,Jonah,Micah,Nahum,Habakkuk,Zephaniah,Haggai,Zechariah,Malachi,Matthew,Mark,Luke,John,Acts,Romans,1 Corinthians,2 Corinthians,Galatians,Ephesians,Philippians,Colossians,1 Thessalonians,2 Thessalonians,1 Timothy,2 Timothy,Titus,Philemon,Hebrews,James,1 Peter,2 Peter,1 John,2 John,3 John,Jude,Revelation'.split(',');
const NT=39;
// Spine colors: background, text
const SPINES=[['#E3DED5','#3B332E'],['#774839','#fff'],['#F3F3F1','#3B332E'],['#A6A6A6','#2E2520'],['#1D3B59','#fff'],['#fff','#2E5A87']];
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const plain=s=>s.toLowerCase().replace(/[’‘]/g,"'").replace(/[“”]/g,'"').replace(/[–—]/g,'-');
const day=(d,o)=>new Date(d+'T12:00').toLocaleDateString('en-US',o);
const long=d=>day(d,{month:'long',day:'numeric',year:'numeric'});
const short=d=>day(d,{month:'short',day:'numeric',year:'numeric'});
const bible=p=>'https://www.biblegateway.com/passage/?search='+encodeURIComponent(p.replace(/–/g,'-'))+'&version=NIV';
const showSeries=s=>s.s&&!plain(s.t).includes(plain(s.s))?s.s:'';
const F={q:'',theme:'',series:'',year:'',sort:'new',book:'',before:''};
let ALL=[],listTop=0,started=false;

const save=()=>{try{sessionStorage.setItem('archive',JSON.stringify(F))}catch{}};
const load=()=>{try{Object.assign(F,JSON.parse(sessionStorage.getItem('archive')||'{}'))}catch{}};
// "enemies" also finds "enemy", and "prayers" finds "prayer"
const stem=x=>x.length<5||/\d/.test(x)?x:x.replace(/(ies|y|s)$/,'');
const words=()=>plain(F.q).split(/\s+/).filter(Boolean).map(stem);

function found(skip){
  const w=words();
  return ALL.filter(s=>w.every(x=>s.blob.includes(x))
    &&(!F.theme||s.h.includes(F.theme))&&(!F.series||s.s===F.series)&&(!F.year||s.d.startsWith(F.year))
    &&(skip==='book'||F.book===''||s.r.some(r=>r[0]===+F.book)));
}
// Bible order lists a study once for each chapter it covers, so every study on a passage sits together
const inBible=a=>a.flatMap(s=>{
  const seen={};
  s.r.forEach((r,i)=>{if(F.book!==''&&r[0]!==+F.book)return;const k=r[0]+'.'+r[1];if(!seen[k]||r[2]<seen[k].at[2])seen[k]={s,at:r,i}});
  return Object.values(seen);
}).sort((x,y)=>x.at[0]-y.at[0]||x.at[1]-y.at[1]||x.at[2]-y.at[2]||(x.s.d<y.s.d?-1:1));
function sorted(a){
  const byDate=(x,y)=>x.d<y.d?-1:1;
  if(F.sort==='old')return a.sort(byDate);
  if(F.sort==='title')return a.sort((x,y)=>x.t.replace(/^\W+/,'').localeCompare(y.t.replace(/^\W+/,''),'en',{numeric:true})||byDate(x,y));
  return a.sort((x,y)=>byDate(y,x));
}
function light(text,w){
  if(!w.length)return esc(text);
  const low=plain(text),on=new Uint8Array(text.length);
  for(const x of w)for(let i=low.indexOf(x);i>-1;i=low.indexOf(x,i+x.length)){let e=i+x.length;while(/[a-z]/.test(x.slice(-1))&&/[a-z]/.test(low[e]||''))e++;on.fill(1,i,e)}
  let out='',i=0;
  while(i<text.length){let j=i;while(j<text.length&&on[j]===on[i])j++;const t=esc(text.slice(i,j));out+=on[i]?`<mark>${t}</mark>`:t;i=j}
  return out;
}
function row(s,w,i){
  const front=plain(s.t+' '+s.s+' '+s.p.join(' ')+' '+s.h.join(' '));
  let hit='';
  if(w.length&&!w.every(x=>front.includes(x))){
    const q=s.qs.find(q=>w.every(x=>plain(q).includes(x)))||s.qs.find(q=>w.some(x=>!front.includes(x)&&plain(q).includes(x)));
    hit=q?`<span class="hit">${light(q,w)}</span>`:`<span class="hit">Tags: ${light(s.k.join(', '),w)}</span>`;
  }
  const ser=showSeries(s);
  return `<li><a href="#study-${s.d}"><time datetime="${s.d}">${short(s.d)}</time><span><b>${light(s.t,w)}</b>${ser?`<small>${light(ser,w)}</small>`:''}</span><span>${s.p.map((p,n)=>n===i&&s.p.length>1?`<strong>${light(p,w)}</strong>`:light(p,w)).join('; ')}<small>${light(s.h.join(', '),w)}</small></span>${hit}</a></li>`;
}
function shelf(id,from,to,counts){
  const live=ALL.reduce((m,s)=>{for(const b of new Set(s.r.map(r=>r[0])))m[b]=(m[b]||0)+1;return m},{});
  $(id).innerHTML=BOOKS.map((b,i)=>[b,i]).filter(([,i])=>i>=from&&i<to&&live[i]).map(([b,i],n)=>{
    const [bg,fg]=SPINES[(i*7+n)%SPINES.length],h=(innerWidth>720?104:92)+(i*13)%28,c=counts[i]||0;
    return `<button data-book="${i}" aria-pressed="${F.book===String(i)}" aria-label="${b}, ${c} ${c===1?'study':'studies'}" title="${b}: ${c}" style="width:${26+Math.round(live[i]*1.5)}px;height:${h}px;background:${bg};color:${fg};${c?'':'opacity:.3'}">${b}</button>`}).join('');
  $(id).classList.toggle('picked',F.book!=='');
}
// Picking a book switches to chapter and verse order; putting it back restores the earlier sort
function pick(book){
  if(book!==''&&F.book===''){F.before=F.sort;F.sort='bible'}
  if(book===''&&F.book!==''&&F.before){if(F.sort==='bible')F.sort=F.before;F.before=''}
  F.book=book;$('sort').value=F.sort;
}
function draw(){
  const w=words(),a=found(),counts={};
  const rows=F.sort==='bible'?inBible(a):sorted(a).map(s=>({s}));
  for(const s of found('book'))for(const b of new Set(s.r.map(r=>r[0])))counts[b]=(counts[b]||0)+1;
  const keep=['ot','nt'].map(i=>$(i).scrollLeft),at=document.activeElement?.dataset?.book;
  shelf('ot',0,NT,counts);shelf('nt',NT,66,counts);
  ['ot','nt'].forEach((i,n)=>$(i).scrollLeft=keep[n]);
  if(at)document.querySelector(`[data-book="${at}"]`)?.focus({preventScroll:true});
  const some=F.q||F.theme||F.series||F.year||F.book!=='';
  $('count').textContent=(some?`${a.length} of ${ALL.length} studies`:`${ALL.length} studies`)+(F.book!==''?` in ${BOOKS[F.book]}`:'');
  $('clear').hidden=!some;
  const group=F.sort==='bible'?({at})=>F.book===''?BOOKS[at[0]]:BOOKS[at[0]].replace('Psalms','Psalm')+' '+at[1]:F.sort==='title'?()=>'':({s})=>s.d.slice(0,4);
  let html='',was=null;
  for(const x of rows){const g=group(x);if(g!==was){html+=(was===null?'':'</ol>')+(g?`<h2>${g}</h2>`:'')+'<ol>';was=g}html+=row(x.s,w,x.i)}
  $('list').innerHTML=a.length?html+'</ol>':`<div class="none"><h2 style="border:0">No studies match</h2><p>Try fewer words, or clear the book, theme, series or year you picked.</p></div>`;
  save();
}
function open(s){
  let n=0;const ser=showSeries(s),mates=s.s?ALL.filter(x=>x.s===s.s):[];
  const parts=s.q.map(c=>`<section><h2>${esc(c.h)}</h2>${c.l?`<p class="lead">${esc(c.l)}</p>`:''}<ol>${(c.q||[]).map(q=>`<li class="qq"><span>${++n}.</span><div>${esc(q)}</div></li>`).join('')}</ol>${c.i?`<img src="img/${esc(c.i.f)}" alt="${esc(c.i.a)}">`:''}${c.n?`<p>${esc(c.n)}</p>`:''}</section>`).join('');
  const x=s.x?`<section class="cov"><h2>${esc(s.x.heading)}</h2>${s.x.intro?`<p>${esc(s.x.intro)}</p>`:''}<ul>${(s.x.items||[]).map(i=>`<li>${esc(i)}</li>`).join('')}</ul>${s.x.close?`<p>${esc(s.x.close)}</p>`:''}</section>`:'';
  $('study').innerHTML=`<div class="crumb"><div class="in"><a href="#" id="back">All studies</a></div></div>
  <header class="blue"><div class="in head"><img src="img/logo-white.png" width="360" height="398" alt="Murray Hill Church">
   <div>${ser?`<p class="ser">${esc(ser)}</p>`:''}<h1 id="name" tabindex="-1">${esc(s.t)}</h1>
   <p>${s.p.length>1?'Scriptures':'Scripture'}: ${s.p.map(p=>`<a href="${esc(bible(p))}" target="_blank" rel="noopener">${esc(p)}</a>`).join(', ')}</p>
   <p>${s.h.length>1?'Themes':'Theme'}: ${s.h.map(h=>`<a href="#" data-theme-pick="${esc(h)}">${esc(h)}</a>`).join(', ')}</p></div>
   <div class="when">${long(s.d)}</div></div></header>
  <main class="in"><div class="act">${s.v?`<a class="main" href="${esc(s.v)}" target="_blank" rel="noopener">Watch the message</a>`:s.a?`<a class="main" href="${esc(s.a)}" target="_blank" rel="noopener">Listen to the message</a>`:''}<a href="files/${encodeURIComponent(s.f)}" download id="pdf">Download PDF</a><button id="print">Print</button><button id="copy">Copy link</button></div>
  <div class="cols"><article class="body">${parts}${x}</article>
  ${mates.length>1?`<nav class="more" aria-label="Series"><h2>${esc(s.s)}</h2><ol>${mates.map(m=>`<li>${m===s?`<strong aria-current="page"><span>${short(m.d)}</span><span>${esc(m.t)}</span></strong>`:`<a href="#study-${m.d}"><span>${short(m.d)}</span><span>${esc(m.t)}</span></a>`}</li>`).join('')}</ol></nav>`:''}</div></main>`;
  document.title=s.t+' | LIFEgroup Study Archive';
  $('print').onclick=()=>window.print();
  $('copy').onclick=async e=>{try{await navigator.clipboard.writeText(location.href);e.target.textContent='Copied'}catch{e.target.textContent='Copy it from the address bar'}setTimeout(()=>e.target.textContent='Copy link',2500)};
}
function route(){
  const m=/^#study-(\d{4}-\d\d-\d\d)$/.exec(location.hash),s=m&&ALL.find(x=>x.d===m[1]);
  if(s){
    if(!$('home').hidden)listTop=scrollY;
    open(s);$('home').hidden=true;$('study').hidden=false;scrollTo(0,0);if(started)$('name').focus({preventScroll:true});
  }else{
    $('study').hidden=true;$('home').hidden=false;document.title='LIFEgroup Study Archive';draw();scrollTo(0,listTop);
  }
  started=true;
}
const fill=(id,vals,by)=>{for(const v of vals){const o=document.createElement('option');o.value=v;o.textContent=`${v} (${ALL.filter(by(v)).length})`;$(id).append(o)}$(id).value=F[id]};

fetch('studies.json').then(r=>{if(!r.ok)throw 0;return r.json()}).then(d=>{
  ALL=d;
  for(const s of ALL){s.qs=s.q.flatMap(c=>c.q||[]).filter(q=>!/^(Are there any lingering questions|What is the eternal principle|What did (this|these) passages? mean)/.test(q));s.blob=plain([s.t,s.s,...s.p,...s.h,...s.k,long(s.d),...s.qs].join(' \n '))}
  load();
  fill('theme',[...new Set(ALL.flatMap(s=>s.h))].sort(),v=>s=>s.h.includes(v));
  fill('series',[...new Set(ALL.map(s=>s.s).filter(Boolean))].sort((a,b)=>a.replace(/^\W+/,'').localeCompare(b.replace(/^\W+/,''))),v=>s=>s.s===v);
  fill('year',[...new Set(ALL.map(s=>s.d.slice(0,4)))].reverse(),v=>s=>s.d.startsWith(v));
  $('q').value=F.q;$('sort').value=F.sort;
  let t;$('q').addEventListener('input',e=>{F.q=e.target.value.trim();clearTimeout(t);t=setTimeout(draw,120)});
  for(const id of['theme','series','year','sort'])$(id).addEventListener('change',e=>{F[id]=e.target.value;if(id==='series'&&F.series&&F.sort==='new')$('sort').value=F.sort='old';draw()});
  document.addEventListener('click',e=>{
    const b=e.target.closest('[data-book]'),p=e.target.closest('[data-theme-pick]');
    if(b){pick(F.book===b.dataset.book?'':b.dataset.book);draw();if(F.book!==''&&$('list').getBoundingClientRect().top>innerHeight-160)$('count').scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})}
    if(p){e.preventDefault();pick('');Object.assign(F,{q:'',series:'',year:'',theme:p.dataset.themePick});$('q').value='';$('series').value='';$('year').value='';$('theme').value=F.theme;listTop=0;location.hash='';}
    if(e.target.id==='back'){e.preventDefault();location.hash=''}
  });
  $('clear').onclick=()=>{pick('');Object.assign(F,{q:'',theme:'',series:'',year:''});for(const i of['q','theme','series','year'])$(i).value='';draw()};
  addEventListener('hashchange',route);
  route();
}).catch(()=>{$('count').textContent='The studies didn’t load. Refresh the page to try again.'});
}
