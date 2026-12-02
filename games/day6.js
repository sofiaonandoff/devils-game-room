/* =================== 6일차 메인 매치: HIT, STAY =================== */
{
const rnd=DR.rnd,shuffle=DR.shuffle;
let root,G;
const $=s=>root.querySelector(s);
const on=(id,f)=>{const e=root.querySelector('#'+id);if(e)e.onclick=f};
const DECK=[[7,1],[6,2],[5,3],[4,4],[3,5],[2,6],[1,7],[-1,7]].flatMap(([v,n])=>Array(n).fill(v));
const ante=r=>r<=16?Math.ceil(r/2):8+5*Math.ceil((r-16)/2);
const sum=c=>c.reduce((a,b)=>a+b,0);
function newGame(){
  const ps=[{name:'나',you:1}].concat(shuffle(DR.BOTS.slice()).slice(0,4).map(b=>({name:b[0],ag:.2+Math.random()*.6})));
  ps.forEach((p,i)=>{p.id=i;p.chips=30;p.out=null});
  G={ps,round:0,first:rnd(5),log:[],outOrder:[]};newRound();
}
const P=i=>G.ps[i],me=()=>G.ps[0],alive=()=>G.ps.filter(p=>p.out==null),inHand=()=>alive().filter(p=>!p.fold);
function seatOrder(){const n=G.ps.length,r=[];for(let k=0;k<n;k++){const p=P((G.first+k)%n);if(p.out==null)r.push(p)}return r}
function newRound(){
  if(alive().length<=1||me().out!=null)return finish();
  G.round++;do{G.first=(G.first+1)%G.ps.length}while(P(G.first).out!=null);
  const a=Math.min(ante(G.round),...alive().map(p=>p.chips));G.ante=a;
  G.cap=Math.min(...alive().map(p=>p.chips))-a;
  G.limit=5+rnd(8);G.deck=shuffle(DECK.slice());G.pot=0;
  alive().forEach(p=>{p.chips-=a;G.pot+=a;p.cards=[G.deck.pop(),G.deck.pop(),G.deck.pop()];p.open=[];p.fold=false;p.stay=false;p.inv=0});
  alive().forEach(p=>{if(!p.you)p.open=[rnd(3)]});
  G.phase='reveal';render();
}
function reveal(i){me().open=[i];startBet(1)}
function startBet(n){
  G.phase='bet'+n;G.bet=0;inHand().forEach(p=>{p.put=0;p.acted=false});G.raises=0;G.order=seatOrder().filter(p=>!p.fold);G.bi=0;betStep();
}
function betStep(){
  const live=inHand();
  if(live.length==1)return showdown();
  if(live.every(p=>p.acted&&p.put==G.bet))return G.phase=='bet1'?startHit():showdown();
  const p=G.order[G.bi%G.order.length];G.bi++;
  if(p.fold||p.acted&&p.put==G.bet)return betStep();
  G.turn=p.id;render();
  if(!p.you)DR.after(()=>botBet(p),650);
}
function act(p,a,x){
  const owe=G.bet-p.put;
  if(a=='fold'){p.fold=true;G.log.unshift({t:`${p.name} 폴드`})}
  else if(a=='call'){pay(p,owe);G.log.unshift({t:`${p.name} ${owe?`콜 ${owe}`:'체크'}`})}
  else if(a=='raise'){const to=Math.min(x,room(p));pay(p,to-p.put);G.bet=to;G.raises++;inHand().forEach(q=>{if(q!==p)q.acted=false});G.log.unshift({t:`${p.name} 레이즈 → ${to}`,c:'p'})}
  p.acted=true;betStep();
}
function pay(p,n){n=Math.max(0,Math.min(n,p.chips));p.chips-=n;p.put+=n;p.inv+=n;G.pot+=n}
// 이번 라운드에 칩을 더 걸 수 있는 한도 (앤티 제외, 두 번의 베팅 합계)
function room(p){return G.cap-p.inv+p.put}
function strength(p){
  const t=sum(p.cards),L=G.limit,gap=L-t;let s;
  if(gap<0)s=.04;else{const g=G.phase=='bet1'&&gap>=3?Math.max(1,gap-2.2):gap;s=[.88,.66,.48,.33,.22,.15,.1][Math.min(6,Math.round(g))]}
  const opp=inHand().length-1;return Math.pow(s,Math.max(.5,opp/2));
}
function botBet(p){
  if(G.turn!==p.id||!G.phase.startsWith('bet'))return;
  const s=strength(p),owe=G.bet-p.put,odds=owe/(G.pot+owe||1),bluff=Math.random()<.07*p.ag,mx=room(p);
  if((s>.55+(1-p.ag)*.15||bluff)&&G.raises<3&&mx>G.bet){const to=Math.min(mx,G.bet+Math.max(1,Math.round((G.pot*(.3+p.ag*.5))*(bluff?.6:s))));if(to>G.bet)return act(p,'raise',to)}
  if(!owe||s>odds+.04||owe<=1&&s>.12)return act(p,'call');
  act(p,'fold');
}
function startHit(){G.phase='hit';G.hitOrder=seatOrder().filter(p=>!p.fold);inHand().forEach(p=>p.stay=false);G.hi=0;hitStep()}
function hitStep(){
  const live=inHand().filter(p=>!p.stay);
  if(!live.length||!G.deck.length)return startBet(2);
  const p=G.hitOrder[G.hi%G.hitOrder.length];G.hi++;
  if(p.fold||p.stay)return hitStep();
  G.turn=p.id;render();
  if(!p.you)DR.after(()=>{const g=G.limit-sum(p.cards);hitAct(p,g>=3||g==2&&Math.random()<.45||g==1&&Math.random()<.12)},600);
}
function hitAct(p,hit){
  if(hit){const c=G.deck.pop();p.cards.push(c);p.open.push(p.cards.length-1);G.log.unshift({t:`${p.name} HIT → ${c}`})}else{p.stay=true;G.log.unshift({t:`${p.name} STAY`})}
  hitStep();
}
function showdown(){
  const live=inHand();let win;
  if(live.length==1)win=live;
  else{const L=G.limit,sc=p=>{const t=sum(p.cards);return t<=L?[0,L-t,-p.cards.length]:[1,t-L,-p.cards.length]};
    const cmp=(a,b)=>{const x=sc(a),y=sc(b);for(let i=0;i<3;i++)if(x[i]!=y[i])return x[i]-y[i];return 0};
    const s=live.slice().sort(cmp);win=s.filter(p=>cmp(p,s[0])==0)}
  const share=Math.floor(G.pot/win.length);let rest=G.pot-share*win.length;
  win.forEach(p=>p.chips+=share);seatOrder().filter(p=>win.includes(p)).forEach(p=>{if(rest>0){p.chips++;rest--}});
  G.winners=win;G.log.unshift({t:`${G.round}R 한계 ${G.limit}: ${win.map(p=>`${p.name}(${sum(p.cards)})`).join('·')} 승리, 팟 ${G.pot}`,c:'p'});
  const dead=alive().filter(p=>p.chips<=0);dead.forEach(p=>{p.out=G.round});if(dead.length)G.outOrder.push(dead);
  G.phase='show';G.turn=null;render();
}
function finish(){
  G.phase='end';
  const firstOut=G.outOrder[0]&&G.outOrder[0].includes(me());
  G.rankTxt=me().out==null?(alive().length==1?'마지막 생존자 — 결승 진출':'생존'):firstOut?'가장 먼저 탈락':'탈락';
  DR.record('hitstay',{clear:!firstOut,score:G.round,text:`${G.round}라운드 · ${G.rankTxt}`});render();
}
function cardH(v,open,cls=''){return `<span class="hs ${open?'':'bk'} ${cls}">${open?v:'?'}</span>`}
function render(){
  DR.status(G.phase=='end'?'끝':`${G.round}라운드 · 앤티 ${G.ante} · 한계 ${G.limit}`);
  const m=me(),show=G.phase=='show'||G.phase=='end';
  const seats=G.ps.map(p=>{const vis=i=>p.you||show&&!p.fold||p.open.includes(i);
    return `<div class="hsp ${G.turn===p.id?'cur':''} ${p.out!=null?'outp':''} ${p.fold?'fd':''} ${show&&G.winners&&G.winners.includes(p)?'win':''}"><div class="row sp"><b>${p.name}</b><span>◆${p.chips}</span></div>
    <div class="hsc">${p.out!=null?'<span class="mut">탈락</span>':(p.cards||[]).map((v,i)=>cardH(v,vis(i),p.open.includes(i)?'op':'')).join('')}</div>
    <small>${p.out!=null?'':p.fold?'폴드':p.stay&&G.phase=='hit'?'STAY':show&&p.cards?`합 ${sum(p.cards)}`:p.put?`베팅 ${p.put}`:''}</small></div>`}).join('');
  let ctl='';
  if(G.phase=='reveal')ctl=`<p><b>공개할 카드 한 장</b>을 고른다. 나머지 두 장은 끝까지 숨긴다.</p><div class="row">${m.cards.map((v,i)=>`<button class="go" data-rv="${i}">${v} 공개</button>`).join('')}</div>`;
  else if(G.phase.startsWith('bet')&&G.turn===0){const owe=G.bet-m.put,mx=room(m);
    ctl=`<p>${G.phase=='bet1'?'1차':'2차'} 베팅 · 팟 <b>${G.pot}</b> · 내 카드 합 <b>${sum(m.cards)}</b> / 한계 ${G.limit}</p>
    <div class="row"><button class="go" id="cl">${owe?`콜 ${owe}`:'체크'}</button>${mx>G.bet&&G.raises<3?`<label>레이즈 → <input type="number" id="rv" min="${G.bet+1}" max="${mx}" value="${Math.min(mx,G.bet+2)}" style="width:70px"></label><button id="rz">레이즈</button>`:''}<button id="fd">폴드</button></div>
    <p class="mut" style="font-size:13px">이번 라운드 최대 베팅은 가장 적은 칩 기준 ${G.cap}개.</p>`}
  else if(G.phase=='hit'&&G.turn===0)ctl=`<p>내 합 <b>${sum(m.cards)}</b> / 한계 <b>${G.limit}</b> · 남은 카드 ${G.deck.length}장</p><div class="row"><button class="go" id="ht">HIT</button><button id="st">STAY</button></div><p class="mut" style="font-size:13px">덱: 7×1, 6×2, 5×3, 4×4, 3×5, 2×6, 1×7, −1×7. 받은 카드는 공개된다.</p>`;
  else if(G.phase=='show')ctl=`<div class="ann pop"><small>한계 ${G.limit}</small><b>${G.winners.map(p=>p.name).join('·')} 승리</b><small>팟 ${G.pot}</small></div><button class="go" id="nx">다음 라운드</button>`;
  else if(G.phase=='end')ctl=`<h2>${G.rankTxt}</h2><p class="mut">${G.round}라운드까지 버텼다.</p><button class="go" id="re">다시 하기</button>`;
  else ctl=`<p class="mut">${G.turn!=null?P(G.turn).name+'의 차례…':''}</p>`;
  root.innerHTML=`<div class="grid2"><div class="card"><div class="row sp"><p class="k">${G.phase=='hit'?'HIT / STAY':G.phase=='bet1'?'1차 베팅':G.phase=='bet2'?'2차 베팅':'라운드 '+G.round}</p><div class="twg"><span>한계 숫자</span><b>${G.limit}</b><span>팟 ${G.pot}</span></div></div>
  <div class="hsg">${seats}</div><div class="pop" style="margin-top:12px">${ctl}</div></div>
  <div class="stackg"><div class="card"><p class="k">칩이 0이 되면 탈락 · 마지막 1명이 결승</p><p class="mut" style="font-size:13px;margin:4px 0 0">앤티는 2라운드마다 1씩 오르고(16라운드 8), 그 뒤로는 2라운드마다 5씩 오른다.</p></div>
  <div class="card"><p class="k">기록</p><ul class="log">${G.log.slice(0,10).map(l=>`<li class="${l.c||''}">${l.t}</li>`).join('')}</ul></div></div></div>`;
  root.querySelectorAll('[data-rv]').forEach(b=>b.onclick=()=>reveal(+b.dataset.rv));
  on('cl',()=>act(m,'call'));on('fd',()=>act(m,'fold'));on('rz',()=>{const v=+$('#rv').value;if(v>G.bet)act(m,'raise',Math.min(v,room(m)))});
  on('ht',()=>hitAct(m,true));on('st',()=>hitAct(m,false));on('nx',newRound);on('re',newGame);
}
function intro(){
  DR.status('준비');
  root.innerHTML=`<div class="card"><p class="k">6일차 메인 매치 · 준결승</p><h2>HIT, STAY</h2>
  <div class="rule"><ol><li>카드 35장: 7(1장) 6(2) 5(3) 4(4) 3(5) 2(6) 1(7) −1(7). 모두 칩 30개로 시작하고 라운드마다 앤티를 낸다.</li>
  <li>8면 주사위로 그 라운드의 <b>한계 숫자</b>(5~12)를 정한다. 카드 3장을 받아 1장을 공개한다.</li>
  <li>1차 베팅(체크·콜·레이즈·폴드) → 선부터 돌아가며 <b>HIT</b>(카드 1장 더, 공개) 또는 <b>STAY</b> → 2차 베팅 → 공개.</li>
  <li>한계 숫자를 넘지 않으면서 가장 가까운 사람이 팟을 가져간다. 합이 같으면 카드가 많은 쪽. 모두 넘었으면 가장 적게 넘은 사람.</li>
  <li>한 라운드에 걸 수 있는 칩은 가장 적은 칩을 가진 사람 기준까지. 칩을 모두 잃으면 탈락.</li></ol></div>
  <p class="mut" style="font-size:14px">5인전 (나 + 봇 4명). 가장 먼저 탈락하지만 않으면 클리어.</p><button class="go" id="go">시작</button></div>`;on('go',newGame);
}
DR.games.hitstay={title:'HIT, STAY',start(r){root=r;intro()}};
}

/* =================== 6일차 감옥 매치: 그라데이션 =================== */
{
const rnd=DR.rnd,shuffle=DR.shuffle;
let root,G;
const on=(id,f)=>{const e=root.querySelector('#'+id);if(e)e.onclick=f};
const COL=['#1d1a1b','#9aa3ab','#6d6a6c','#f4f1ec','#6d6a6c','#9aa3ab','#1d1a1b'],CN=['검정','은색','회색','흰색','회색','은색','검정'],SUMMAX=30;
const valid=a=>a.length==7&&a.every((v,i)=>i==0||v>=a[i-1])&&a.reduce((s,v)=>s+v,0)<=SUMMAX&&[...Array(10).keys()].every(d=>a.filter(v=>v==d).length<=2);
function randPlace(){for(let t=0;t<500;t++){const pool=shuffle([...Array(10).keys()].flatMap(d=>[d,d]));const a=pool.slice(0,7).sort((x,y)=>x-y);if(valid(a)&&(a[6]>=7||Math.random()<.3))return a}return [0,1,2,3,4,5,9]}
function newGame(){
  const ps=[{name:'나',you:1}].concat(shuffle(DR.BOTS.slice()).slice(0,2).map(b=>({name:b[0],skill:.4+Math.random()*.5})));ps.forEach((p,i)=>p.id=i);
  const o=shuffle([0,1,2]);G={ps,a:o[0],b:o[1],wait:o[2],streak:{},log:[],matches:0};G.streak[o[0]]=0;G.streak[o[1]]=0;
  G.place=[0,1,2,3,4,5,6];startMatch();
}
const P=i=>G.ps[i];
function startMatch(){
  G.matches++;const A=P(G.a),B=P(G.b);
  [A,B].forEach(p=>{p.boxes=p.you?null:randPlace();p.used=[];p.pts=0});
  G.round=0;G.lead=Math.random()<.5?G.a:G.b;G.hist=[];
  if(A.you||B.you){G.phase='place';render()}else{G.phase='watch';render();DR.after(()=>autoMatch(),1200)}
}
function placed(){const m=P(0);m.boxes=G.place.slice();G.phase='play';nextTurn()}
function nextTurn(){
  const A=P(G.a),B=P(G.b);
  if(G.round>=7)return endMatch();
  G.round++;G.lp=null;G.rp=null;G.phase='play';render();
  const L=P(G.lead);if(!L.you)DR.after(()=>{G.lp=botLead(L);render();respond()},900);
}
function respond(){const R=P(G.lead==G.a?G.b:G.a);if(!R.you)DR.after(()=>{G.rp=botResp(R,G.lp);compare()},900)}
function botLead(p){const left=[...Array(7).keys()].filter(i=>!p.used.includes(i));
  // 앞서면 중간 값, 아니면 무작위
  return left[Math.random()<p.skill?Math.floor(left.length/2):rnd(left.length)]}
function bounds(o,i){let lo=0,hi=9;o.used.forEach(j=>{const v=o.boxes[j];if(j<i)lo=Math.max(lo,v);if(j>i)hi=Math.min(hi,v)});return [lo,hi]}
function botResp(p,li){
  const o=P(G.lead),cand=[li,6-li].filter(i=>!o.used.includes(i));
  const est=cand.map(i=>{const [lo,hi]=bounds(o,i);const g=i<3?lo+(hi-lo)*.25:i>3?lo+(hi-lo)*.75:(lo+hi)/2;return g});
  const target=Math.max(...est)+(Math.random()<p.skill?.5:Math.random()*2-1);
  const left=[...Array(7).keys()].filter(i=>!p.used.includes(i)).sort((x,y)=>p.boxes[x]-p.boxes[y]);
  const beat=left.find(i=>p.boxes[i]>target);
  return beat!=null&&Math.random()<.5+p.skill*.5?beat:left[0];
}
function compare(){
  const L=P(G.lead),R=P(G.lead==G.a?G.b:G.a),lv=L.boxes[G.lp],rv=R.boxes[G.rp];L.used.push(G.lp);R.used.push(G.rp);
  let w=null;if(lv>rv)w=L;else if(rv>lv)w=R;if(w){w.pts++;G.lead=w.id}
  G.hist.push({L:L.id,li:G.lp,lv,R:R.id,ri:G.rp,rv,w:w?w.id:null});G.phase='cmp';render();DR.after(nextTurn,1700);
}
function autoMatch(){
  const A=P(G.a),B=P(G.b);
  for(let r=0;r<7;r++){const L=P(G.lead),R=L===A?B:A,li=botLead(L);G.lp=li;const ri=botResp(R,li);const lv=L.boxes[li],rv=R.boxes[ri];L.used.push(li);R.used.push(ri);if(lv!=rv){const w=lv>rv?L:R;w.pts++;G.lead=w.id}}
  endMatch();
}
function endMatch(){
  const A=P(G.a),B=P(G.b);
  if(A.pts==B.pts){G.log.unshift({t:`${A.name} ${A.pts} : ${B.pts} ${B.name} — 동점, 재대결`});return startMatch()}
  const w=A.pts>B.pts?A:B,l=w===A?B:A;G.log.unshift({t:`${w.name} ${w.pts} : ${l.pts} ${l.name} 승`,c:'p'});
  G.streak[w.id]=(G.streak[w.id]||0)+1;
  if(G.streak[w.id]>=2){G.phase='end';G.champ=w;DR.record('gradation',{clear:w.you,score:w.you?1:0,text:w.you?'2연승 · 결승 진출':'탈락'});return render()}
  G.streak={[w.id]:G.streak[w.id],[G.wait]:0};G.a=w.id;G.b=G.wait;G.wait=l.id;
  G.phase='between';G.lastW=w;render();
}
function boxH(p,i,show,extra=''){const v=p.boxes?p.boxes[i]:null,used=p.used.includes(i);
  return `<div class="gbx ${used?'used':''} ${extra}" style="--bc:${COL[i]}"><span class="cup"></span><b>${show&&v!=null?v:'?'}</b><small>${CN[i]}</small></div>`}
function render(){
  DR.status(G.phase=='end'?'끝':`${G.matches}번째 대결 · ${G.round}/7`);
  const A=P(G.a),B=P(G.b),mine=[A,B].find(p=>p.you),opp=mine?(mine===A?B:A):null;let main='';
  if(G.phase=='place'){const ok=valid(G.place),s=G.place.reduce((x,y)=>x+y,0);
    main=`<p class="k">상자 7개에 숫자 큐브 배치 · 상대: ${opp.name}</p><p class="mut" style="font-size:14px">왼쪽에서 오른쪽으로 커지거나 같아야 하고, 합은 ${SUMMAX} 이하. 0~9 큐브는 숫자마다 2개씩.</p>
    <div class="gbr">${G.place.map((v,i)=>`<div class="gbx" style="--bc:${COL[i]}"><span class="cup"></span><button data-u="${i}" aria-label="${i+1}번 올리기">▲</button><b>${v}</b><button data-dn="${i}" aria-label="${i+1}번 내리기">▼</button><small>${CN[i]}</small></div>`).join('')}</div>
    <p>합 <b style="color:${s>SUMMAX?'var(--blood)':'inherit'}">${s}</b> / ${SUMMAX} ${ok?'':'<span class="warn">규칙에 맞지 않는다</span>'}</p><div class="row"><button id="rp">무작위 배치</button><button class="go" id="ok" ${ok?'':'disabled'}>배치 완료</button></div>`}
  else if(G.phase=='watch')main=`<p class="k">${A.name} vs ${B.name}</p><p class="mut">봇끼리 대결 중…</p>`;
  else if(G.phase=='between')main=`<div class="ann pop"><small>대결 결과</small><b>${G.lastW.name} 승리</b><small>${G.lastW.name}가 2연승하면 결승</small></div><p>다음 대결: <b>${A.name}</b> vs <b>${B.name}</b></p><button class="go" id="nm">다음 대결</button>`;
  else if(G.phase=='end')main=`<h2>${G.champ.you?'2연승 — 결승 진출!':`${G.champ.name}가 2연승으로 결승에 갔다`}</h2><p>${G.champ.you?'감옥동에서 살아남았다.':'나는 탈락이다.'}</p><button class="go" id="re">다시 하기</button>`;
  else{const myLead=G.lead===mine.id,L=P(G.lead);
    const oppRow=`<div class="gbr">${[...Array(7).keys()].map(i=>{const h=G.hist.find(x=>x.L==opp.id&&x.li==i||x.R==opp.id&&x.ri==i);return boxH(opp,i,!!h,(G.lp===i&&G.lead==opp.id)?'lead':'')}).join('')}</div>`;
    const myRow=`<div class="gbr">${[...Array(7).keys()].map(i=>{const can=G.phase=='play'&&!mine.used.includes(i)&&(myLead&&G.lp==null||!myLead&&G.lp!=null&&G.rp==null);
      return `<button class="gbx ${mine.used.includes(i)?'used':''}" style="--bc:${COL[i]}" data-p="${i}" ${can?'':'disabled'}><span class="cup"></span><b>${mine.boxes[i]}</b><small>${CN[i]}</small></button>`}).join('')}</div>`;
    const last=G.hist.at(-1);
    main=`<div class="row sp"><p class="k">${G.round}/7 라운드 · ${myLead?'내가 선':'상대가 선'}</p><b>${mine.name} ${mine.pts} : ${opp.pts} ${opp.name}</b></div>
    <p class="mut" style="font-size:13px;margin:0">${opp.name}의 상자</p>${oppRow}
    <div style="min-height:52px;margin:8px 0">${G.phase=='cmp'&&last?`<div class="ann pop"><small>${P(last.L).name} ${last.lv} vs ${P(last.R).name} ${last.rv}</small><b>${last.w==null?'무승부 — 선 유지':P(last.w).name+' +1'}</b></div>`:
      G.lp!=null&&!myLead?`<p>${opp.name}가 <b>${CN[G.lp]}</b> 상자를 냈다. 어떤 상자로 받을까?</p>`:myLead&&G.lp==null?'<p>먼저 낼 상자를 고른다. 상대는 색만 본다.</p>':'<p class="mut">상대 차례…</p>'}</div>
    <p class="mut" style="font-size:13px;margin:0">내 상자</p>${myRow}`}
  root.innerHTML=`<div class="grid2"><div class="card">${main}</div><div class="stackg"><div class="card"><p class="k">3인 토너먼트 · 2연승하면 결승</p>
  <table>${G.ps.map(p=>`<tr class="${p.you?'me':''}"><td>${p.name}</td><td class="mut">${p.id==G.wait?'대기':'대결 중'}</td><td class="n">${G.streak[p.id]?G.streak[p.id]+'연승':''}</td></tr>`).join('')}</table></div>
  <div class="card"><p class="k">색의 비밀</p><p class="mut" style="font-size:13px;margin:0">가운데로 갈수록 밝다. 검정은 1번 또는 7번, 은색은 2번 또는 6번, 회색은 3번 또는 5번, 흰색은 4번 상자다. 숫자는 왼쪽에서 오른쪽으로 커지니 색만 봐도 크기를 짐작할 수 있다.</p></div>
  <div class="card"><p class="k">기록</p><ul class="log">${G.log.slice(0,6).map(l=>`<li class="${l.c||''}">${l.t}</li>`).join('')||'<li class="mut">아직 없다</li>'}</ul></div></div></div>`;
  root.querySelectorAll('[data-u]').forEach(b=>b.onclick=()=>{const i=+b.dataset.u;G.place[i]=Math.min(9,G.place[i]+1);render()});
  root.querySelectorAll('[data-dn]').forEach(b=>b.onclick=()=>{const i=+b.dataset.dn;G.place[i]=Math.max(0,G.place[i]-1);render()});
  root.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>{const i=+b.dataset.p;if(G.lead===0&&G.lp==null){G.lp=i;render();respond()}else if(G.lp!=null&&G.rp==null){G.rp=i;compare()}});
  on('rp',()=>{G.place=randPlace();render()});on('ok',placed);on('nm',startMatch);on('re',newGame);
}
function intro(){
  DR.status('준비');
  root.innerHTML=`<div class="card"><p class="k">6일차 감옥 매치</p><h2>그라데이션</h2>
  <div class="rule"><ol><li>상자 7개는 <b>검정·은색·회색·흰색·회색·은색·검정</b>. 가운데로 갈수록 밝다.</li>
  <li>대결마다 0~9 숫자 큐브(숫자마다 2개)를 상자 하나에 하나씩 몰래 넣는다. 왼쪽에서 오른쪽으로 커지거나 같아야 하고, 합은 ${SUMMAX} 이하.</li>
  <li>7라운드. 선이 상자 하나를 내면 상대는 색만 보고 자기 상자 하나를 낸다. 숫자가 큰 쪽이 1점. 비기면 점수 없이 선이 그대로, 이긴 사람이 다음 선.</li>
  <li>점수가 많은 쪽이 대결 승리 (동점이면 재대결). 이긴 사람은 기다리던 사람과 다시 대결한다. <b>2연승</b>하면 결승 진출, 나머지는 탈락.</li></ol></div>
  <p class="mut" style="font-size:14px">3인전 (나 + 봇 2명).</p><button class="go" id="go">시작</button></div>`;on('go',newGame);
}
DR.games.gradation={title:'그라데이션',start(r){root=r;intro()}};
DR.gradTest={valid};
}

/* =================== 6일차 유배지 최후의 대결: 포인트 오목 =================== */
{
const rnd=DR.rnd,shuffle=DR.shuffle;
let root,G;
const $=s=>root.querySelector(s);
const on=(id,f)=>{const e=root.querySelector('#'+id);if(e)e.onclick=f};
const N=13,DIRS=[[0,1],[1,0],[1,1],[1,-1]];
function newGame(){
  G={b:Array(N*N).fill(0),pts:{1:0,2:0},round:0,sel:rnd(2)?1:2,log:[],name:{1:'나',2:DR.BOTS[rnd(7)][0]}};nextRound();
}
const at=(r,c)=>r<0||c<0||r>=N||c>=N?-1:G.b[r*N+c];
function nextRound(){
  G.round++;[1,2].forEach(k=>G.pts[k]=10+Math.floor(G.pts[k]/2));
  G.sel=G.round==1?G.sel:3-G.sel;G.tri=null;G.pick=null;G.bid=[1,1,1];G.phase='select';render();
  if(G.sel==2)DR.after(()=>{G.tri=botSelect();G.phase='bid';render()},900);
}
function lineLen(r,c,k,dr,dc){let n=1;for(const s of[1,-1]){let rr=r+dr*s,cc=c+dc*s;while(at(rr,cc)===k){n++;rr+=dr*s;cc+=dc*s}}return n}
function five(k){for(let i=0;i<N*N;i++)if(G.b[i]===k){const r=Math.floor(i/N),c=i%N;if(DIRS.some(([dr,dc])=>lineLen(r,c,k,dr,dc)>=5))return true}return false}
// 칸 가치: 내가 놓았을 때, 상대가 놓았을 때 만들어지는 줄 길이와 열린 끝
function cellVal(i,k){const r=Math.floor(i/N),c=i%N;let v=0;
  DIRS.forEach(([dr,dc])=>{let n=1,open=0;for(const s of[1,-1]){let rr=r+dr*s,cc=c+dc*s;while(at(rr,cc)===k){n++;rr+=dr*s;cc+=dc*s}if(at(rr,cc)===0)open++}
    v+=n>=5?10000:Math.pow(5,n-1)*(open==2?2:open==1?1:.2)});return v}
function value(i,k){return cellVal(i,k)+.9*cellVal(i,3-k)}
function triples(){const r=[];for(let i=0;i<N*N;i++){const a=Math.floor(i/N),b=i%N;DIRS.forEach(([dr,dc])=>{const cs=[0,1,2].map(t=>[a+dr*t,b+dc*t]);if(cs.every(([x,y])=>at(x,y)===0))r.push(cs.map(([x,y])=>x*N+y))})}return r}
function botSelect(){
  const empty=G.b.every(v=>v==0);if(empty){const m=Math.floor(N/2);return [m*N+m-1,m*N+m,m*N+m+1]}
  let best=null,bs=-1;triples().forEach(t=>{const s=t.reduce((a,i)=>a+cellVal(i,2)+.6*cellVal(i,1),0)+Math.random()*3;if(s>bs){bs=s;best=t}});return best;
}
function botBid(){
  const v=G.tri.map(i=>value(i,2)),tot=v.reduce((a,b)=>a+b,0),B=G.pts[2];
  const crit=v.map(x=>x>=8000);let use=Math.min(B,Math.max(3,Math.round(B*(tot>500?.85:tot>80?.6:.4))));
  if(crit.some(Boolean))use=B;
  let bids=v.map(x=>Math.max(1,Math.floor((use-3)*x/(tot||1))+1));
  while(bids.reduce((a,b)=>a+b,0)>B){const j=bids.indexOf(Math.max(...bids));bids[j]--}
  return bids.map(x=>Math.max(1,x));
}
function resolve(){
  const my=G.bid.slice(),bb=botBid(),res=[];
  G.pts[1]-=my.reduce((a,b)=>a+b,0);G.pts[2]-=bb.reduce((a,b)=>a+b,0);
  G.tri.forEach((i,j)=>{const w=my[j]>bb[j]?1:bb[j]>my[j]?2:3-G.sel;G.b[i]=w;res.push(w)});
  G.last={cells:G.tri.slice(),res};
  G.log.unshift({t:`${G.round}R: 나 ${res.filter(x=>x==1).length}칸 · ${G.name[2]} ${res.filter(x=>x==2).length}칸`});
  const f1=five(1),f2=five(2);
  if(f1||f2||G.round>=40){G.phase='end';G.win=f1&&f2?3-G.sel:f1?1:f2?2:(G.b.filter(x=>x==1).length>=G.b.filter(x=>x==2).length?1:2);
    DR.record('omok',{clear:G.win==1,score:G.win==1?G.round:null,lowBetter:1,text:G.win==1?`${G.round}라운드 만에 오목`:'패배'});render();return}
  G.phase='res';render();
}
function render(){
  DR.status(G.phase=='end'?'끝':`${G.round}라운드 · 선택자 ${G.name[G.sel]}`);
  const tri=new Set(G.tri||[]),last=new Set(G.last?G.last.cells:[]);
  const cand=G.phase=='select'&&G.sel==1&&G.pick!=null?triples().filter(t=>t[0]==G.pick||t[2]==G.pick):[];const ends=new Set(cand.map(t=>t[0]==G.pick?t[2]:t[0]));
  const board=G.b.map((v,i)=>`<button class="ok ${tri.has(i)?'tri':''} ${last.has(i)&&G.phase!='bid'?'last':''} ${G.pick===i?'pk':''} ${ends.has(i)?'end':''}" data-c="${i}" aria-label="${Math.floor(i/N)+1}행 ${i%N+1}열">${v?`<i class="st s${v}"></i>`:''}</button>`).join('');
  let ctl='';
  if(G.phase=='select')ctl=G.sel==1?`<p><b>한 줄로 이어진 빈칸 3개</b>를 고른다. 한쪽 끝을 누르고, 반대쪽 끝(금색 점)을 누른다.</p>${G.pick!=null?'<button id="cx">다시 고르기</button>':''}`:`<p class="mut">${G.name[2]}가 칸을 고르는 중…</p>`;
  else if(G.phase=='bid'){const s=G.bid.reduce((a,b)=>a+b,0);
    ctl=`<p>세 칸에 점수를 몰래 건다 (칸마다 1점 이상). 더 많이 건 쪽이 그 칸에 돌을 놓는다. 같으면 선택자가 아닌 쪽.</p>
    <div class="row">${G.bid.map((v,j)=>`<span class="obid"><small>${j+1}번 칸</small><button data-m="${j}" aria-label="${j+1}번 칸 빼기">−</button><b>${v}</b><button data-p="${j}" aria-label="${j+1}번 칸 더하기">+</button></span>`).join('')}</div>
    <p>합 <b>${s}</b> / 내 점수 ${G.pts[1]}</p><button class="go" id="bd" ${s<=G.pts[1]?'':'disabled'}>걸기</button>`}
  else if(G.phase=='res')ctl=`<div class="ann pop"><small>${G.round}라운드 결과 · 건 점수는 공개되지 않는다</small><b>${G.last.res.map(w=>w==1?'나':G.name[2]).join(' · ')}</b></div><button class="go" id="nx">다음 라운드</button>`;
  else if(G.phase=='end')ctl=`<h2>${G.win==1?'오목 완성 — 게임동으로 복귀!':`${G.name[2]}의 오목 — 유배지에서 탈락`}</h2><button class="go" id="re">다시 하기</button>`;
  root.innerHTML=`<div class="grid2"><div class="card"><div class="obd" style="--n:${N}">${board}</div></div>
  <div class="stackg"><div class="card pop"><div class="row sp"><p class="k">${G.round}라운드</p><span>내 점수 <b>${G.pts[1]}</b> · 상대 <b>?</b></span></div>${ctl}</div>
  <div class="card"><p class="k">규칙</p><p class="mut" style="font-size:13px;margin:0">라운드마다 둘 다 10점을 받고, 쓰지 않은 점수는 절반이 남는다. 선택자는 번갈아 맡는다. 돌 5개를 한 줄로 먼저 놓으면 승리.</p></div>
  <div class="card"><p class="k">기록</p><ul class="log">${G.log.slice(0,6).map(l=>`<li>${l.t}</li>`).join('')||'<li class="mut">아직 없다</li>'}</ul></div></div></div>`;
  root.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>{if(G.phase!='select'||G.sel!=1)return;const i=+b.dataset.c;
    if(G.pick==null){if(G.b[i]==0&&triples().some(t=>t[0]==i||t[2]==i)){G.pick=i;render()}return}
    const t=cand.find(t=>t[0]==i&&t[2]==G.pick||t[2]==i&&t[0]==G.pick);if(t){G.tri=t;G.phase='bid';render()}else if(G.b[i]==0){G.pick=i;render()}});
  root.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>{const j=+b.dataset.m;G.bid[j]=Math.max(1,G.bid[j]-1);render()});
  root.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>{const j=+b.dataset.p;if(G.bid.reduce((a,b)=>a+b,0)<G.pts[1])G.bid[j]++;render()});
  on('cx',()=>{G.pick=null;render()});on('bd',resolve);on('nx',nextRound);on('re',newGame);
}
function intro(){
  DR.status('준비');
  root.innerHTML=`<div class="card"><p class="k">6일차 유배지 · 최후의 대결</p><h2>포인트 오목</h2>
  <div class="rule"><ol><li>${N}×${N} 판. 라운드마다 둘 다 <b>10점</b>을 받는다. 쓰지 않은 점수는 절반만 다음 라운드로 넘어간다.</li>
  <li>선택자(번갈아 맡는다)가 한 줄로 이어진 빈칸 3개를 고른다.</li>
  <li>두 사람이 세 칸에 각각 1점 이상을 몰래 건다. 칸마다 더 많이 건 쪽이 그 칸에 돌을 놓고, 같으면 선택자가 아닌 쪽이 놓는다. 건 점수는 사라지고, 얼마를 걸었는지·몇 점 남았는지는 비공개다.</li>
  <li>돌 5개를 가로·세로·대각선으로 먼저 이으면 승리 — 게임동으로 돌아간다.</li></ol></div>
  <p class="mut" style="font-size:14px">1:1 (나 vs 봇).</p><button class="go" id="go">시작</button></div>`;on('go',newGame);
}
DR.games.omok={title:'포인트 오목',start(r){root=r;intro()}};
}
