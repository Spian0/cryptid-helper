// ---- 규칙과 게임 생성 (화면과 무관한 부분) ----
export const Engine=(()=>{
const T=['물','숲','사막','산','늪'], C=[['white','흰색'],['green','초록색'],['blue','파란색'],['black','검은색']];
// 타일 1~6: 6열x3행. w물 f숲 d사막 m산 s늪, 뒤의 C=퓨마 영역 B=곰 영역
const TILES=['w w w w f f s s w d f f s s d dB dB fB','sC fC fC f f f s s f d d d s m m m m d','s s f f f w sC sC f m w w mC m m m w w',
'd d m m m m d d m w w wC d d d f f fC','s s s m m m s d d w m mB d d w w wB wB','dB d s s s f mB m s s f f m w w w w f']
.map(t=>t.split(' ').map(x=>({t:'wfdms'.indexOf(x[0]),a:x[1]||''})));
const N=108, col=i=>i%12, row=i=>i/12|0;
const dist=(a,b)=>{const q1=col(a),q2=col(b),r1=row(a)-(q1-(q1&1))/2,r2=row(b)-(q2-(q2&1))/2,q=q1-q2,r=r1-r2;return Math.max(Math.abs(q),Math.abs(r),Math.abs(q+r))};
// 단서 목록: 기본 23개, 고급은 검은색을 더한 24개와 각각의 부정형
function clues(adv){
  const L=[];
  for(let a=0;a<5;a++)for(let b=a+1;b<5;b++)L.push({g:'on',tags:[T[a],T[b]],pos:`서식지는 ${T[a]} 또는 ${T[b]}이다`,neg:`서식지는 ${T[a]}도 ${T[b]}도 아니다`,at:c=>c.t===a||c.t===b,r:0});
  const w=(g,r,name,tags,at)=>L.push({g,r,tags,at,pos:`서식지는 ${name}에서 ${r}칸 이내다`,neg:`서식지는 ${name}에서 ${r}칸 이내에 있지 않다`});
  T.forEach((n,k)=>w('w1',1,n,[n],c=>c.t===k));
  w('w1',1,'동물 영역(종류 무관)',['동물'],c=>c.a!=='');
  w('w2',2,'곰 영역',['동물'],c=>c.a==='B'); w('w2',2,'퓨마 영역',['동물'],c=>c.a==='C');
  w('w2',2,'선돌',['구조물'],c=>c.s&&c.s.k==='stone'); w('w2',2,'버려진 오두막',['구조물'],c=>c.s&&c.s.k==='shack');
  C.slice(0,adv?4:3).forEach(([id,n])=>w('w3',3,n+' 구조물',['구조물'],c=>c.s&&c.s.c===id));
  const out=L.map(c=>({...c,text:c.pos,not:false}));
  return adv?out.concat(L.map(c=>({...c,text:c.neg,not:true}))):out;
}
const HINTS=[...T.map(t=>[c=>c.tags.includes(t),`${t}을 언급하는 단서가 없습니다.`]),
 [c=>c.tags.includes('동물'),'동물 영역을 언급하는 단서가 없습니다.'],[c=>c.tags.includes('구조물'),'구조물을 언급하는 단서가 없습니다.'],
 [c=>c.g==='on','"A 또는 B" 형식의 지형 단서가 없습니다.'],[c=>c.g==='w1','"1칸 이내" 단서가 없습니다.'],[c=>c.g==='w2','"2칸 이내" 단서가 없습니다.'],[c=>c.g==='w3','"3칸 이내" 단서가 없습니다.']];
const AB='23456789ABCDEFGHJKMNPQRSTUVWXYZ';
const parse=s=>{const m=/^([BA])([2-5])-?([2-9A-HJKMNP-Z]{5})$/.exec(String(s).trim().toUpperCase());return m&&{adv:m[1]==='A',n:+m[2],code:`${m[1]}${m[2]}-${m[3]}`}};
const newCode=(m,n)=>{let s='';for(let i=0;i<5;i++)s+=AB[Math.random()*AB.length|0];return `${m}${n}-${s}`};
function make(input){
  const p=parse(input); if(!p)return null;
  let h=2166136261; for(const ch of p.code)h=Math.imul(h^ch.charCodeAt(0),16777619);
  const rnd=()=>{h=h+0x6D2B79F5|0;let t=Math.imul(h^h>>>15,1|h);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
  const mix=a=>{for(let i=a.length-1;i>0;i--){const j=rnd()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
  const list=clues(p.adv), n=p.n===2?4:p.n;
  for(;;){
    const tiles=mix([0,1,2,3,4,5]).map(id=>({id,flip:rnd()<.5}));
    const cells=Array.from({length:N},(_,i)=>{const t=tiles[(row(i)/3|0)*2+(col(i)/6|0)],k=row(i)%3*6+col(i)%6;return{...TILES[t.id][t.flip?17-k:k]}});
    const spots=mix([...Array(N).keys()]); let z=0;
    for(const k of['stone','shack'])for(const[c]of C.slice(0,p.adv?4:3))cells[spots[z++]].s={k,c};
    const sets=list.map(c=>{const src=[];cells.forEach((x,i)=>c.at(x)&&src.push(i));return cells.map((_,i)=>src.some(j=>dist(i,j)<=c.r)!==c.not)});
    const size=sets.map(s=>s.filter(Boolean).length);
    for(let t=0;t<20;t++){
      const goal=rnd()*N|0, ok=list.map((_,i)=>i).filter(i=>sets[i][goal]&&size[i]<=94);
      for(let k=0;k<150;k++){
        const pick=mix(ok).slice(0,n); if(pick.length<n)break;
        // 정답은 정확히 한 칸, 어느 단서를 빼도 답이 하나로 정해지지 않아야 한다
        const miss=cells.map((_,i)=>pick.filter(c=>!sets[c][i]).length);
        if(miss.filter(x=>x===0).length!==1)continue;
        if(!pick.every(c=>miss.some((x,i)=>x===1&&!sets[c][i])))continue;
        const got=pick.map(c=>list[c]), hint=mix(HINTS.slice()).find(([f])=>!got.some(f)); if(!hint)continue;
        const per=p.n===2?2:1;
        return{...p,tiles,cells,goal,hint:hint[1],clues:pick.map(c=>({text:list[c].text,set:sets[c]})),players:Array.from({length:p.n},(_,i)=>Array.from({length:per},(_,j)=>i*per+j))};
      }
    }
  }
}
return{make,parse,newCode,clues,dist,T,C};
})();
