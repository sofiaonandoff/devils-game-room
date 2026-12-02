/* =================== 5일차 감옥 매치: 수식의 탑 =================== */
{
const rnd=DR.rnd,shuffle=DR.shuffle;
let root,G;
const $=s=>root.querySelector(s);
const on=(id,f)=>{const e=root.querySelector('#'+id);if(e)e.onclick=f};
const GOAL=7,THINK=60,EXTRA=12,BUILD=60;
// 양면 블록: 앞면은 숫자, 뒷면은 기호+숫자. 탑에는 블록마다 한쪽 면만 보인다.
// 탑 칸의 값 = id*2 + 면 (0: 숫자 면, 1: 기호 면)
function makeBlocks(){
  const ops=shuffle([['+',2+rnd(5)],['+',2+rnd(6)],['+',1+rnd(4)],['−',1+rnd(4)],['−',2+rnd(5)],['−',1+rnd(3)],['×',2],['×',3],['×',2]]);
  const nums=shuffle([1,2,3,4,5,6,7,8,9]);
  const all=nums.map((n,i)=>({id:i,n,op:ops[i][0],v:ops[i][1]}));
  const st=[[],[],[]];shuffle(all.slice()).forEach((b,i)=>st[i<3?i:rnd(3)].push(b.id*2+(Math.random()<.65?1:0)));
  return {blocks:all,st};
}
const blk=c=>G.blocks[c>>1],face=c=>c&1;
const lab=c=>{const b=blk(c);return face(c)?b.op+b.v:String(b.n)};
const back=c=>{const b=blk(c);return face(c)?String(b.n):b.op+b.v};
const key=st=>st.map(s=>s.join(',')).join('|');
// 탑 하나의 값: 맨 위는 숫자 면, 나머지는 기호 면. 위에서 아래로 읽고 ×가 먼저.
function towerVal(s){
  if(!s.length)return null;const seq=s.slice().reverse();
  if(face(seq[0])!==0||seq.slice(1).some(c=>face(c)!==1))return null;
  const terms=[];let cur=blk(seq[0]).n,sign=1;
  for(const c of seq.slice(1)){const b=blk(c);if(b.op=='×')cur*=b.v;else{terms.push(sign*cur);sign=b.op=='+'?1:-1;cur=b.v}}
  terms.push(sign*cur);return terms.reduce((a,b)=>a+b,0);
}
// 이동: 위에서 k개를 집어 다른 탑에 그대로 또는 뒤집어 놓기, 또는 제자리에서 뒤집기 (모두 1회)
function moves(st){const r=[];st.forEach((s,i)=>{for(let k=1;k<=s.length;k++){r.push([i,k,i,1]);for(let j=0;j<3;j++)if(j!=i){r.push([i,k,j,0]);r.push([i,k,j,1])}}});return r}
function apply(st,[i,k,j,f]){const n=st.map(s=>s.slice());let part=n[i].splice(n[i].length-k,k);if(f)part=part.reverse().map(c=>c^1);n[j]=n[j].concat(part);return n}
const done=(st,H,T)=>st.some(s=>s.length==H&&towerVal(s)===T);
// 지금 상태에서 깊이 3까지 둘러보고 (층수,목표) → 최소 이동 수
function survey(st){
  const seen=new Map([[key(st),0]]);let fr=[st];const best=new Map();
  for(let d=0;d<=3;d++){const nx=[];
    fr.forEach(s=>{s.forEach(t=>{const v=towerVal(t);if(v!=null&&t.length>=2){const k=t.length+':'+v;if(!best.has(k))best.set(k,d)}});
      if(d<3)moves(s).forEach(m=>{const n=apply(s,m),kk=key(n);if(!seen.has(kk)){seen.set(kk,d+1);nx.push(n)}})});fr=nx}
  return best;
}
function solve(st,H,T,max=5){
  const prev=new Map([[key(st),null]]);let fr=[st];
  for(let d=0;d<=max;d++){const nx=[];
    for(const s of fr){if(done(s,H,T)){const path=[];let k=key(s);while(prev.get(k)){const p=prev.get(k);path.unshift(p.m);k=p.k}return path}
      if(d<max)for(const m of moves(s)){const n=apply(s,m),kk=key(n);if(!prev.has(kk)){prev.set(kk,{k:key(s),m});nx.push(n)}}}
    fr=nx;if(fr.length>60000)break}
  return null;
}
function newGame(){
  const ps=[{name:'나',you:1}].concat(shuffle(DR.BOTS.slice()).slice(0,2).map(b=>({name:b[0],skill:.45+Math.random()*.45})));
  ps.forEach((p,i)=>{p.id=i;p.score=0});
  G={ps,round:0,log:[],...makeBlocks()};nextRound();
}
const P=i=>G.ps[i],me=()=>G.ps[0];
function nextRound(){
  const lo=Math.min(...G.ps.map(p=>p.score));
  if(G.ps.some(p=>p.score>=GOAL)&&G.ps.filter(p=>p.score==lo).length==1||G.round>=30)return finish();
  G.round++;
  const best=survey(G.st),opts=[...best.entries()].filter(([k,d])=>d>=1&&d<=3).map(([k,d])=>{const [H,T]=k.split(':').map(Number);return {H,T,d}});
  if(!opts.length){Object.assign(G,makeBlocks());return nextRound()}
  const w=opts.filter(o=>o.d==2).length&&Math.random()<.6?opts.filter(o=>o.d==2):opts;const o=w[rnd(w.length)];
  Object.assign(G,{H:o.H,T:o.T,min:o.d,phase:'think',decl:[],t0:Date.now(),sel:null,att:null});
  G.ps.forEach(p=>{if(p.you)return;const mis=Math.random()>p.skill;
    p.est=Math.max(1,o.d+(mis?(Math.random()<.35?-1:1):0));p.buzzAt=(5+o.d*6+Math.random()*10)*(1.7-p.skill)*1000});
  render();tick();
}
function tick(){
  if(G.phase=='think'||G.phase=='extra'){
    const el=Date.now()-G.t0;
    G.ps.forEach(p=>{if(p.you||G.decl.some(d=>d.id==p.id))return;
      if(G.phase=='think'&&el>=p.buzzAt)declare(p.id,p.est);
      else if(G.phase=='extra'&&el>=p.extraAt&&p.est<lowest().n)declare(p.id,p.est)});
    const lim=G.phase=='think'?THINK:EXTRA,l=lim-(Date.now()-G.t0)/1000,e=$('#tc');if(e)e.textContent=Math.max(0,Math.ceil(l));
    if(l<=0){if(G.phase=='think'){G.log.unshift({t:`${G.round}R: 아무도 버저를 누르지 않았다.`});return nextRound()}return challenge()}
  }else if(G.phase=='build'){const l=BUILD-(Date.now()-G.t0)/1000,e=$('#tc');if(e)e.textContent=Math.max(0,Math.ceil(l));if(l<=0)return result(false)}
  else return;
  DR.after(tick,200);
}
const lowest=()=>G.decl.slice().sort((a,b)=>a.n-b.n||a.at-b.at)[0];
function declare(id,n){
  if(G.decl.some(d=>d.id==id))return;
  if(G.phase=='extra'&&n>=lowest().n&&!P(id).you)return;
  G.decl.push({id,n,at:Date.now(),first:!G.decl.length});
  if(G.phase=='think'){G.phase='extra';G.t0=Date.now();G.ps.forEach(p=>{if(!p.you)p.extraAt=(2+Math.random()*8)*1000})}
  render();
}
function challenge(){
  const c=lowest();G.chal=c;G.base=G.st.map(s=>s.slice());
  if(P(c.id).you){G.phase='build';G.t0=Date.now();G.used=0;render();tick();return}
  G.phase='botbuild';render();
  const path=c.n>=G.min?solve(G.st,G.H,G.T,c.n):null;
  if(!path){DR.after(()=>result(false),2200);return}
  let k=0;const step=()=>{if(k>=path.length)return result(true);G.st=apply(G.st,path[k]);G.flash=path[k][2];G.mvlog=mvText(path[k]);k++;render();DR.after(step,900)};DR.after(step,900);
}
function mvText([i,k,j,f]){return `${'ABC'[i]} 위 ${k}개 ${i==j?'제자리에서 뒤집기':(f?'뒤집어서 ':'')+'→ '+'ABC'[j]}`}
function result(ok){
  const c=G.chal,p=P(c.id),pt=c.first?1:2;p.score+=ok?pt:-pt;if(!ok)G.st=G.base;
  G.log.unshift({t:`${G.round}R 목표 ${G.T} (${G.H}층): ${p.name} ${c.n}번 선언 → ${ok?'성공':'실패'} ${ok?'+':'−'}${pt}`,c:ok?'p':'b'});
  G.phase='res';G.ok=ok;render();DR.after(nextRound,2600);
}
function finish(){
  G.phase='end';const r=G.ps.slice().sort((a,b)=>b.score-a.score),my=r.indexOf(me())+1;
  DR.record('tower',{clear:my<r.length,score:me().score,text:`${me().score}점 · ${my}위`});render();
}
function render(){
  DR.status(G.phase=='end'?'끝':`${G.round}라운드 · ${GOAL}점 먼저`);
  const can=G.phase=='build';
  const stacks=G.st.map((s,i)=>`<div class="twc ${G.flash===i?'fl':''} ${can&&G.sel&&G.sel.i!=i?'tgt':''}" data-st="${i}"><div class="tws">${s.map((c,k)=>{const sel=G.sel&&G.sel.i==i&&k>=G.sel.k;
    return `<button class="twb ${face(c)?'o':'n'} ${sel?'sel':''}" data-b="${i},${k}" ${can?'':'tabindex="-1"'} aria-label="${lab(c)}, 뒷면 ${back(c)}">${lab(c)}<small class="twk">${back(c)}</small></button>`}).join('')}</div><small>${'ABC'[i]} · ${s.length}층${towerVal(s)!=null?` = ${towerVal(s)}`:''}</small></div>`).join('');
  G.flash=null;
  let ctl='';
  if(G.phase=='think'||G.phase=='extra'){const mine=G.decl.find(d=>d.id==0),lo=G.decl.length?lowest():null;
    ctl=`${lo?`<p>${G.decl.map(d=>`<b>${P(d.id).name}</b> ${d.n}번${d.first?' (최초)':''}`).join(' · ')}</p>`:''}
    <p class="mut" style="font-size:14px">${G.phase=='think'?'몇 번 옮기면 만들 수 있을까? 버저를 누르고 이동 횟수를 선언하라.':`추가 선언 시간. 더 적은 횟수를 부르면 성공 +2 / 실패 −2.`}</p>
    ${mine?'<p class="mut">선언 완료</p>':`<div class="row">${[1,2,3,4,5].map(n=>`<button class="${G.phase=='think'?'go':''}" data-d="${n}">${n}번</button>`).join('')}</div>`}<p>남은 시간 <b id="tc">${G.phase=='think'?THINK:EXTRA}</b>초</p>`}
  else if(G.phase=='build')ctl=`<p><b>${G.chal.n}번 안에</b> 목표를 만든다. 옮긴 횟수 <b>${G.used}</b> / ${G.chal.n}</p><p class="mut" style="font-size:14px">블록을 누르면 그 위 블록까지 함께 집힌다. 그다음 옮길 탑을 누른다. 뒤집으면 순서가 거꾸로 되고 블록마다 반대 면이 보인다.</p>
  ${G.sel?`<div class="row"><button class="${G.flipMode?'go':''}" id="fm" aria-pressed="${!!G.flipMode}">${G.flipMode?'뒤집어서 옮기기 켜짐':'뒤집어서 옮기기'}</button><button id="fp">제자리에서 뒤집기</button></div>`:''}<div class="row"><button id="rs">처음 상태로</button><button id="gv">포기</button><span>남은 <b id="tc">${BUILD}</b>초</span></div>`;
  else if(G.phase=='botbuild')ctl=`<p><b>${P(G.chal.id).name}</b>가 ${G.chal.n}번 안에 도전 중…</p>${G.mvlog?`<p class="mut">${G.mvlog}</p>`:''}`;
  else if(G.phase=='res')ctl=`<div class="ann pop"><small>${P(G.chal.id).name}의 도전</small><b>${G.ok?'성공':'실패'}</b></div>`;
  else if(G.phase=='end'){const r=G.ps.slice().sort((a,b)=>b.score-a.score);ctl=`<h2>${r.at(-1).you?'최하위 — 탈락':r[0].you?'1위로 생존':'생존'}</h2><table>${r.map((p,i)=>`<tr class="${i==r.length-1?'lose':p.you?'me':''}"><td>${i+1}</td><td>${p.name}</td><td class="n">${p.score}점</td></tr>`).join('')}</table><button class="go" id="re">다시 하기</button>`}
  root.innerHTML=`<div class="grid2"><div class="card"><div class="row sp"><p class="k">${G.round}라운드</p>${G.phase!='end'?`<div class="twg"><span>목표</span><b>${G.T}</b><span>${G.H}층</span></div>`:''}</div>
  <div class="twr">${stacks}</div><div class="pop" style="margin-top:12px">${ctl}</div></div>
  <div class="stackg"><div class="card"><p class="k">점수 · ${GOAL}점이 나오면 최하위 탈락</p><table>${G.ps.map(p=>`<tr class="${p.you?'me':''}"><td>${p.name}</td><td class="n">${p.score}점</td></tr>`).join('')}</table></div>
  <div class="card"><p class="k">기록</p><ul class="log">${G.log.slice(0,8).map(l=>`<li class="${l.c||''}">${l.t}</li>`).join('')||'<li class="mut">아직 없다</li>'}</ul></div></div></div>`;
  root.querySelectorAll('[data-d]').forEach(b=>b.onclick=()=>declare(0,+b.dataset.d));
  root.querySelectorAll('[data-b]').forEach(b=>b.onclick=e=>{if(!can)return;e.stopPropagation();const [i,k]=b.dataset.b.split(',').map(Number);
    if(G.sel&&G.sel.i!=i){move(G.sel.i,G.st[G.sel.i].length-G.sel.k,i,G.flipMode?1:0);return}G.sel=G.sel&&G.sel.i==i&&G.sel.k==k?null:{i,k};render()});
  root.querySelectorAll('[data-st]').forEach(c=>c.onclick=()=>{if(!can||!G.sel)return;const j=+c.dataset.st;if(j==G.sel.i)return;move(G.sel.i,G.st[G.sel.i].length-G.sel.k,j,G.flipMode?1:0)});
  on('fm',()=>{G.flipMode=!G.flipMode;render()});on('fp',()=>{if(G.sel)move(G.sel.i,G.st[G.sel.i].length-G.sel.k,G.sel.i,1)});
  on('rs',()=>{G.st=G.base.map(s=>s.slice());G.used=0;G.sel=null;G.flipMode=false;render()});on('gv',()=>result(false));on('re',newGame);
}
function move(i,k,j,f){G.st=apply(G.st,[i,k,j,f]);G.used++;G.sel=null;G.flipMode=false;G.flash=j;
  if(done(G.st,G.H,G.T))return result(true);if(G.used>=G.chal.n)return result(false);render()}
function intro(){
  DR.status('준비');
  root.innerHTML=`<div class="card"><p class="k">5일차 감옥 매치</p><h2>수식의 탑</h2>
  <div class="rule"><ol><li>블록은 양면이다. 앞면은 숫자(<b>7</b>), 뒷면은 기호와 숫자(<b>+4</b>, <b>×3</b>, <b>−2</b>). 탑 세 개에 섞여 쌓여 있다.</li>
  <li>라운드마다 <b>목표 수</b>와 <b>층수</b>가 나온다. 그 층수의 탑을 위에서 아래로 읽은 식이 목표 수가 되면 완성. 맨 위는 숫자 면, 그 아래는 모두 기호 면이어야 하고, ×는 +·−보다 먼저 계산한다.</li>
  <li>이동 한 번 = 한 탑의 위쪽에서 원하는 만큼 블록을 집어 다른 탑 위로 옮기기. 옮기면서 <b>위아래를 뒤집을</b> 수 있고, 옮기지 않고 <b>제자리에서 뒤집는</b> 것도 1회 이동이다. 뒤집으면 순서가 거꾸로 되고 블록마다 반대 면이 나온다.</li>
  <li>먼저 버저를 누른 사람이 이동 횟수를 선언하면, 나머지는 ${EXTRA}초 안에 한 번씩 더 적은 횟수를 선언할 수 있다. 가장 적게 부른 사람이 직접 도전한다.</li>
  <li>최초 선언자가 도전하면 성공 +1 / 실패 −1, 추가 선언자가 도전하면 성공 +2 / 실패 −2. 탑은 다음 라운드에도 그대로 이어진다.</li>
  <li>누군가 <b>${GOAL}점</b>이 되면 끝, 그때 최하위가 탈락한다.</li></ol></div>
  <p class="mut" style="font-size:14px">3인전 (나 + 봇 2명). 블록 9개의 숫자·기호는 직접 정했고, 블록 오른쪽 아래 작은 글씨가 뒷면이다.</p><button class="go" id="go">시작</button></div>`;on('go',newGame);
}
DR.games.tower={title:'수식의 탑',start(r){root=r;intro()}};
DR.towerTest={towerVal:s=>towerVal(s)};
}

/* =================== 5일차 유배지 매치: 만국기 =================== */
{
const rnd=DR.rnd,shuffle=DR.shuffle;
let root,G;
const on=(id,f)=>{const e=root.querySelector('#'+id);if(e)e.onclick=f};
const W='#ffffff';
const FL=[
 ['프랑스','v',['#0055A4',W,'#EF4135']],['이탈리아','v',['#009246',W,'#CE2B37']],['아일랜드','v',['#169B62',W,'#FF883E']],['코트디부아르','v',['#F77F00',W,'#009E60']],
 ['벨기에','v',['#1a1a1a','#FDDA24','#EF3340']],['루마니아','v',['#002B7F','#FCD116','#CE1126']],['차드','v',['#002664','#FECB00','#C60C30']],['말리','v',['#14B53A','#FCD116','#CE1126']],
 ['기니','v',['#CE1126','#FCD116','#009460']],['나이지리아','v',['#008751',W,'#008751']],['페루','v',['#D91023',W,'#D91023']],
 ['독일','h',['#1a1a1a','#DD0000','#FFCE00']],['네덜란드','h',['#AE1C28',W,'#21468B']],['러시아','h',[W,'#0039A6','#D52B1E']],['룩셈부르크','h',['#EA141D',W,'#51ADDA']],
 ['오스트리아','h',['#ED2939',W,'#ED2939']],['헝가리','h',['#CE2939',W,'#477050']],['불가리아','h',[W,'#00966E','#D62612']],['리투아니아','h',['#FDB913','#006A44','#C1272D']],
 ['에스토니아','h',['#0072CE','#1a1a1a',W]],['예멘','h',['#CE1126',W,'#1a1a1a']],['시에라리온','h',['#1EB53A',W,'#0072C6']],['가봉','h',['#009E60','#FCD116','#3A75C4']],
 ['아르메니아','h',['#D90012','#0033A0','#F2A800']],['볼리비아','h',['#D52B1E','#F9E300','#007934']],['폴란드','h',[W,'#DC143C']],['인도네시아','h',['#CE1126',W]],['모나코','h',['#CE1126',W],1],
 ['우크라이나','h',['#0057B7','#FFD700']],['콜롬비아','h',['#FCD116','#003893','#CE1126'],[2,1,1]],['태국','h',['#A51931','#F4F5F8','#2D2A4A','#F4F5F8','#A51931'],[1,1,2,1,1]],
 ['코스타리카','h',['#002B7F',W,'#CE1126',W,'#002B7F'],[1,1,2,1,1]],['라트비아','h',['#9E3039',W,'#9E3039'],[2,1,2]],
 ['스웨덴','x',['#006AA7','#FECC00']],['핀란드','x',[W,'#002F6C']],['덴마크','x',['#C8102E',W]],['노르웨이','x',['#BA0C2F',W,'#00205B']],['아이슬란드','x',['#02529C',W,'#DC1E35']],
 ['일본','d',[W,'#BC002D'],.5],['방글라데시','d',['#006A4E','#F42A41'],.45],['팔라우','d',['#4AADD6','#FFDE00'],.45],['스위스','s',['#DA291C',W]],
 ['체코','t',[W,'#D7141A','#11457E']],['마다가스카르','b',[W,'#FC3D32','#007E3A']],['베냉','b',['#008751','#FCD116','#E8112D']],['아랍에미리트','b',['#FF0000','#00732F',W,'#1a1a1a']]
];
function flag(i,w=96){
  const [n,t,c,x]=FL[i],h=w*2/3;let s='';
  if(t=='v')s=c.map((k,j)=>`<rect x="${j*w/3}" width="${w/3+.5}" height="${h}" fill="${k}"/>`).join('');
  else if(t=='h'){const wt=Array.isArray(x)?x:c.map(()=>1),tot=wt.reduce((a,b)=>a+b,0);let y=0;s=c.map((k,j)=>{const r=`<rect y="${y}" width="${w}" height="${h*wt[j]/tot+.5}" fill="${k}"/>`;y+=h*wt[j]/tot;return r}).join('');if(x===1)s=`<g transform="scale(1 1)">${s}</g>`}
  else if(t=='x'){const a=w*.3,b=h*.18;s=`<rect width="${w}" height="${h}" fill="${c[0]}"/><rect x="${a}" width="${b}" height="${h}" fill="${c[1]}"/><rect y="${h/2-b/2}" width="${w}" height="${b}" fill="${c[1]}"/>`;
    if(c[2])s+=`<rect x="${a+b*.25}" width="${b*.5}" height="${h}" fill="${c[2]}"/><rect y="${h/2-b/4}" width="${w}" height="${b*.5}" fill="${c[2]}"/>`}
  else if(t=='d')s=`<rect width="${w}" height="${h}" fill="${c[0]}"/><circle cx="${w*x}" cy="${h/2}" r="${h*.3}" fill="${c[1]}"/>`;
  else if(t=='s')s=`<rect width="${w}" height="${h}" fill="${c[0]}"/><rect x="${w/2-h*.1}" y="${h*.2}" width="${h*.2}" height="${h*.6}" fill="${c[1]}"/><rect x="${w/2-h*.3}" y="${h*.4}" width="${h*.6}" height="${h*.2}" fill="${c[1]}"/>`;
  else if(t=='t')s=`<rect width="${w}" height="${h/2}" fill="${c[0]}"/><rect y="${h/2}" width="${w}" height="${h/2}" fill="${c[1]}"/><polygon points="0,0 ${w/2},${h/2} 0,${h}" fill="${c[2]}"/>`;
  else if(t=='b'){const st=c.slice(1);s=st.map((k,j)=>`<rect y="${j*h/st.length}" width="${w}" height="${h/st.length+.5}" fill="${k}"/>`).join('')+`<rect width="${w/(st.length==3?4:3)}" height="${h}" fill="${c[0]}"/>`}
  return `<svg class="flg" viewBox="0 0 ${w} ${h}" role="img" aria-label="국기"><rect width="${w}" height="${h}" fill="#888"/>${s}<rect width="${w}" height="${h}" fill="none" stroke="#0003"/></svg>`;
}
const ROUNDS=3,PASS=3;
function newGame(){
  const ps=[{name:'나',you:1}].concat(shuffle(DR.BOTS.slice()).slice(0,3).map(b=>({name:b[0],skill:.35+Math.random()*.5})));
  ps.forEach((p,i)=>{p.id=i;p.score=0;p.hist=[]});G={ps,round:0,only:null};nextRound();
}
const me=()=>G.ps[0];
function nextRound(){
  G.round++;const idx=shuffle([...FL.keys()]);G.shown=idx.slice(0,10);G.opts=shuffle(shuffle(G.shown.slice()).slice(0,5).concat(idx.slice(10,30)));G.pick=new Set();G.k=0;G.phase='show';render();
  const step=()=>{G.k++;if(G.k>=G.shown.length*PASS){G.phase='pick';G.t0=Date.now();render();tick();return}render();DR.after(step,1000)};DR.after(step,1000);
}
function tick(){if(G.phase!='pick')return;const l=40-(Date.now()-G.t0)/1000,e=root.querySelector('#tc');if(e)e.textContent=Math.max(0,Math.ceil(l));if(l<=0)return submit();DR.after(tick,250)}
function submit(){
  if(G.phase!='pick')return;const sh=new Set(G.shown);
  G.ps.forEach(p=>{if(!G.only||G.only.includes(p.id)){let s;if(p.you)s=[...G.pick].filter(i=>sh.has(i)).length;else{s=0;for(let i=0;i<5;i++)if(Math.random()<.25+p.skill*.55)s++}p.hist.push(s);p.score+=s;p.last=s}else p.last=null});
  G.phase='res';
  const pool=G.ps.filter(p=>!G.only||G.only.includes(p.id));
  if(G.round>=ROUNDS){const lo=Math.min(...pool.map(p=>p.score)),low=pool.filter(p=>p.score==lo);
    if(low.length>1){G.only=low.map(p=>p.id);G.tie=1}else{G.phase='end';G.out=low[0];DR.record('flags',{clear:!low[0].you,score:me().score,text:`${me().score}개 정답`})}}
  render();
}
function render(){
  DR.status(G.phase=='end'?'끝':`${G.round}${G.round>ROUNDS?' (연장)':''} 라운드`);
  let main='';
  if(G.phase=='show')main=`<p class="k">외워라 · ${Math.floor(G.k/10)+1}/${PASS}바퀴 · ${G.k%10+1} / 10</p><div class="flbig">${flag(G.shown[G.k%10],300)}</div>`;
  else if(G.phase=='pick')main=`<div class="row sp"><p class="k">방금 나온 국기 <b>5개</b>를 골라라 (${G.pick.size}/5)</p><span>남은 <b id="tc">40</b>초</span></div>
    <div class="flgrid">${G.opts.map(i=>`<button class="flb ${G.pick.has(i)?'on':''}" data-f="${i}" aria-pressed="${G.pick.has(i)}">${flag(i)}</button>`).join('')}</div>
    <button class="go" id="sb" ${G.pick.size==5?'':'disabled'} style="margin-top:10px">제출</button>`;
  else{const sh=new Set(G.shown);main=`<p class="k">${G.round}라운드 정답 · 금테가 방금 나온 국기</p><div class="flgrid">${G.opts.map(i=>`<div class="flb ${sh.has(i)?'ans':''} ${G.pick.has(i)?(sh.has(i)?'ok':'bad'):''}">${flag(i)}<small>${FL[i][0]}</small></div>`).join('')}</div>
    ${G.phase=='end'?`<div class="rule pop"><b style="font-size:20px">${G.out.you?'가장 적게 맞혔다 — 유배지에서도 탈락':'통과 — 유배지에 남는다'}</b></div><button class="go" id="re">다시 하기</button>`:`<button class="go" id="nx" style="margin-top:10px">${G.tie&&G.round>=ROUNDS?'동점자 연장전':'다음 라운드'}</button>`}`}
  root.innerHTML=`<div class="grid2"><div class="card">${main}</div><div class="stackg"><div class="card"><p class="k">유배지 매치 · ${ROUNDS}라운드 합계 최하위 1명 탈락</p>
  <table>${G.ps.map(p=>`<tr class="${p.you?'me':''} ${G.phase=='end'&&G.out===p?'lose':''}"><td>${p.name}</td><td class="mut">${p.hist.join(' + ')||'-'}</td><td class="n">${p.score}</td></tr>`).join('')}</table></div>
  <div class="card"><p class="k">방법</p><p class="mut" style="font-size:14px;margin:0">국기 10개가 1초씩 세 번 지나간다. 이어 나오는 25개에는 그중 5개만 섞여 있다. 그 5개를 고른다. 색 배열이 비슷한 함정이 섞여 있다.</p></div></div></div>`;
  root.querySelectorAll('[data-f]').forEach(b=>b.onclick=()=>{const i=+b.dataset.f;if(G.pick.has(i))G.pick.delete(i);else if(G.pick.size<5)G.pick.add(i);render()});
  on('sb',submit);on('nx',nextRound);on('re',newGame);
}
function intro(){
  DR.status('준비');
  root.innerHTML=`<div class="card"><p class="k">5일차 유배지 매치</p><h2>만국기</h2>
  <div class="rule"><ol><li>국기 10개가 1초에 하나씩, 같은 순서로 <b>세 번</b> 지나간다 (30초).</li><li>25개의 보기에는 방금 본 국기 10개 가운데 <b>5개만</b> 섞여 있다. 그 5개를 골라 표시한다. 맞힌 개수가 점수.</li>
  <li>${ROUNDS}라운드 합계가 가장 낮은 1명이 유배지에서도 탈락한다. 동점이면 동점자끼리 연장.</li></ol></div>
  <p class="mut" style="font-size:14px">4인전 (나 + 봇 3명). 국기는 단순화해 그렸다.</p><button class="go" id="go">시작</button></div>`;on('go',newGame);
}
DR.games.flags={title:'만국기',start(r){root=r;intro()}};
}

/* =================== 5일차 메인 매치: 히든 워드 =================== */
{
const rnd=DR.rnd,shuffle=DR.shuffle;
let root,G;
const $=s=>root.querySelector(s);
const on=(id,f)=>{const e=root.querySelector('#'+id);if(e)e.onclick=f};
// 숨길 단어 → 힌트 후보와 유사도(%). 방송은 AI가 계산했지만 여기서는 손으로 정한 값이다.
const RAW={
'바다':'파도 96,해변 93,바닷물 97,수평선 88,물결 86,갈매기 74,모래 70,섬 68,고래 66,등대 64,조개 63,배 60,소금 58,수영 57,여름 52,호수 50,강 48,휴가 45,하늘 38,태풍 44',
'학교':'교실 95,학생 93,선생님 91,수업 89,운동장 80,시험 78,숙제 77,졸업 75,급식 72,칠판 74,방학 66,교복 70,친구 55,공부 69,가방 45,종 40,도서관 58,입학 76',
'커피':'에스프레소 96,카페 93,원두 94,라떼 92,카페인 88,머그잔 66,아침 55,설탕 50,우유 60,녹차 58,바리스타 85,향기 48,쓴맛 62,잠 40,케이크 42,빵 38',
'겨울':'눈 92,추위 91,한겨울 97,크리스마스 80,눈사람 82,장갑 74,목도리 76,스키 70,난로 68,얼음 72,연말 63,입김 66,감기 55,코트 60,봄 52,여름 48',
'병원':'의사 94,간호사 92,환자 91,진료 89,수술 87,약 70,주사 75,응급실 95,입원 88,구급차 80,감기 50,붕대 62,침대 48,마스크 55,흰색 35,대기실 66',
'기차':'열차 97,철도 93,기차역 95,선로 90,승객 72,기관사 82,터널 64,여행 55,표 58,창문 40,도시락 50,지하철 84,속도 46,버스 62,플랫폼 86,칸 66',
'사랑':'연애 93,애정 96,연인 90,고백 86,키스 80,결혼 78,하트 82,설렘 84,이별 74,짝사랑 92,편지 55,장미 63,우정 60,가족 52,질투 66,반지 58',
'도서관':'책 92,서재 90,열람실 95,사서 93,대출 82,독서 86,조용함 70,책장 85,공부 66,시험 50,학교 58,잡지 60,신문 52,연필 38,의자 35,카드 30',
'축구':'공 86,골 90,월드컵 92,풋볼 97,선수 84,경기장 82,심판 78,잔디 70,슈팅 88,감독 72,야구 66,농구 64,응원 62,유니폼 68,호루라기 60,달리기 50',
'피아노':'건반 95,그랜드피아노 97,연주 90,악보 88,음악 86,피아니스트 94,페달 80,조율 76,바이올린 72,기타 66,합창 58,콘서트 74,손가락 55,검은색 40,흰색 38,레슨 64',
'비행기':'항공기 97,공항 92,조종사 90,날개 84,여객기 96,활주로 88,여행 62,승무원 86,하늘 70,구름 58,여권 66,기차 60,새 50,엔진 74,창가 52,멀미 48',
'고양이':'야옹이 97,새끼고양이 95,강아지 82,털 74,수염 78,발톱 72,생선 60,쥐 70,츤데레 58,반려동물 88,호랑이 66,사료 76,상자 50,털실 62,골골송 80,집사 84',
'생일':'케이크 90,생일파티 97,촛불 88,선물 86,축하 85,나이 74,미역국 82,파티 80,기념일 76,풍선 70,노래 58,친구 55,카드 60,케이크칼 64,태어남 92,돌잔치 72',
'감옥':'교도소 97,죄수 94,감방 96,수감 92,창살 86,간수 84,범죄 80,탈옥 88,재판 70,경찰 66,자유 55,벌 64,수갑 76,형벌 82,섬 30,담장 60',
'시계':'시간 92,초침 95,손목시계 97,알람 84,시곗바늘 96,분 80,벽시계 94,달력 66,타이머 82,모래시계 86,배터리 55,약속 50,해시계 78,종 52,아침 40,팔찌 58',
'우산':'비 90,양산 92,장마 84,우비 88,소나기 80,장화 76,우산꽂이 94,접이식 72,천둥 58,구름 52,빗방울 82,젖음 70,햇빛 45,바람 50,파라솔 86,손잡이 55',
'거울':'반사 92,얼굴 74,화장 78,유리 84,비추다 86,모습 76,화장대 88,손거울 97,셀카 70,빛 55,백설공주 68,욕실 62,반영 90,창문 52,미용실 58,눈 40',
'사과':'과일 90,배 76,빨강 72,과수원 82,사과나무 96,딸기 70,주스 66,껍질 60,씨앗 58,뉴턴 74,가을 62,홍로 88,부사 92,파이 55,잼 52,바나나 64',
'경찰':'순경 96,경찰관 97,형사 92,경찰서 94,수갑 82,범인 84,순찰차 88,사이렌 74,도둑 78,제복 68,신고 72,수사 86,감옥 66,군인 60,호루라기 55,교통 58',
'영화':'영화관 94,극장 92,감독 84,배우 86,팝콘 76,스크린 88,시사회 82,예고편 85,드라마 72,관객 78,티켓 62,자막 70,조명 50,소설 55,음악 48,주인공 74',
'김치':'배추 88,깍두기 90,김장 95,총각김치 96,고춧가루 84,발효 80,반찬 82,된장 66,밥 60,젓갈 78,빨강 50,항아리 70,라면 58,식탁 52,냉장고 55,마늘 72',
'컴퓨터':'노트북 92,데스크톱 96,키보드 84,모니터 86,마우스 82,인터넷 74,프로그램 80,코딩 72,게임 62,스마트폰 70,전기 50,화면 66,파일 64,책상 45,부팅 88,피시 97',
'결혼':'결혼식 96,신랑 92,신부 93,웨딩 95,반지 84,부부 86,청첩장 88,혼인 97,사랑 70,연애 66,가족 64,드레스 78,꽃다발 62,이혼 74,축가 72,하객 80',
'우주':'은하 92,별 84,행성 88,우주선 90,우주인 86,달 80,태양 78,블랙홀 82,외계인 76,지구 74,로켓 85,천문학 94,중력 70,하늘 55,어둠 50,코스모스 97',
'돈':'현금 95,지폐 96,동전 90,금액 88,월급 84,부자 80,은행 82,지갑 78,가격 76,용돈 86,저축 74,카드 66,세금 70,빚 72,복권 64,금 60',
'꿈':'잠 82,악몽 94,몽상 96,희망 76,목표 72,밤 60,베개 58,해몽 92,환상 84,소원 78,현실 66,잠꼬대 74,침대 55,미래 62,별 45,구름 40'
};
const EXTRA={
'바다':'바닷가 90,해수욕장 84,해안 91,어부 62,해녀 70,물고기 64,오징어 55,요트 60,서핑 66,항구 72,해초 62,잠수 63,바다낚시 85,동해 88,서해 87,남해 87,해산물 70,짠물 82,바캉스 58,파라솔 50',
'학교':'초등학교 94,중학교 94,고등학교 94,대학교 86,선생 90,교장 82,반장 72,담임 84,책상 62,연필 50,교과서 80,수학 56,체육 58,소풍 60,수학여행 72,학원 70,등교 85,하교 84,입시 62,동창 66',
'커피':'아메리카노 95,카푸치노 93,모카 85,스타벅스 82,에스프레소머신 88,드립 80,콜드브루 90,시럽 55,각성 60,디카페인 88,차 62,홍차 60,커피숍 96,커피콩 97,로스팅 82,컵 50,텀블러 58,얼음 42,피곤 45,회의 30',
'겨울':'영하 84,패딩 80,털모자 72,핫팩 74,동지 82,설날 66,썰매 74,눈싸움 78,빙판 74,겨울잠 80,군고구마 68,붕어빵 66,호빵 64,난방 70,보일러 64,함박눈 86,북풍 70,겨울방학 90,1월 70,12월 72',
'병원':'치과 84,약국 78,의료 90,건강검진 82,링거 80,엑스레이 76,처방 82,병실 92,외과 84,내과 86,소아과 82,청진기 80,흰가운 72,아픔 60,치료 88,병 82,질병 80,진단 86,백신 66,휠체어 66',
'기차':'KTX 92,새마을호 92,무궁화호 92,역 90,역무원 80,철길 92,객차 88,침대칸 80,기적 66,증기기관차 92,기찻길 96,레일 88,시간표 60,환승 58,매표소 70,출발 50,도착 50,대합실 74,전철 86,고속철도 94',
'사랑':'좋아함 88,러브 96,커플 86,데이트 82,스킨십 70,포옹 76,심장 62,설레다 84,연애편지 80,첫사랑 92,사랑니 40,로맨스 90,그리움 70,눈물 52,행복 60,마음 64,사랑해 97,썸 78,애인 90,남자친구 82',
'도서관':'책방 80,서점 76,도서 92,독서실 82,반납 86,연체 78,책꽂이 82,백과사전 72,소설 66,문학 64,조용히 70,자료실 86,공공도서관 97,북카페 74,대여 80,열람 92,독서대 72,책갈피 66,고문서 58,사서함 30',
'축구':'손흥민 82,메시 80,호날두 80,프리미어리그 84,K리그 86,골키퍼 92,수비수 86,공격수 86,페널티킥 90,오프사이드 88,코너킥 88,헤딩 82,축구화 94,골대 92,축구공 97,킥오프 85,하프타임 80,옐로카드 84,레드카드 84,응원가 60',
'피아노':'쇼팽 84,베토벤 80,모차르트 76,클래식 78,독주회 82,피아노학원 92,체르니 86,바이엘 84,소나타 82,음표 76,오선지 74,메트로놈 76,키보드 74,전자피아노 95,업라이트 86,연습 60,반주 80,음계 74,화음 72,조율사 82',
'비행기':'비행 92,이륙 92,착륙 92,기장 88,스튜어디스 86,기내식 88,탑승권 88,비즈니스석 80,이코노미 80,면세점 70,제트기 94,헬리콥터 72,전투기 82,항공사 90,비행장 92,낙하산 60,난기류 78,시차 60,해외여행 72,날다 76',
'고양이':'냥이 97,길고양이 94,캣타워 88,츄르 84,모래 54,꾹꾹이 82,그루밍 80,페르시안 82,러시안블루 82,코숏 86,고양잇과 92,사자 60,야옹 92,냥냥 90,캣닢 84,발바닥 66,젤리 58,꼬리 62,눈동자 50,낮잠 48',
'생일':'생신 96,생일케이크 97,생일선물 95,생일상 94,축하해 86,케이크 90,고깔모자 72,폭죽 62,초대 60,나이테 30,탄생 90,생년월일 88,띠 50,별자리 52,서프라이즈 70,편지 52,꽃다발 58,미역 66,잔치 76,돌 64',
'감옥':'형무소 96,구치소 94,유치장 90,철창 90,죄 80,도둑 72,살인 66,복역 90,출소 88,면회 84,죄수복 92,독방 88,수감자 95,범인 74,징역 92,빠삐용 66,알카트라즈 80,쇼생크 76,간수장 80,교도관 92',
'시계':'초 82,시침 95,분침 95,롤렉스 80,스마트워치 90,전자시계 96,괘종시계 95,뻐꾸기시계 92,알람시계 97,째깍 84,똑딱 84,자정 66,정오 66,몇시 80,시각 90,크로노그래프 82,시계탑 90,시계방 92,태엽 82,모래 40',
'우산':'우비옷 84,비옷 88,빗물 80,장마철 86,우산살 96,비닐우산 97,우산꼭지 92,장대비 80,가랑비 78,여우비 76,햇빛가리개 80,쓰다 54,펼치다 60,접다 58,분실물 50,현관 40,편의점 42,비구름 66,호우 74,습기 52',
'거울':'유리창 64,반사경 94,전신거울 97,화장 78,메이크업 74,립스틱 60,얼굴 74,외모 72,빗 54,이발소 60,요술거울 92,마법거울 92,나르시스 76,렌즈 66,망원경 50,잠망경 70,비침 88,투명 60,은박 52,깨진거울 92',
'사과':'애플 92,과일가게 70,사과즙 95,사과잼 94,풋사과 96,청사과 96,홍옥 90,능금 92,부사 92,아오리 90,배나무 66,복숭아 66,포도 62,귤 64,껍질 60,깎다 62,백설공주 60,독사과 90,사과파이 95,미안해 40',
'경찰':'파출소 92,지구대 90,경찰차 96,경찰청 94,형사반장 92,112 86,수사관 90,검사 66,법 64,범죄 76,체포 86,총 66,경찰봉 92,교통경찰 95,순경 96,경위 88,경감 86,치안 84,탐정 70,도둑잡기 72',
'영화':'개봉 88,흥행 82,넷플릭스 76,관람 86,필름 84,촬영 80,각본 82,영화제 92,칸 70,오스카 84,아카데미 82,할리우드 86,블록버스터 88,애니메이션 72,스릴러 74,코미디 70,로맨스 52,3D 66,팝콘통 74,엔딩크레딧 90',
'김치':'김칫국 94,김치찌개 95,김치볶음밥 93,배추김치 97,열무김치 95,동치미 90,오이소박이 92,갓김치 95,파김치 95,묵은지 94,겉절이 92,김치냉장고 92,양념 74,소금 60,생강 62,한식 78,반찬통 66,쿰쿰 50,새우젓 76,김장철 94',
'컴퓨터':'PC 96,윈도우 82,맥북 84,CPU 86,메모리 78,하드디스크 82,그래픽카드 80,본체 90,랩톱 92,소프트웨어 84,하드웨어 86,운영체제 82,바이러스 66,해킹 62,엑셀 60,타자 66,클릭 64,인공지능 64,서버 78,전산 88',
'결혼':'예식장 92,결혼반지 96,웨딩드레스 94,부케 88,주례 88,신혼여행 92,신혼부부 94,약혼 90,프러포즈 86,맞선 74,중매 76,배우자 90,남편 82,아내 82,시댁 76,처가 76,예물 84,축의금 86,폐백 86,턱시도 82',
'우주':'은하수 92,성운 88,소행성 86,혜성 86,유성 82,토성 80,화성 82,목성 80,명왕성 78,나사 86,우주정거장 95,인공위성 88,무중력 88,빅뱅 86,광년 88,망원경 72,외계 84,에일리언 70,스타워즈 66,별자리 74',
'돈':'원 74,달러 86,엔화 80,수표 86,통장 82,적금 80,예금 82,재산 86,부 72,가난 70,재벌 74,투자 76,주식 74,이자 78,대출 78,환율 76,경제 74,잔돈 92,계산 62,월급날 80',
'꿈':'꿈속 97,길몽 94,흉몽 94,돼지꿈 90,태몽 92,몽유병 84,수면 74,렘수면 88,예지몽 94,백일몽 92,자각몽 95,잠자리 60,꿈나라 96,장래희망 82,야망 76,이상 70,비전 74,드림 92,무지개 50,동화 52'
};
for(const [w,l] of Object.entries(EXTRA)){const have=new Set(RAW[w].split(',').map(x=>x.trim().split(' ')[0]));RAW[w]+=','+l.split(',').filter(x=>!have.has(x.trim().split(' ')[0])).join(',')}
const DATA={};for(const [w,s] of Object.entries(RAW))DATA[w]=s.split(',').map(x=>{const [h,v]=x.trim().split(' ');return {h,v:+v}});
const WORDS=Object.keys(DATA);
const norm=s=>(s||'').replace(/\s+/g,'').trim();
// 내가 직접 낸 힌트의 유사도. 목록에 있으면 그 값, 없으면 단어끼리의 연결과 글자로 추정한다.
const REV={};for(const [w,l] of Object.entries(DATA))l.forEach(x=>(REV[x.h]=REV[x.h]||[]).push({H:w,v:x.v}));
const link=(a,b)=>{if(a==b)return 100;const x=DATA[a]&&DATA[a].find(e=>e.h==b)||DATA[b]&&DATA[b].find(e=>e.h==a);return x?x.v:0};
function hash(t){let h=7;for(const ch of t)h=(h*31+ch.charCodeAt(0))%9973;return h}
function sim(W,h){
  const d=DATA[W].find(x=>x.h==h);if(d)return {h,v:d.v};
  let v=0;
  if(DATA[h])v=Math.max(v,Math.round(link(W,h)*.95));
  (REV[h]||[]).forEach(({H,v:a})=>{const b=link(W,H);if(b)v=Math.max(v,Math.round(a*b/100*.92))});
  DATA[W].forEach(x=>{(REV[h]||[]).forEach(({H,v:a})=>{if(H!==W&&DATA[H].some(e=>e.h==x.h))v=Math.max(v,Math.round(Math.min(a,x.v)*.6))})});
  DATA[W].forEach(x=>{if(h.length>=2&&x.h.length>=2&&(x.h.includes(h)||h.includes(x.h)))v=Math.max(v,Math.round(x.v*.85))});
  if(h.includes(W))v=Math.max(v,88);else if(W.includes(h))v=Math.max(v,78);
  else{const sh=[...new Set(h)].filter(c=>W.includes(c)).length;if(sh)v=Math.max(v,Math.round(38+30*sh/W.length))}
  if(!v)v=8+hash(W+h)%25;
  return {h,v:Math.min(94,v),est:1};
}
function newGame(){
  const ps=[{name:'나',you:1}].concat(shuffle(DR.BOTS.slice()).slice(0,4).map(b=>({name:b[0],skill:.45+Math.random()*.4})));
  ps.forEach((p,i)=>{p.id=i;p.score=0});
  const pool=shuffle(WORDS.slice());ps.forEach((p,i)=>p.env=pool.slice(i*5,i*5+5));
  G={ps,round:1,order:shuffle(ps.map(p=>p.id)),ti:0,log:[]};chooseWords();
}
const P=i=>G.ps[i],me=()=>G.ps[0];
function chooseWords(){
  G.ps.forEach(p=>{if(!p.you){const c=p.env.filter(w=>w!==p.w1);p.word=c[rnd(c.length)]}});
  G.phase='choose';render();
}
function startTurn(){
  if(G.ti>=G.order.length){if(G.round==2)return finish();G.round=2;G.ti=0;G.order=G.ps.slice().sort((a,b)=>a.score-b.score).map(p=>p.id);G.ps.forEach(p=>p.w1=p.word);return chooseWords()}
  const q=P(G.order[G.ti]);G.q=q;G.stage=1;G.used=new Set();startStage();
}
function startStage(){
  G.hints=[];G.forced=null;G.guesses=[];G.phase='hint';render();
  if(!G.q.you)botHints();
}
function addHint(h){
  h=norm(h);if(!h||G.used.has(h))return;
  if(h==G.q.word){G.err='히든 워드 자체는 힌트로 낼 수 없다.';return render()}
  if(!/^[가-힣a-zA-Z0-9]{1,12}$/.test(h)){G.err='띄어쓰기 없이 한 단어로.';return render()}
  G.err=null;const d=sim(G.q.word,h);G.used.add(h);G.hints.push(d);
  if(d.v>=95){G.log.unshift({t:`${G.q.name}의 힌트 '${h}' ${d.v}% — 95% 이상, 힌트 종료`,c:'b'});return endHints()}
  if(G.hints.length>=10)return endHints();render();
}
function endHints(){
  if(G.phase!='hint')return;
  if(!G.hints.some(h=>h.v>=95)){const c=DATA[G.q.word].filter(x=>!G.used.has(x.h)&&x.v>=90&&x.v<95);const f=c.length?c[rnd(c.length)]:DATA[G.q.word].filter(x=>!G.used.has(x.h)).sort((a,b)=>b.v-a.v)[0];
    if(f){G.forced=f;G.used.add(f.h)}}
  G.phase='guess';G.t0=Date.now();render();
  if(G.q.you){DR.after(()=>resolve(),1800)}else tick();
}
function botHints(){
  const c=shuffle(DATA[G.q.word].filter(x=>!G.used.has(x.h)&&x.v<92&&x.v>=35)),n=Math.min(c.length,3+rnd(4));let k=0;
  const step=()=>{if(G.phase!='hint')return;if(k>=n)return endHints();addHint(c[k++].h);if(G.phase=='hint')DR.after(step,900)};DR.after(step,900);
}
function tick(){if(G.phase!='guess'||G.q.you)return;const l=40-(Date.now()-G.t0)/1000,e=$('#tc');if(e)e.textContent=Math.max(0,Math.ceil(l));if(l<=0)return resolve(null);DR.after(tick,250)}
function resolve(myGuess){
  if(G.phase!='guess')return;
  const mult=G.round,clues=G.hints.concat(G.forced?[G.forced]:[]),mx=Math.max(0,...clues.map(c=>c.v));
  const right=[];G.guesses=[];
  G.ps.forEach(p=>{if(p===G.q)return;let g;
    if(p.you){g=norm(myGuess);if(!g)return}
    else{const pr=p.skill*Math.pow(Math.max(0,Math.min(1,(mx-58)/40)),1.4)*(1+.2*(G.stage-1));g=Math.random()<pr?G.q.word:WORDS[rnd(WORDS.length)];if(g==G.q.word&&Math.random()<.04)g=WORDS[rnd(WORDS.length)]}
    G.guesses.push({p,g,ok:g==G.q.word});if(g==G.q.word)right.push(p)});
  if(right.length){right.forEach(p=>p.score+=mult);G.log.unshift({t:`${G.q.name}의 '${G.q.word}' — ${right.map(p=>p.name).join('·')} 정답 (+${mult})`,c:'p'});G.phase='stageRes';G.next='turn'}
  else{const pt=G.stage*mult;G.q.score+=pt;G.log.unshift({t:`${G.q.name} ${G.stage}차 방어 성공 +${pt}`});G.phase='stageRes';G.next=G.stage<3?'stage':'turn'}
  render();DR.after(()=>{if(G.phase!='stageRes')return;if(G.next=='stage'){G.stage++;startStage()}else{G.ti++;startTurn()}},3200);
}
function finish(){
  G.phase='end';const r=G.ps.slice().sort((a,b)=>b.score-a.score),my=r.indexOf(me())+1;
  DR.record('hidden',{clear:my<r.length,score:me().score,text:`${me().score}점 · ${my}위`});render();
}
function render(){
  DR.status(G.phase=='end'?'끝':`${G.round}라운드${G.round==2?' (점수 2배)':''}`);
  let main='';const q=G.q;
  const clueList=()=>`<div class="hwl">${G.hints.map(h=>`<span class="hwc ${h.v>=95?'hi':''}"><b>${h.h}</b><i>${h.v}%</i>${h.est?'<small>추정</small>':''}</span>`).join('')}${G.forced?`<span class="hwc fo"><b>${G.forced.h}</b><i>${G.forced.v}%</i><small>강제 공개</small></span>`:''}</div>`;
  if(G.phase=='choose'){const m=me(),c=m.env.filter(w=>w!==m.w1);
    main=`<p class="k">${G.round}라운드 · 히든 워드 정하기</p><h3 style="font-size:24px">내 봉투 속 단어 가운데 하나를 숨긴다</h3><div class="row">${c.map(w=>`<button class="go" data-w="${w}">${w}</button>`).join('')}</div>${m.w1?`<p class="mut">1라운드에 쓴 '${m.w1}'은 다시 쓸 수 없다.</p>`:''}`}
  else if(G.phase=='hint'){
    if(q.you){const left=DATA[q.word].filter(x=>!G.used.has(x.h));const menu=G.menu&&G.menu.w==q.word+G.stage?G.menu.l:(G.menu={w:q.word+G.stage,l:shuffle(left.map(x=>x.h)).slice(0,6)}).l;
      main=`<p class="k">내가 출제자 · ${G.stage}차 힌트 · 내 히든 워드 <b style="color:var(--gold)">${q.word}</b></p>${clueList()}
      <form id="hf" class="row"><input id="hv" autocomplete="off" placeholder="관련 키워드" maxlength="12" style="width:200px;font-size:20px" aria-label="힌트 단어"><button class="go">힌트 내기</button></form>
      ${G.err?`<p class="warn" style="font-size:13px">${G.err}</p>`:''}
      <p class="mut" style="font-size:14px">떠오르는 단어를 직접 입력한다. 유사도가 모두에게 공개되고, 95% 이상이 나오면 바로 끝. 3개 이상 낸 뒤 멈출 수 있고, 멈추면 90%대 단어 하나가 강제로 공개된다.</p>
      <details class="mut" style="font-size:13px"><summary>막히면 참고 단어</summary><div class="row" style="margin-top:6px">${menu.filter(h=>!G.used.has(h)).map(h=>`<button data-h="${h}">${h}</button>`).join('')}</div></details>
      <button class="go" id="stop" ${G.hints.length>=3?'':'disabled'} style="margin-top:10px">힌트 그만 (${G.hints.length}/10)</button>`}
    else main=`<p class="k">${q.name}의 ${G.stage}차 힌트</p>${clueList()}<p class="mut">힌트가 나오는 중…</p>`}
  else if(G.phase=='guess'){
    main=`<p class="k">${q.you?'다른 사람들이 추리하는 중':`${q.name}의 히든 워드는?`} · ${G.stage}차</p>${clueList()}
    ${q.you?'<p class="mut">…</p>':`<form id="gf" class="row"><input id="gv" autocomplete="off" placeholder="한 단어" style="width:180px;font-size:20px" aria-label="답"><button class="go">답 제출</button><span>남은 <b id="tc">40</b>초</span></form><p class="mut" style="font-size:13px">기회는 한 번. 틀려도 감점은 없다.</p>`}`}
  else if(G.phase=='stageRes'){
    main=`<p class="k">${q.name}의 ${G.stage}차 결과</p>${clueList()}<div class="ann pop"><small>히든 워드</small><b>${G.guesses.some(g=>g.ok)?q.word:(q.you?q.word:'???')}</b><small>${G.guesses.filter(g=>g.ok).map(g=>g.p.name).join('·')||'아무도 못 맞혔다'}</small></div>
    <p class="mut" style="font-size:14px">${G.guesses.map(g=>`${g.p.name}: '${g.g}'${g.ok?' ✓':''}`).join(' · ')}</p>`}
  else if(G.phase=='end'){const r=G.ps.slice().sort((a,b)=>b.score-a.score);
    main=`<h2>${r.at(-1).you?'최하위 — 탈락':r[0].you?'1위 — 생활동으로':'생존'}</h2><table>${r.map((p,i)=>`<tr class="${i==r.length-1?'lose':p.you?'me':''}"><td>${i+1}</td><td>${p.name}</td><td class="mut">${p.w1} · ${p.word}</td><td class="n">${p.score}점</td></tr>`).join('')}</table><button class="go" id="re">다시 하기</button>`}
  root.innerHTML=`<div class="grid2"><div class="card pop">${main}</div><div class="stackg"><div class="card"><p class="k">승점 · 최하위 탈락</p>
  <table>${G.ps.map(p=>`<tr class="${p.you?'me':''} ${G.q===p&&G.phase!='end'?'cur':''}"><td>${p.name}${G.q===p&&G.phase!='end'?' · 출제 중':''}</td><td class="n">${p.score}</td></tr>`).join('')}</table></div>
  <div class="card"><p class="k">기록</p><ul class="log">${G.log.slice(0,8).map(l=>`<li class="${l.c||''}">${l.t}</li>`).join('')||'<li class="mut">아직 없다</li>'}</ul></div></div></div>`;
  root.querySelectorAll('[data-w]').forEach(b=>b.onclick=()=>{me().word=b.dataset.w;startTurn()});
  root.querySelectorAll('[data-h]').forEach(b=>b.onclick=()=>addHint(b.dataset.h));
  on('stop',endHints);on('re',newGame);
  const hf=$('#hf');if(hf){hf.onsubmit=e=>{e.preventDefault();addHint($('#hv').value)};$('#hv').focus()}
  const gf=$('#gf');if(gf){gf.onsubmit=e=>{e.preventDefault();resolve($('#gv').value)};$('#gv').focus()}
}
function intro(){
  DR.status('준비');
  root.innerHTML=`<div class="card"><p class="k">5일차 메인 매치</p><h2>히든 워드</h2>
  <div class="rule"><ol><li>각자 봉투에서 받은 명사 5개 가운데 하나를 <b>히든 워드</b>로 숨긴다. 2라운드, 라운드마다 모두 한 번씩 출제자가 된다.</li>
  <li>출제자는 히든 워드와 관련된 힌트 단어를 최대 10개 낸다. 힌트마다 히든 워드와의 <b>유사도(%)</b>가 공개된다.</li>
  <li>유사도 95% 이상인 힌트가 나오면 힌트는 그 즉시 끝. 95%가 끝내 나오지 않으면 유사도 90%대 단어 하나가 강제로 공개된다.</li>
  <li>나머지는 히든 워드를 맞힐 기회를 한 번 얻는다. 맞힌 사람 모두 +1. 아무도 못 맞히면 출제자가 1차 +1, 2차 +2, 3차 +3을 얻고 다음 힌트로 넘어간다 (최대 3차).</li>
  <li>2라운드는 모든 점수 2배. 최종 최하위는 탈락.</li></ol></div>
  <p class="mut" style="font-size:14px">5인전 (나 + 봇 4명). 방송은 AI가 유사도를 계산했지만, 여기서는 단어 ${WORDS.length}개마다 힌트 후보와 유사도를 직접 정해 두었다. 내가 출제할 때는 힌트를 직접 입력한다. 목록에 없는 단어는 단어 사이의 연결과 글자로 유사도를 추정한다 (추정 표시).</p><button class="go" id="go">시작</button></div>`;on('go',newGame);
}
DR.games.hidden={title:'히든 워드',start(r){root=r;intro()}};
}
