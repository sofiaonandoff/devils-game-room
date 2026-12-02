/* =================== 결승 1회전: 카드 장기 =================== */
{
const rnd=DR.rnd,shuffle=DR.shuffle;
let root,G;
const on=(id,f)=>{const e=root.querySelector('#'+id);if(e)e.onclick=f};
const R=5,C=5,MAXMOVES=60;
const CARDS={쥐:[[1,0],[-1,0],[0,1],[0,-1]],원숭이:[[1,1],[1,-1],[-1,1],[-1,-1]],말:[[1,2],[1,-2],[-1,2],[-1,-2],[2,1],[2,-1],[-2,1],[-2,-1]],코끼리:[[2,2],[2,-2],[-2,2],[-2,-2]],기린:[[2,0],[-2,0],[0,2],[0,-2]]};
const CK=Object.keys(CARDS),ICON={쥐:'🐭',원숭이:'🐵',말:'🐴',코끼리:'🐘',기린:'🦒'},DESC={쥐:'상하좌우 1칸',원숭이:'대각선 1칸',말:'L자 (2+1칸)',코끼리:'대각선 2칸, 뛰어넘음',기린:'상하좌우 2칸, 뛰어넘음'};
const HOME={1:[R-1,2],2:[0,2]};
function setup(){const p=[];[[1,R-1],[2,0]].forEach(([s,r])=>{const f=s==1?-1:1;p.push({s,k:'K',r,c:2},{s,k:'P',r,c:0},{s,k:'P',r,c:4},{s,k:'P',r:r+f,c:2})});return p}
const who=s=>s==1?'나':G.bot;
function newMatch(){G={wins:{1:0,2:0},game:0,bot:DR.BOTS[rnd(7)][0],log:[],first:rnd(2)?1:2};newGame()}
// 선은 동전으로 정하고 판마다 바꾼다. 선은 카드 5장, 후공은 첫 바퀴만 4장.
function newGame(){G.game++;if(G.game>1)G.first=3-G.first;G.pcs=setup();G.moves=0;G.res=null;G.last=null;G.q={1:[],2:[]};G.turn=G.first;
  G.log.unshift({t:`${G.game}국 — ${who(G.first)} 선`,c:'p'});
  const n2=G.first==2?5:4;G.q[2]=botPlan(n2);G.need=G.first==1?5:4;G.plan=[];G.phase='plan';G.sel=null;render()}
const pieceAt=(r,c)=>G.pcs.find(p=>p.r==r&&p.c==c);
function legal(pc,card,pcs=G.pcs){const f=pc.s==1?1:-1;return CARDS[card].map(([dr,dc])=>[pc.r+dr*f,pc.c+dc]).filter(([r,c])=>r>=0&&c>=0&&r<R&&c<C&&!pcs.some(q=>q.r==r&&q.c==c&&q.s==pc.s))}
function doMove(pcs,pc,[r,c]){const cap=pcs.find(q=>q.r==r&&q.c==c&&q.s!=pc.s);const n=pcs.filter(q=>q!==cap).map(q=>q===pc?{...q,r,c}:q);return {n,cap}}
// 승리: 상대 큰 말을 잡거나, 내 큰 말이 상대 큰 말의 시작 칸에 들어간다
function winner(pcs){for(const s of[1,2]){const o=3-s;if(!pcs.some(p=>p.s==o&&p.k=='K'))return s;const [hr,hc]=HOME[o];if(pcs.some(p=>p.s==s&&p.k=='K'&&p.r==hr&&p.c==hc))return s}return 0}
function evalPos(pcs,s,oppNext){const w=winner(pcs);if(w)return w==s?1e5:-1e5;const o=3-s;let v=0;
  pcs.forEach(p=>{const [tr,tc]=HOME[3-p.s],ok=pcs.find(q=>q.s!=p.s&&q.k=='K'),d=p.k=='K'?Math.abs(p.r-tr)+Math.abs(p.c-tc):ok?Math.abs(p.r-ok.r)+Math.abs(p.c-ok.c):0;
    const val=p.k=='K'?6-d*1.4:10-d*.5;v+=p.s==s?val:-val});
  // 상대가 다음 수로 이길 수 있으면 위험 (공개된 다음 카드는 확실, 나머지는 가능성)
  pcs.filter(p=>p.s==o).forEach(p=>CK.forEach(cd=>legal(p,cd,pcs).forEach(t=>{if(winner(doMove(pcs,p,t).n)==o)v-=cd===oppNext?400:4})));
  return v}
function bestMove(pcs,s,card,oppNext){let best=null,bs=-1e9;pcs.filter(p=>p.s==s).forEach(p=>legal(p,card,pcs).forEach(t=>{const v=evalPos(doMove(pcs,p,t).n,s,oppNext)+Math.random()*.5;if(v>bs){bs=v;best={p,t}}}));return best}
function botPlan(n){let best=null,bs=-1e9;for(let k=0;k<40;k++){const ord=shuffle(CK.slice()).slice(0,n);let pcs=G.pcs,v=0;
  for(const cd of ord){const m=bestMove(pcs,2,cd);if(m){pcs=doMove(pcs,m.p,m.t).n;if(winner(pcs)==2){v+=1e4;break}}}
  v+=evalPos(pcs,2)+Math.random()*3;if(v>bs){bs=v;best=ord}}return best}
function step(){
  const w=winner(G.pcs);if(w)return endGame(w);
  if(G.moves>=MAXMOVES){const n=s=>G.pcs.filter(p=>p.s==s).length;return endGame(n(1)>n(2)?1:n(2)>n(1)?2:0,`${MAXMOVES}수가 지나 남은 말 수로`)}
  const s=G.turn,card=G.q[s][0];G.card=card;
  if(!G.pcs.some(p=>p.s==s&&legal(p,card).length)){G.log.unshift({t:`${who(s)}: ${ICON[card]} ${card} — 움직일 수 없어 넘김`});return after(s)}
  G.phase='move';G.sel=null;render();
  if(s==2)DR.after(()=>{const m=bestMove(G.pcs,2,card,G.q[1][0]);play(m.p,m.t)},900);
}
function play(pc,t){
  const s=pc.s,{n,cap}=doMove(G.pcs,pc,t);G.pcs=n;G.last={from:[pc.r,pc.c],to:t};
  G.log.unshift({t:`${who(s)}: ${ICON[G.card]} ${G.card}${cap?` — ${cap.k=='K'?'큰 말':'작은 말'}을 잡았다`:''}`,c:cap?'b':''});
  after(s);
}
// 카드를 쓴 뒤: 마지막 카드였다면 곧바로 다섯 장을 다시 배열한다 (첫 장은 공개)
function after(s){
  G.q[s].shift();G.moves++;G.sel=null;
  if(winner(G.pcs))return endGame(winner(G.pcs));
  if(!G.q[s].length){
    if(s==2){G.q[2]=botPlan(5);G.log.unshift({t:`${G.bot}가 카드 다섯 장을 다시 배열 — 첫 장 ${ICON[G.q[2][0]]} ${G.q[2][0]} 공개`})}
    else{G.turn=2;G.need=5;G.plan=[];G.phase='plan';return render()}
  }
  G.turn=3-s;render();DR.after(step,s==2?500:300);
}
function endGame(w,why){
  if(w)G.wins[w]++;G.res={w,why};G.phase='gameEnd';
  if(G.wins[1]>=2||G.wins[2]>=2){G.phase='end';DR.record('cardjanggi',{clear:G.wins[1]>=2,score:G.wins[1],text:`${G.wins[1]} : ${G.wins[2]}`})}
  render();
}
function render(){
  DR.status(G.phase=='end'?'끝':`${G.game}국 · ${G.moves}수 · 나 ${G.wins[1]} : ${G.wins[2]} ${G.bot}`);
  const sel=G.sel,targets=sel&&G.phase=='move'&&G.turn==1?legal(sel,G.card):[];const tk=new Set(targets.map(([r,c])=>r*C+c));
  let cells='';for(let r=0;r<R;r++)for(let c=0;c<C;c++){const p=pieceAt(r,c),home=[1,2].find(s=>HOME[s][0]==r&&HOME[s][1]==c),lt=G.last&&(G.last.to[0]==r&&G.last.to[1]==c||G.last.from[0]==r&&G.last.from[1]==c);
    cells+=`<button class="cjc ${home?'h'+home:''} ${tk.has(r*C+c)?'tg':''} ${lt?'lt':''} ${sel&&sel===p?'sl':''}" data-rc="${r},${c}" aria-label="${r+1}행 ${c+1}열">${p?`<span class="cjp s${p.s} ${p.k}">${p.k=='K'?'王':'卒'}</span>`:''}</button>`}
  const cardBtn=(cd,extra='')=>`<span class="cjk ${extra}"><b>${ICON[cd]}</b>${cd}<small>${DESC[cd]}</small></span>`;
  const busy=G.phase=='move'&&G.turn==2,oppNext=G.q[2]&&G.q[2][busy?1:0],backs=Math.max(0,G.q[2].length-(busy?2:1));
  const info=`<div class="row" style="gap:12px;margin-top:8px"><span class="mut" style="font-size:13px">${G.bot}의 다음 카드 (공개)</span>${oppNext?cardBtn(oppNext):'<span class="mut" style="font-size:13px">마지막 카드 — 쓰고 나면 다시 배열</span>'}<span class="mut" style="font-size:13px">뒷면 ${backs}장</span></div>`;
  let side='';
  if(G.phase=='plan'){const n=G.need;
    side=`<p class="k">카드 ${n}장 순서 정하기</p><p class="mut" style="font-size:14px">쓸 순서대로 누른다. <b>첫 장은 앞면</b>으로 놓여 상대가 본다. ${n==4?'후공은 첫 바퀴에 네 장만 쓴다 — 한 장은 이번 바퀴에서 빠진다.':G.moves?'방금 마지막 카드를 썼으니 다섯 장을 다시 배열한다.':''}</p>
    <div class="cjh">${CK.map(cd=>{const i=G.plan.indexOf(cd);return `<button class="cjk ${i>=0?'on':''}" data-cd="${cd}"><b>${ICON[cd]}</b>${cd}<small>${DESC[cd]}</small>${i>=0?`<em>${i+1}</em>`:''}</button>`}).join('')}</div>
    <div class="row" style="margin-top:8px"><button id="cl">다시</button><button class="go" id="gp" ${G.plan.length==n?'':'disabled'}>순서 확정</button></div>${G.moves?info:''}`}
  else if(G.phase=='move'){const mine=G.turn==1;
    side=`<p class="k">${mine?'내 차례':G.bot+'의 차례'}</p>${cardBtn(G.card,'big')}<p class="mut" style="font-size:14px">${mine?(sel?'갈 칸(금색)을 누른다.':'움직일 내 말을 누른다. 어떤 말이든 이 카드대로 움직인다.'):'…'}</p>
    <p class="mut" style="font-size:13px">내 남은 순서: ${G.q[1].map((c,i)=>i==0?`<b>${ICON[c]}</b>`:ICON[c]).join(' ')}</p>${info}`}
  else if(G.phase=='gameEnd')side=`<div class="ann pop"><small>${G.game}국 결과${G.res.why?' · '+G.res.why:''}</small><b>${G.res.w==1?'승리':G.res.w==2?'패배':'무승부'}</b><small>나 ${G.wins[1]} : ${G.wins[2]} ${G.bot}</small></div><button class="go" id="ng">다음 판 (선 교대)</button>`;
  else if(G.phase=='end')side=`<h2>${G.wins[1]>=2?'카드 장기 승리!':'카드 장기 패배'}</h2><p>나 ${G.wins[1]} : ${G.wins[2]} ${G.bot}</p><button class="go" id="re">다시 하기</button>`;
  else side=`<p class="mut">…</p>`;
  root.innerHTML=`<div class="grid2"><div class="card"><p class="k">${G.bot} (위) · 나 (아래) — 금테 칸은 큰 말의 시작 칸</p><div class="cjb" style="--c:${C}">${cells}</div></div>
  <div class="stackg"><div class="card pop">${side}</div><div class="card"><p class="k">기록</p><ul class="log">${G.log.slice(0,8).map(l=>`<li class="${l.c||''}">${l.t}</li>`).join('')||'<li class="mut">아직 없다</li>'}</ul></div></div></div>`;
  root.querySelectorAll('[data-cd]').forEach(b=>b.onclick=()=>{const cd=b.dataset.cd;if(!G.plan.includes(cd)&&G.plan.length<G.need)G.plan.push(cd);render()});
  root.querySelectorAll('[data-rc]').forEach(b=>b.onclick=()=>{if(G.phase!='move'||G.turn!=1)return;const [r,c]=b.dataset.rc.split(',').map(Number);const p=pieceAt(r,c);
    if(p&&p.s==1){G.sel=p;render();return}if(G.sel&&tk.has(r*C+c))play(G.sel,[r,c])});
  on('cl',()=>{G.plan=[];render()});
  on('gp',()=>{G.q[1]=G.plan.slice();G.phase='go';if(G.moves){G.log.unshift({t:`나: 카드 다섯 장을 다시 배열 — 첫 장 ${ICON[G.q[1][0]]} ${G.q[1][0]} 공개`});G.turn=2}else G.turn=G.first;render();DR.after(step,300)});
  on('ng',newGame);on('re',newMatch);
}
function intro(){
  DR.status('준비');
  root.innerHTML=`<div class="card"><p class="k">7일차 결승 1회전</p><h2>카드 장기</h2>
  <div class="rule"><ol><li>각자 <b>큰 말</b> 1개, <b>작은 말</b> 3개, 행마 카드 5장(쥐·원숭이·말·코끼리·기린)을 가진다. 말에는 정해진 행마가 없다 — 어떤 말이든 지금 낸 카드대로 움직인다.</li>
  <li>동전으로 선을 정한다. 선은 다섯 장, 후공은 첫 바퀴에 <b>네 장</b>만 몰래 순서를 정해 뒷면으로 놓는다. 둘 다 첫 장을 공개하고 시작한다.</li>
  <li>선부터 번갈아 공개된 카드대로 내 말 하나를 움직이고, 움직인 뒤 다음 카드를 뒤집는다. 즉 상대의 다음 카드는 늘 보인다. 상대 말이 있는 칸에 가면 잡는다. 움직일 수 없으면 차례를 넘긴다.</li>
  <li>마지막 카드를 쓰면 곧바로 다섯 장을 다시 배열하고 첫 장을 공개한다. 후공이 먼저 다시 배열하니, 선은 그 카드를 보고 마지막 카드를 쓴다.</li>
  <li>상대 <b>큰 말을 잡거나</b>, 내 <b>큰 말이</b> 상대 큰 말의 시작 칸에 들어가면 승리. 3판 2선승, 판마다 선이 바뀐다.</li></ol></div>
  <p class="mut" style="font-size:14px">1:1 (나 vs 봇). 판 크기·말 배치·카드별 행마는 방송 텍스트로 공개되지 않아 직접 정했다 (5×5 판): ${CK.map(c=>`${ICON[c]} ${c} = ${DESC[c]}`).join(' · ')}. 수당 90초 제한은 뺐다.</p><button class="go" id="go">시작</button></div>`;on('go',newMatch);
}
DR.games.cardjanggi={title:'카드 장기',start(r){root=r;intro()}};
}

/* =================== 결승 2회전: 컬러 링크 =================== */
{
const rnd=DR.rnd,shuffle=DR.shuffle;
let root,G;
const on=(id,f)=>{const e=root.querySelector('#'+id);if(e)e.onclick=f};
const N=10,K=14,MINLEN=6,PROVE=300,PLACE=180;
const PAL=['#e0384f','#e8c262','#2f8a5b','#2f6fb0','#7b5cc4','#e07b39','#3fb0b0','#d16ba5','#8fbf3a','#9a6b3f','#5d6b75','#f2f0ea','#1b3a6b','#b5121b'];
const LET='ABCDEFGHIJKLMN';
const nb=i=>{const r=Math.floor(i/N),c=i%N,o=[];if(r>0)o.push(i-N);if(r<N-1)o.push(i+N);if(c>0)o.push(i-1);if(c<N-1)o.push(i+1);return o};
const man=(a,b)=>Math.abs(Math.floor(a/N)-Math.floor(b/N))+Math.abs(a%N-b%N);
// 놓인 짝들이 모두 길이 6칸 이상, 겹치지 않게 이어지는 길을 찾는다 (무작위 재시도).
// 길을 찾으면 경로, 아예 끊겨 있으면 false, 끝내 못 찾으면 null
function solve(board,budget){
  const pairs=[];for(let k=0;k<K;k++){const c=[];board.forEach((v,i)=>{if(v===k)c.push(i)});if(c.length==2)pairs.push([c[0],c[1],k])}
  const base=board.map(v=>v>=0);
  const reach=(a,b,used)=>{const seen=new Set([a]),q=[a];while(q.length){const x=q.pop();for(const y of nb(x)){if(y==b)return true;if(!used[y]&&!seen.has(y)){seen.add(y);q.push(y)}}}return false};
  if(pairs.some(([a,b])=>!reach(a,b,base)))return false;
  // 한 짝만 놓인 색: 짝을 놓을 자리까지 포함해 길이 있어야 한다
  for(let k=0;k<K;k++){const c=[];board.forEach((v,i)=>{if(v===k)c.push(i)});if(c.length==1)pairs.push([c[0],null,k])}
  const tries=Math.max(20,Math.round(budget/150));
  for(let t=0;t<tries;t++){
    const used=base.slice(),paths={};let ok=true;
    const order=pairs.slice().sort((x,y)=>(x[1]==null)-(y[1]==null)||man(x[0],x[1])-man(y[0],y[1])+(Math.random()-.5)*(t?6:0));
    for(const [a,b,col] of order){const p=b==null?findSingle(a,used):findPath(a,b,used);if(!p){ok=false;break}(b==null?p.slice(1):p.slice(1,-1)).forEach(i=>used[i]=true);paths[col]=p}
    if(ok)return paths;
  }
  return null;
}
function findSingle(a,used){
  let steps=0;const path=[a],on=new Set([a]);
  function dfs(x){if(++steps>3000)return false;if(path.length==MINLEN)return true;
    for(const y of shuffle(nb(x))){if(used[y]||on.has(y))continue;path.push(y);on.add(y);if(dfs(y))return true;path.pop();on.delete(y)}return false}
  return dfs(a)?path:null;
}
function findPath(a,b,used){
  const prev=new Map([[a,-1]]),q=[a];
  while(q.length){const x=q.shift();if(x==b)break;for(const y of shuffle(nb(x))){if(prev.has(y))continue;if(y!=b&&used[y])continue;prev.set(y,x);q.push(y)}}
  if(prev.has(b)){const p=[];let x=b;while(x!=-1){p.unshift(x);x=prev.get(x)}if(p.length>=MINLEN)return p}
  // 너무 짧으면 돌아가는 길을 찾는다
  let steps=0;const path=[a],on=new Set([a]);
  function dfs(x){if(++steps>4000)return false;
    for(const y of shuffle(nb(x))){if(y==b){if(path.length+1>=MINLEN){path.push(b);return true}continue}
      if(used[y]||on.has(y)||path.length+man(y,b)>MINLEN+4)continue;path.push(y);on.add(y);if(dfs(y))return true;path.pop();on.delete(y)}
    return false}
  return dfs(a)?path:null;
}
function newMatch(){G={pts:{1:0,2:0},roundN:0,starter:rnd(2)?1:2,bot:DR.BOTS[rnd(7)][0],log:[]};newRound()}
function newRound(){
  G.roundN++;G.board=Array(N*N).fill(-1);G.turn=G.starter;G.placedTurns=0;G.paths=null;G.pending=[];G.phase='place';G.lastPl=null;G.myPaths={};G.ghost={};G.gsel=null;G.res=null;G.tp=Date.now();render();ptick();
  if(G.turn==2)DR.after(botPlace,900);
}
const left=()=>{const r=[];for(let k=0;k<K;k++){const n=G.board.filter(v=>v===k).length;for(let j=n;j<2;j++)r.push(k)}return r};
const need=()=>G.placedTurns==0?1:Math.min(2,left().length);
function commit(who,cells){
  cells.forEach(([i,k])=>G.board[i]=k);G.lastPl={who,cells:cells.map(x=>x[0])};G.placedTurns++;
  G.log.unshift({t:`${who==1?'나':G.bot}: ${cells.map(([i,k])=>LET[k]).join(', ')} 배치`});
  G.turn=3-who;
  if(!left().length){G.log.unshift({t:'모든 말을 놓았다 — 마지막에 놓은 쪽이 증명한다',c:'p'});return declare(G.turn,true)}
  G.phase='place';G.tp=Date.now();render();ptick();
  if(G.turn==2)DR.after(()=>botThink(),700);
}
function botThink(){
  const r=solve(G.board,40000);
  if(r===false||r===null&&G.placedTurns>8&&Math.random()<.25)return declare(2);
  botPlace();
}
function botPlace(){
  const n=need(),pool=left();let best=null,bs=-1e9;
  for(let t=0;t<30;t++){const cols=shuffle([...new Set(pool)]).slice(0,n);if(cols.length<n)break;
    const empt=G.board.map((v,i)=>v<0?i:-1).filter(i=>i>=0);const cells=cols.map(k=>[empt.splice(rnd(empt.length),1)[0],k]);
    const b=G.board.slice();cells.forEach(([i,k])=>b[i]=k);
    const ok=solve(b,6000);if(ok===false)continue;
    // 빽빽하게: 다른 말과 가까울수록, 짝이 가까울수록 상대가 증명하기 어렵다
    let s=(ok?3:0)+Math.random()*2;cells.forEach(([i,k])=>{nb(i).forEach(j=>{if(b[j]>=0)s+=1.2});const m=b.findIndex((v,j)=>v===k&&j!==i);if(m>=0)s+=Math.max(0,4-man(i,m))*.7});
    if(s>bs){bs=s;best=cells}}
  if(!best){const empt=G.board.map((v,i)=>v<0?i:-1).filter(i=>i>=0);best=shuffle([...new Set(pool)]).slice(0,n).map(k=>[empt.splice(rnd(empt.length),1)[0],k])}
  commit(2,best);
}
function declare(by,forced){
  G.decl=by;const prover=3-by;G.prover=prover;G.log.unshift({t:`${by==1?'나':G.bot}${forced?'':' — 불가능 선언!'}`,c:'b'});
  if(prover==2){G.phase='botprove';render();DR.after(()=>{const r=solve(G.board,250000);G.paths=r||null;roundEnd(!!r)},1200)}
  else{G.phase='prove';G.t0=Date.now();G.myPaths={};G.ghost={};G.gsel=null;G.cur=null;render();tick()}
}
function ptick(){if(G.phase!='place'||G.turn!=1)return;const tok=G.tp,l=PLACE-(Date.now()-G.tp)/1000,e=root.querySelector('#pc');if(e)e.textContent=Math.max(0,Math.ceil(l));
  if(l<=0){G.prover=1;G.decl=2;G.log.unshift({t:'3분 안에 놓지 못했다',c:'b'});return roundEnd(false)}DR.after(()=>{if(G.tp===tok)ptick()},300)}
function tick(){if(G.phase!='prove')return;const l=PROVE-(Date.now()-G.t0)/1000,e=root.querySelector('#tc');if(e)e.textContent=Math.max(0,Math.ceil(l));if(l<=0)return roundEnd(false);DR.after(tick,300)}
const ghostAt=i=>{for(const [k,c] of Object.entries(G.ghost))if(c===i)return +k;return -1};
const pb=i=>G.board[i]>=0?G.board[i]:ghostAt(i);
const cnt=k=>G.board.filter(v=>v===k).length;
function colorsOnBoard(){const r=[];for(let k=0;k<K;k++)if(cnt(k))r.push(k);return r}
function pairsOnBoard(){return colorsOnBoard().filter(k=>cnt(k)==2||G.ghost[k]!=null)}
function proofDone(){return colorsOnBoard().every(k=>{const p=G.myPaths[k];return (cnt(k)==2||G.ghost[k]!=null)&&p&&p.done})}
function roundEnd(ok){
  const w=ok?G.prover:G.decl;G.pts[w]++;G.res={ok,w};
  G.log.unshift({t:`${G.prover==1?'내':G.bot+'의'} 증명 ${ok?'성공':'실패'} → ${w==1?'나':G.bot} +1`,c:'p'});
  G.loser=3-w;if(G.loser==2)G.starter=rnd(2)?1:2;G.phase=G.pts[1]>=3||G.pts[2]>=3?'end':'roundEnd';
  if(G.phase=='end')DR.record('colorlink',{clear:G.pts[1]>=3,score:G.pts[1],text:`${G.pts[1]} : ${G.pts[2]}`});
  render();
}
function botGhost(i){if(!G.paths)return -1;for(const [k,p] of Object.entries(G.paths))if(cnt(+k)==1&&p[p.length-1]===i)return +k;return -1}
function cellOwner(i){for(const [k,p] of Object.entries(G.myPaths))if(p.cells.includes(i))return +k;if(G.paths)for(const [k,p] of Object.entries(G.paths))if(p.includes(i))return +k;return -1}
function render(){
  DR.status(G.phase=='end'?'끝':`${G.roundN}라운드 · 나 ${G.pts[1]} : ${G.pts[2]} ${G.bot}`);
  const pend=new Map(G.pending.map(([i,k])=>[i,k])),last=new Set(G.lastPl?G.lastPl.cells:[]);
  const cells=G.board.map((v,i)=>{const gh=v<0&&(G.phase=='prove'?ghostAt(i):botGhost(i))>=0,k=v>=0?v:pend.has(i)?pend.get(i):gh?(G.phase=='prove'?ghostAt(i):botGhost(i)):-1,ow=cellOwner(i);
    return `<button class="clc ${last.has(i)?'lt':''} ${pend.has(i)?'pd':''}" data-i="${i}" style="${ow>=0?`background:${PAL[ow]}55`:''}" aria-label="${Math.floor(i/N)+1}행 ${i%N+1}열${k>=0?' '+LET[k]:''}">${k>=0?`<span class="cld ${gh?'gh':''}" style="background:${PAL[k]};color:${k==11||k==1||k==8?'#222':'#fff'}">${LET[k]}</span>`:''}</button>`}).join('');
  const pool=left(),myTurn=G.phase=='place'&&G.turn==1;let side='';
  if(G.phase=='place')side=myTurn?`<div class="row sp"><p class="k">내 차례 · ${need()}개 놓기${need()==2?' (서로 다른 색)':''}</p><span class="mut">남은 <b id="pc">${PLACE}</b>초</span></div>
    <div class="clp">${[...new Set(pool)].map(k=>`<button class="clk ${G.col===k?'on':''}" data-k="${k}" style="background:${PAL[k]};color:${k==11||k==1||k==8?'#222':'#fff'}" aria-label="${LET[k]} 색">${LET[k]}<small>${pool.filter(x=>x==k).length}</small></button>`).join('')}</div>
    <p class="mut" style="font-size:13px">색을 고르고 빈칸을 누른다. 놓은 말을 다시 누르면 취소.</p>
    <div class="row"><button class="go" id="cm" ${G.pending.length==need()?'':'disabled'}>배치 완료</button>${G.placedTurns?'<button id="dc">불가능 선언</button>':''}</div>
    <p class="mut" style="font-size:13px">상대가 방금 놓은 뒤 모든 짝을 이을 수 없다고 보면 <b>불가능 선언</b>. 상대가 ${PROVE/60}분 안에 증명하면 상대 +1, 못 하면 내가 +1.</p>`
    :`<p class="k">${G.bot}의 차례</p><p class="mut">생각하는 중…</p>`;
  else if(G.phase=='prove'){const ks=colorsOnBoard(),tc=k=>k==11||k==1||k==8?'#222':'#fff';
    side=`<p class="k">증명하라 · 남은 <b id="tc">${PROVE}</b>초</p>
    <p class="mut" style="font-size:13px"><b>한 짝만 놓인 색</b>(점선)은 먼저 색을 누르고 빈칸을 눌러 짝을 놓는다. 그다음 말을 누르고 이웃 칸을 차례로 눌러 짝까지 길을 긋는다. 길은 양 끝 포함 ${MINLEN}칸 이상, 다른 길과 겹칠 수 없다. 길 위 칸을 다시 누르면 거기까지 지운다.</p>
    <div class="clp">${ks.map(k=>{const p=G.myPaths[k],single=cnt(k)==1;return `<button class="clk ${single?'sg':''} ${p&&p.done?'ok':''} ${G.cur===k||G.gsel===k?'on':''}" ${single?`data-gk="${k}"`:'tabindex="-1"'} style="background:${PAL[k]};color:${tc(k)}" aria-label="${LET[k]}${single?' 짝 놓기':''}">${LET[k]}${p&&p.done?'✓':single&&G.ghost[k]==null?'<small>짝?</small>':''}</button>`}).join('')}</div>
    ${G.gsel!=null?`<p style="font-size:14px"><b>${LET[G.gsel]}</b>의 짝을 놓을 빈칸을 누른다.</p>`:''}
    ${G.warn?'<p class="warn" style="font-size:13px">길이 너무 짧다 — 양 끝 포함 '+MINLEN+'칸 이상</p>':''}<div class="row"><button class="go" id="pf" ${proofDone()?'':'disabled'}>증명 제출</button><button id="gv">포기</button></div>`}
  else if(G.phase=='botprove')side=`<p class="k">${G.bot}가 증명하는 중…</p>`;
  else if(G.phase=='roundEnd'||G.phase=='end')side=`<div class="ann pop"><small>${G.prover==1?'내':G.bot+'의'} 증명</small><b>${G.res.ok?'성공':'실패'}</b><small>${G.res.w==1?'나':G.bot} +1 · 나 ${G.pts[1]} : ${G.pts[2]} ${G.bot}</small></div>
    ${G.phase=='end'?`<h2>${G.pts[1]>=3?'컬러 링크 승리!':'컬러 링크 패배'}</h2><button class="go" id="re">다시 하기</button>`:G.loser==1?'<p>진 사람이 다음 라운드 선을 정한다.</p><div class="row"><button class="go" id="f1">내가 먼저</button><button id="f2">상대가 먼저</button></div>':`<p>${G.bot}가 다음 라운드 선을 정했다: <b>${G.starter==1?'나':G.bot}</b> 먼저.</p><button class="go" id="nr">다음 라운드</button>`}`;
  root.innerHTML=`<div class="grid2"><div class="card"><div class="clb" style="--n:${N}">${cells}</div></div>
  <div class="stackg"><div class="card pop">${side}</div><div class="card"><p class="k">3점 먼저 · ${N}×${N} · ${K}색 × 2개</p><ul class="log">${G.log.slice(0,8).map(l=>`<li class="${l.c||''}">${l.t}</li>`).join('')}</ul></div></div></div>`;
  root.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{G.col=+b.dataset.k;render()});
  root.querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>clickCell(+b.dataset.i));
  on('cm',()=>{const c=G.pending;G.pending=[];commit(1,c)});on('dc',()=>declare(1));
  on('pf',()=>{if(proofDone())roundEnd(true)});on('gv',()=>roundEnd(false));on('nr',newRound);on('f1',()=>{G.starter=1;newRound()});on('f2',()=>{G.starter=2;newRound()});
  root.querySelectorAll('[data-gk]').forEach(b=>b.onclick=()=>{const k=+b.dataset.gk;G.gsel=G.gsel===k?null:k;G.cur=null;render()});on('re',newMatch);
}
function clickCell(i){
  if(G.phase=='place'&&G.turn==1){
    const pi=G.pending.findIndex(x=>x[0]==i);if(pi>=0){G.pending.splice(pi,1);return render()}
    if(G.board[i]>=0||G.col==null)return;const k=G.col;
    const avail=left().filter(x=>x==k).length-G.pending.filter(x=>x[1]==k).length;
    if(avail<=0||G.pending.length>=need()||G.pending.some(x=>x[1]==k))return;
    G.pending.push([i,k]);render();return}
  if(G.phase=='prove'){
    if(G.gsel!=null){if(pb(i)<0&&!Object.values(G.myPaths).some(q=>q.cells.includes(i))){const k=G.gsel;G.ghost[k]=i;delete G.myPaths[k];G.gsel=null;render()}return}
    const v=pb(i);
    if(G.cur!=null){const p=G.myPaths[G.cur],end=p.cells[p.cells.length-1];
      if(nb(end).includes(i)&&(v<0||v===G.cur&&i!==p.cells[0])&&!Object.values(G.myPaths).some(q=>q.cells.includes(i)))return extend(i)}
    if(v>=0&&pairsOnBoard().includes(v)){G.myPaths[v]={cells:[i],done:false};G.cur=v;return render()}
    const ow=Object.entries(G.myPaths).find(([k,p])=>p.cells.includes(i));
    if(ow){const p=ow[1],j=p.cells.indexOf(i);p.cells=p.cells.slice(0,j+1);p.done=false;G.cur=+ow[0];return render()}}
}
function extend(i){
  G.warn=0;const k=G.cur;if(k==null)return;const p=G.myPaths[k];if(!p||p.done)return;const end=p.cells[p.cells.length-1];
  if(!nb(end).includes(i))return;
  if(pb(i)>=0&&pb(i)!==k)return;
  if(Object.values(G.myPaths).some(q=>q!==p&&q.cells.includes(i)))return;
  if(pb(i)===k){if(i===p.cells[0])return;if(p.cells.length+1<MINLEN){G.warn=1;return render()}p.cells.push(i);p.done=true;G.cur=null;return render()}
  p.cells.push(i);render();
}
function intro(){
  DR.status('준비');
  root.innerHTML=`<div class="card"><p class="k">7일차 결승 2회전</p><h2>컬러 링크</h2>
  <div class="rule"><ol><li>${N}×${N} 판, ${K}가지 색 말이 2개씩 (모두 ${K*2}개).</li>
  <li>처음 차례는 1개, 그다음부터는 차례마다 <b>서로 다른 색 2개</b>를 놓는다.</li>
  <li>같은 색 두 말은 상하좌우로 이어진 길로 연결될 수 있어야 한다. 길은 양 끝을 포함해 <b>${MINLEN}칸 이상</b>, 다른 길과 겹치거나 엇갈릴 수 없다.</li>
  <li>한 짝만 놓인 말도 규칙을 지키며 짝과 이어질 수 있어야 한다. 차례마다 ${PLACE/60}분 안에 놓지 못하면 그 라운드는 진다.</li>
  <li>상대가 놓은 직후 <b>불가능 선언</b>을 할 수 있다. 방금 놓은 사람은 ${PROVE/60}분 안에 <b>한 짝만 놓인 말의 짝까지 직접 놓고</b> 모든 길을 그려 증명한다. 성공하면 그 사람 +1, 못 하면 선언한 사람 +1.</li>
  <li>첫 라운드 선은 동전으로 정하고, 그다음부터는 진 사람이 선을 정한다. 5라운드 3선승.</li></ol></div>
  <p class="mut" style="font-size:14px">1:1 (나 vs 봇). 판 크기는 방송에서 밝히지 않아 ${N}×${N}로 정했다.</p><button class="go" id="go">시작</button></div>`;on('go',newMatch);
}
DR.games.colorlink={title:'컬러 링크',start(r){root=r;intro()}};
DR.linkTest={solve,state:()=>G,declare:b=>declare(b)};
}

/* =================== 결승 3회전: 수식 신호등 =================== */
{
const rnd=DR.rnd,shuffle=DR.shuffle;
let root,G;
const $=s=>root.querySelector(s);
const on=(id,f)=>{const e=root.querySelector('#'+id);if(e)e.onclick=f};
const L=9,OPS='+-×÷^',KEYS='0123456789+-×÷^=';let BAN=new Set();
// 식 계산: ^(오른쪽부터) > × ÷ > + −. 형식이 틀리면 null
function evalExpr(s){
  if(!s.length||OPS.includes(s[0])||OPS.includes(s[s.length-1]))return null;
  const t=[];let num='';for(const ch of s){if(OPS.includes(ch)){if(!num)return null;t.push(num);t.push(ch);num=''}else{if(num=='0')return null;num+=ch}}if(!num)return null;t.push(num);
  let v=t.map((x,i)=>i%2?x:Number(x));
  // ^
  for(let i=v.length-2;i>0;i-=2)if(v[i]=='^'){const b=v[i-1],e=v[i+1];if(b===0&&e===0)return null;if(e>12||Math.abs(b)>99)return null;v.splice(i-1,3,Math.pow(b,e));}
  for(let i=1;i<v.length;){if(v[i]=='×'||v[i]=='÷'){const a=v[i-1],b=v[i+1];if(v[i]=='÷'&&b===0)return null;v.splice(i-1,3,v[i]=='×'?a*b:a/b)}else i+=2}
  let r=v[0];for(let i=1;i<v.length;i+=2)r=v[i]=='+'?r+v[i+1]:r-v[i+1];
  return Number.isFinite(r)?r:null;
}
function valid(s){if(s.length!==L)return false;const p=s.split('=');if(p.length!==2)return false;const a=evalExpr(p[0]),b=evalExpr(p[1]);return a!=null&&b!=null&&Math.abs(a-b)<1e-9}
function signal(guess,ans){
  const res=Array(L).fill('r'),cnt={};
  for(let i=0;i<L;i++){if(guess[i]===ans[i])res[i]='g';else cnt[ans[i]]=(cnt[ans[i]]||0)+1}
  for(let i=0;i<L;i++)if(res[i]!='g'&&cnt[guess[i]]>0){res[i]='y';cnt[guess[i]]--}
  return res;
}
// 무작위 식 조각
function randExpr(len,fix){
  for(let t=0;t<20;t++){let s='',op=true;
    for(let pos=0;pos<len;pos++){const rem=len-pos;let ch;
      if(fix&&fix[pos]&&fix[pos]!=='=')ch=fix[pos];
      else for(let k=0;k<6;k++){
        if(op||rem==1)ch=String(Math.random()<.85?1+rnd(9):rnd(10));
        else ch=Math.random()<.55?String(rnd(10)):OPS[rnd(Math.random()<.15?5:4)];
        if(!BAN.has(ch))break}
      op=OPS.includes(ch);s+=ch}
    if(evalExpr(s)!=null)return s}
  return null;
}
function randEq(fix){
  for(let t=0;t<400;t++){
    const e=fix&&fix.indexOf('=')>=0?fix.indexOf('='):2+rnd(5),fx=fix||[];
    const leftFix=fx.slice(0,e),rightFix=fx.slice(e+1);
    const md=Math.random();
    if(md<.25){const a=randExpr(e,leftFix);if(!a)continue;const v=evalExpr(a);for(let k=0;k<25;k++){const b=randExpr(L-e-1,rightFix);if(b&&Math.abs(evalExpr(b)-v)<1e-9&&valid(a+'='+b))return a+'='+b}continue}
    if(md<.75){const a=randExpr(e,leftFix);if(!a)continue;const v=evalExpr(a);if(!Number.isInteger(v)||v<0)continue;const r=String(v);if(r.length!==L-e-1)continue;const s=a+'='+r;if(valid(s))return s}
    else{const b=randExpr(L-e-1,rightFix);if(!b)continue;const v=evalExpr(b);if(!Number.isInteger(v)||v<0)continue;const l=String(v);if(l.length!==e)continue;const s=l+'='+b;if(valid(s))return s}
  }
  return null;
}
function consistent(s,hist){return hist.every(h=>signal(h.g,s).join('')===h.r.join(''))}
function botGuess(){
  const hist=G.botHist,fix=Array(L).fill(null);hist.forEach(h=>h.r.forEach((c,i)=>{if(c=='g')fix[i]=h.g[i]}));
  const seen=new Set();hist.forEach(h=>h.r.forEach((c,i)=>{if(c!='r')seen.add(h.g[i])}));BAN=new Set();hist.forEach(h=>h.r.forEach((c,i)=>{if(c=='r'&&!seen.has(h.g[i]))BAN.add(h.g[i])}));
  let best=null,bs=-1;const tries=G.bot.tries;
  for(let t=0;t<tries;t++){const s=randEq(fix);if(!s)continue;if(consistent(s,hist)){BAN=new Set();return s}
    const sc=hist.reduce((a,h)=>a+signal(h.g,s).filter((c,i)=>c==h.r[i]).length,0);if(sc>bs){bs=sc;best=s}}
  BAN=new Set();return best||randEq()||'1+2+3=6+0';
}
function newGame(){
  const b=DR.BOTS[rnd(7)];G={bot:{name:b[0],tries:40+rnd(60)},mine:'',myHist:[],botHist:[],phase:'set',in:'',turn:0};
  do{G.botEq=randEq()}while(!/[-+×÷^]/.test(G.botEq));render();
}
function submitGuess(){
  const g=G.in;if(g.length!==L)return;G.turn++;
  G.myHist.push({g,r:signal(g,G.botEq)});
  const bg=botGuess();G.botHist.push({g:bg,r:signal(bg,G.mine)});G.in='';
  const me=g===G.botEq,bo=bg===G.mine;
  if(me||bo){G.phase='end';G.res=me&&bo?'draw':me?'win':'lose';DR.record('signal',{clear:G.res=='win',score:G.res=='win'?G.turn:null,lowBetter:1,text:G.res=='win'?`${G.turn}번째 추측에 승리`:G.res=='draw'?'무승부':'패배'})}
  render();
}
const row=(h,cls='')=>`<div class="sgr ${cls}">${[...h.g].map((c,i)=>`<span class="sgc ${h.r?h.r[i]:''}">${c}</span>`).join('')}</div>`;
function render(){
  DR.status(G.phase=='end'?'끝':G.phase=='set'?'수식 정하기':`${G.turn+1}번째 추측`);
  const kb=`<div class="sgk">${[...KEYS].map(k=>`<button data-key="${k}">${k}</button>`).join('')}<button data-key="del" aria-label="지우기">⌫</button></div>`;
  const cur=`<div class="sgr cur">${[...Array(L)].map((_,i)=>`<span class="sgc">${G.in[i]||''}</span>`).join('')}</div>`;
  let main='';
  if(G.phase=='set'){const ok=valid(G.in);main=`<p class="k">내 비밀 수식 만들기</p><p class="mut" style="font-size:14px">숫자·기호 9칸으로 <b>참인 등식</b>을 만든다. 등호는 하나, 기호를 잇달아 쓰거나 0으로 시작하는 수는 안 된다. ^는 거듭제곱 (9^0 = 1).</p>
    ${cur}${kb}<p>${G.in.length==L?(ok?'<b style="color:#5fc98a">참인 식</b>':'<span class="warn">참인 식이 아니다</span>'):`${G.in.length}/${L}`}</p><div class="row"><button id="rq">무작위로</button><button class="go" id="ok" ${ok?'':'disabled'}>이 식으로</button></div>`}
  else{main=`<div class="row sp"><p class="k">${G.bot.name}의 수식 맞히기</p><span class="mut">초록 = 자리까지 맞음 · 노랑 = 있지만 다른 자리 · 빨강 = 없음</span></div>
    <div class="sgh">${G.myHist.map(h=>row(h)).join('')}${G.phase=='play'?cur:''}</div>
    ${G.phase=='play'?`${kb}<button class="go" id="sb" ${G.in.length==L?'':'disabled'} style="margin-top:8px">추측 제출</button>`:
    `<h2>${G.res=='win'?'수식 신호등 승리!':G.res=='lose'?'수식 신호등 패배':'같은 차례에 둘 다 맞혔다 — 무승부'}</h2><p>${G.bot.name}의 수식: <b class="mono">${G.botEq}</b></p><button class="go" id="re">다시 하기</button>`}`}
  root.innerHTML=`<div class="grid2"><div class="card">${main}</div><div class="stackg">
  <div class="card"><p class="k">${G.bot.name}가 내 수식을 추리하는 중 ${G.mine?`· 내 수식 <b class="mono">${G.mine}</b>`:''}</p><div class="sgh small">${G.botHist.map(h=>row(h)).join('')||'<p class="mut">아직 없다</p>'}</div></div>
  <div class="card"><p class="k">규칙</p><p class="mut" style="font-size:13px;margin:0">서로의 9칸 수식을 동시에 추측한다. 추측은 참인 식이 아니어도 된다. 같은 문자를 여러 번 넣었는데 정답에 그보다 적게 있으면 남는 쪽은 빨강. 먼저 모두 초록을 만들면 승리.</p></div></div></div>`;
  root.querySelectorAll('[data-key]').forEach(b=>b.onclick=()=>{const k=b.dataset.key;if(k=='del')G.in=G.in.slice(0,-1);else if(G.in.length<L)G.in+=k;render()});
  on('rq',()=>{do{G.in=randEq()}while(!/[-+×÷^]/.test(G.in));render()});on('ok',()=>{G.mine=G.in;G.in='';G.phase='play';render()});on('sb',submitGuess);on('re',newGame);
}
function intro(){
  DR.status('준비');
  root.innerHTML=`<div class="card"><p class="k">7일차 결승 3회전</p><h2>수식 신호등</h2>
  <div class="rule"><ol><li>각자 <b>9칸짜리 참인 수식</b>을 몰래 만든다. 쓸 수 있는 문자: 0~9, +, −, ×, ÷, ^, =.</li>
  <li>차례마다 동시에 상대 수식을 9칸으로 추측한다. 칸마다 신호가 돌아온다: <b style="color:#5fc98a">초록</b> 자리까지 맞음, <b style="color:var(--gold)">노랑</b> 있지만 다른 자리, <b style="color:var(--blood)">빨강</b> 없음.</li>
  <li>먼저 모든 칸을 초록으로 만들면 승리. 같은 차례에 둘 다 맞히면 무승부.</li></ol></div>
  <p class="mut" style="font-size:14px">1:1 (나 vs 봇). 방송에서 결승을 가른 함정: 0이 아닌 수의 0제곱은 1이다.</p><button class="go" id="go">시작</button></div>`;on('go',newGame);
}
DR.games.signal={title:'수식 신호등',start(r){root=r;intro()}};
DR.signalTest={evalExpr,valid,signal,randEq};
}
