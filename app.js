import{Engine}from'./engine.js';
import{draw,qrSvg,icon,plain,animal,piece,tile,PC}from'./art.js';
import{SB_URL,SB_KEY}from'./config.js';
const $=i=>document.getElementById(i);
// ---- 이 기기에 남기는 정보 (막혀 있으면 메모리에만) ----
const mem={};
const load=k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}};
const get=k=>mem[k]??load(k), set=(k,v)=>{mem[k]=v;try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
const uuid=()=>'10000000-1000-4000-8000-100000000000'.replace(/[018]/g,c=>(+c^crypto.getRandomValues(new Uint8Array(1))[0]&15>>+c/4).toString(16));
const token=()=>{let t=get('token');if(!t)set('token',t=uuid());return t};
// ---- 서버 ----
async function rpc(fn,body){
  const c=new AbortController(),t=setTimeout(()=>c.abort(),6000);
  try{const r=await fetch(`${SB_URL}/rest/v1/rpc/${fn}`,{method:'POST',signal:c.signal,headers:{apikey:SB_KEY,'content-type':'application/json'},body:JSON.stringify(body)});if(!r.ok)throw Error(r.status);return await r.json()}finally{clearTimeout(t)}
}
const claim=want=>rpc('join_game',{p_code:G.code,p_token:token(),p_want:want});
// ---- 상태 ----
let G,S,taken=[],each=0,fails=0,timer,invite=false,run=0; // S: {seat,host,online,open} seat 0은 '기기 하나로'
const save=()=>{set('g:'+G.code,S);set('last',G.code)};
const url=p=>`${location.origin}${location.pathname}?g=${G.code}${p?'&p='+p:''}`;
const say=t=>$('msg').textContent=t||'';
// ---- 맵 돌리기: 모든 맵이 같은 방향을 쓰고 기기에 기억된다 ----
let rot=[0,90,180,270].includes(get('rot'))?get('rot'):0, minis=[];
const spin='<div class="spin"><button data-rot="90">맵 돌리기</button><button class="link" data-rot="0">처음 방향으로</button></div>';
function paint(){
  if(!G)return;draw($('map'),G,{rot,...(S.open?{goal:G.goal}:{})});
  minis.forEach(([id,o])=>$(id)&&draw($(id),G,{rot,...o}));
  document.querySelectorAll('[data-rot="0"]').forEach(b=>b.style.visibility=rot?'visible':'hidden');
  $('note').textContent=rot?'실제 보드를 깔 때는 "처음 방향으로"를 누른 뒤 보세요.':'타일 번호가 왼쪽 위에 보이면 정방향, 오른쪽 아래에 보이면 180° 돌려 놓으세요.';
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-rot]');if(!b)return;rot=+b.dataset.rot?(rot+90)%360:0;set('rot',rot);paint()});
$('spin').innerHTML=spin;
// ---- 대화상자 ----
function show(title,body,btns){$('dt').textContent=title;$('dbody').innerHTML=body;$('dbtn').innerHTML='';
  btns.forEach(([t,f,m])=>{const b=document.createElement('button');b.textContent=t;if(m)b.className='main';b.onclick=f;$('dbtn').append(b)});if(!$('dlg').open)$('dlg').showModal();$('dlg').scrollTop=0}
const shut=()=>$('dlg').close();
$('dlg').addEventListener('close',()=>{$('dbody').innerHTML='';minis=[]});
// ---- 단서 ----
function clue(i){const own=G.players[i].map(k=>G.clues[k]);
  show(`플레이어 ${i+1}의 단서`,own.map(c=>`<p class="clue">${c.text}</p>`).join('')+`<details><summary>맵에서 내 단서에 맞는 칸 보기</summary>${spin}${own.map((c,j)=>`${own.length>1?`<p class="soft">단서 ${j+1}</p>`:''}<svg class="mini" id="mini${j}"></svg>`).join('')}</details>`,[['단서 숨기기',shut,1]]);
  minis=own.map((c,j)=>['mini'+j,{lit:c.set}]);paint()}
const seatButtons=()=>`<div class="who">${G.players.map((_,i)=>`<button data-seat="${i+1}" style="border-color:${PC[i]}">플레이어 ${i+1}</button>`).join('')}</div>`;
function me(note){
  const el=$('me'),s=S.seat;el.style.setProperty('--pc',s?PC[s-1]:'');
  if(s)el.innerHTML=`<p class="soft">내 자리</p><h2>플레이어 ${s}</h2><p class="soft">단서${G.n===2?' 두 개':''}는 혼자만 보세요. 언제든 다시 볼 수 있습니다.</p><button class="main" id="mine">내 단서 보기</button><button class="link" id="wrong">자리가 잘못됐나요?</button>`;
  else if(s===0)el.innerHTML=`<h2>단서 확인</h2><p class="soft">기기를 넘겨받은 사람이 자기 번호를 누르고 혼자만 보세요.</p>${seatButtons()}`;
  else el.innerHTML=note?`<h2>몇 번 플레이어인가요?</h2><p>${note}</p>${seatButtons()}`:'<h2>자리를 찾는 중입니다</h2>';
}
$('me').onclick=e=>{const b=e.target.closest('button');if(!b)return;
  if(b.id==='mine')return clue(S.seat-1);
  if(b.id==='wrong'){S.prevSeat=S.seat;S.seat=null;return me('다른 사람과 겹치지 않는 번호를 고르세요.')}
  const i=+b.dataset.seat;if(!i)return;
  if(S.seat===0)return show(`플레이어 ${i} 차례`,'<p>다른 사람이 화면을 보고 있지 않은지 확인하세요.</p>',[['단서 보기',()=>clue(i-1),1],['닫기',shut]]);
  S.seat=i;save();me();render()};
// ---- 초대 QR (생성자 화면) ----
function panel(){
  const el=$('invite');el.hidden=!invite;$('showqr').hidden=!S.host||invite;if(!invite)return;
  const full=taken.length>=G.n, auto=!each;
  if(auto&&full){el.innerHTML='<h2>모두 참가했습니다</h2><p class="soft">각자 자기 화면에서 단서를 확인하세요.</p><div class="row" style="margin-top:12px"><button data-a="close">QR 닫기</button></div>';return}
  el.innerHTML=auto
    ?`<h2>이 QR을 찍어 참가하세요</h2><p class="soft">찍은 순서대로 빈 자리를 받습니다.</p>${qrSvg(url())}<div class="seats" aria-label="${G.n}명 중 ${taken.length}명 참가">${G.players.map((_,i)=>`<span class="${taken.includes(i+1)?'on':''}">${i+1}</span>`).join('')}</div><p>${G.n}명 중 ${taken.length}명 참가</p><div class="row" style="margin-top:12px"><button data-a="copy">링크 복사</button><button data-a="close">QR 닫기</button></div><button class="link" data-a="each">자동 배정이 안 되면 한 명씩 QR 보여주기</button>`
    :`<h2>플레이어 ${each}용 QR</h2><p class="soft">한 사람만 찍고, 찍은 뒤 '다음'을 누르세요.</p>${qrSvg(url(each))}<div class="row"><button data-a="prev" ${each<=2?'disabled':''}>이전</button><button class="main" data-a="next">${each<G.n?'다음':'완료'}</button></div>${S.online&&S.manual?'':S.online?'<button class="link" data-a="auto">QR 하나로 자동 배정하기</button>':'<p class="soft" style="margin-top:10px">서버에 연결되지 않아 한 명씩 배정합니다.</p>'}`;
}
$('invite').onclick=async e=>{const b=e.target.closest('button');if(!b)return;const a=b.dataset.a;
  if(a==='copy'){try{await navigator.clipboard.writeText(url());b.textContent='복사됨'}catch{b.textContent='복사할 수 없음'}return}
  if(a==='close')invite=false;if(a==='each')each=2;if(a==='auto')each=0;if(a==='prev')each--;
  if(a==='next'){if(!S.online&&!S.manual){S.manual=true;save()}if(each<G.n)each++;else{invite=false;each=S.online&&!S.manual?0:2}}
  panel()};
$('showqr').onclick=()=>{invite=true;panel();scrollTo({top:0});poll()};
async function poll(){
  clearTimeout(timer);if(!G||!S.host||!invite)return;const mine=run;
  if(!document.hidden)try{
    if(!S.online){const r=await claim(S.seat||1);if(mine!==run)return;
      // 서버가 늦게 살아난 경우: 내 번호를 그대로 잡았을 때만 자동 배정으로 돌아갈 수 있다
      if(r.seat===(S.seat||1)){S.online=true;S.seat=r.seat;save();me()}taken=r.taken}
    else taken=(await rpc('game_status',{p_code:G.code})).taken;
    if(mine!==run)return;fails=0;panel();
  }catch{if(mine!==run)return;if(++fails===2&&!each){each=2;S.online=false;panel()}}
  if(taken.length<G.n)timer=setTimeout(poll,3000);
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)poll()});
// ---- 화면 ----
function render(){
  $('home').hidden=!!G;$('game').hidden=!G;if(!G)return;
  paint();
  $('key').innerHTML=[[plain(animal('C')),'퓨마 영역'],[plain(animal('B')),'곰 영역'],[piece({k:'stone',c:'white'}),'선돌'],[piece({k:'shack',c:'white'}),'버려진 오두막']].map(([a,b])=>`<span>${icon(a)}${b}</span>`).join('');
  $('answer').textContent=S.open?'정답 다시 보기':'정답 공개';panel();
}
function home(msg){G=S=null;run++;clearTimeout(timer);say(msg);const l=get('last');$('resume').hidden=!l;render()}
async function open(code,{p=0,pass,host}={}){
  const g=Engine.make(code);if(!g)return home('게임 주소가 올바르지 않습니다. QR을 다시 찍거나 새 게임을 만드세요.');
  const mine=++run;G=g;say('');taken=[];each=0;fails=0;
  S=get('g:'+G.code)||{seat:null,host:!!host};if(pass)S.seat=0;
  if(S.host&&!S.seat&&S.seat!==0)S.seat=1;
  invite=!!host;me();render();if(!pass&&S.seat==null)$('me').scrollIntoView({block:'nearest'});
  if(S.host){if(!S.online)try{const r=await claim(1);if(mine!==run)return;taken=r.taken;S.online=r.seat===1}catch{if(mine!==run)return;each=2}
    save();panel();return poll()}
  if(S.seat!=null)return save();
  try{const r=await claim(p||null);if(mine!==run)return;
    if(r.seat){S.seat=r.seat;S.online=true;save();me()}else me('자리가 모두 찼습니다. 이미 참가했는데 다른 앱이나 브라우저로 열었다면 원래 번호를 고르세요.')}
  catch{if(mine!==run)return;if(p>=1&&p<=G.n){S.seat=p;save();me()}else me('자동 배정을 하지 못했습니다. 게임을 만든 사람에게 번호를 확인하고 고르세요. 1번은 만든 사람입니다.')}
}
const go=(code,o={})=>{history.pushState(null,'',`?g=${code}${o.pass?'&pass=1':''}`);open(code,o);scrollTo({top:0})};
const route=()=>{const q=new URLSearchParams(location.search),c=q.get('g');shutIf();c?open(c,{p:Math.min(5,parseInt(q.get('p'))||0),pass:q.has('pass')}):home()};
const shutIf=()=>$('dlg').open&&shut();
const v=n=>document.querySelector(`input[name=${n}]:checked`).value;
$('new').onclick=()=>go(Engine.newCode(v('m'),v('n')),{host:true});
$('pass').onclick=()=>go(Engine.newCode(v('m'),v('n')),{pass:true});
$('resume').onclick=()=>go(get('last'),{pass:get('g:'+get('last'))?.seat===0});
$('again').onclick=()=>show('새 게임을 만들까요?','<p>새 게임을 만들면 다른 사람도 새 QR을 다시 찍어야 합니다. 지금 게임은 첫 화면에서 다시 열 수 있습니다.</p>',[['새 게임',()=>{shut();history.pushState(null,'',location.pathname);home()},1],['취소',shut]]);
$('hint').onclick=()=>show('공용 힌트를 볼까요?','<p>모두에게 알려주는 정보입니다. 전원이 동의했을 때만 여세요.</p>',[['힌트 보기',()=>show('공용 힌트',`<p class="clue">${G.hint}</p>`,[['닫기',shut,1]]),1],['취소',shut]]);
function reveal(){S.open=true;save();render();show('정답과 모든 단서',`<p>주황색 원으로 표시된 칸이 서식지입니다.</p>${spin}<svg class="mini" id="ans"></svg><ul>${G.players.map((p,i)=>`<li><b>플레이어 ${i+1}</b><br>${p.map(k=>G.clues[k].text).join('<br>')}</li>`).join('')}</ul>`,[['닫기',shut,1]]);minis=[['ans',{goal:G.goal}]];paint()}
$('answer').onclick=()=>S.open?reveal():show('정답을 공개할까요?','<p>서식지와 모든 플레이어의 단서가 이 화면에 나옵니다.</p>',[['정답 공개',reveal,1],['취소',shut]]);
$('ns').innerHTML=[2,3,4,5].map(n=>`<label><input type="radio" name="n" value="${n}" ${n===4?'checked':''}><span>${n}명</span></label>`).join('');
$('hero').innerHTML=[0,1,2,3,4,1].map((t,i)=>`<g transform="translate(${i*45+22} ${i%2*26})">${tile(t,i===1?animal('C'):i===4?animal('B'):i===3?piece({k:'stone',c:'blue'}):i===2?piece({k:'shack',c:'green'}):'')}</g>`).join('');
addEventListener('popstate',route);route();
