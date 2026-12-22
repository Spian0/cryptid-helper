import{Engine}from'./engine.js';
import qrcode from'./vendor/qrcode.js';
export const COL={white:'#fff',green:'#1fa35b',blue:'#1f6fe0',black:'#15181a'}, PC=['#ff7a59','#ffd166','#6fd6c9','#c9a6ff','#8fc1ff'];
export const FILL=['#4aa3d8','#3f8f4f','#efc65a','#a9b0b5','#6d4a78'];
// 지형 그림 (칸 중심 기준)
export const ART=['<path d="M-15-5q4-5 8 0t8 0 8 0M-11 6q4-5 8 0t8 0" stroke="#d8f0ff"/>',
'<path d="M-9 8l-7 0 7-15 7 15zM8 11l-7 0 7-17 7 17z" fill="#1d5a30"/>',
'<path d="M-17 7q9-12 17-2 8-8 17 2M-6-8h.1M7-10h.1" stroke="#a8741a"/>',
'<path d="M-17 11l11-21 7 12 4-6 12 15z" fill="#5d666c"/><path d="M-10-2l4-8 4 7-4-2z" fill="#fff"/>',
'<path d="M-9 9v-15M-4 9v-10M7 10v-15M12 10v-9" stroke="#c3a6cc"/><path d="M-15 11h12M2 12h14" stroke="#3a2242"/>'];
export const hex=r=>[0,60,120,180,240,300].map(a=>(r*Math.cos(a*Math.PI/180)).toFixed(1)+','+(r*Math.sin(a*Math.PI/180)).toFixed(1)).join(' ');
export const S=30,H=52,xy=i=>{const c=i%12,r=i/12|0;return[c*45+S+4+(c>5?9:0),r*H+H/2+4+(c&1)*H/2+(r/3|0)*9]};
export const animal=a=>a?`<polygon points="${hex(24)}" fill="none" stroke="#fff" stroke-width="5"/><polygon points="${hex(24)}" fill="none" stroke="${a==='C'?'#d3202a':'#111'}" stroke-width="3" ${a==='B'?'stroke-dasharray="7 5"':''}/>`:'';
export const piece=s=>s?`<${s.k==='stone'?'polygon points="-5,-12 5,-12 12,-5 12,5 5,12 -5,12 -12,5 -12,-5"':'polygon points="0,-14 14,11 -14,11"'} fill="${COL[s.c]}" stroke="${s.c==='white'?'#111':'#fff'}" stroke-width="2.5" stroke-linejoin="round"/>`:'';
export const KN={stone:'선돌',shack:'오두막'},CN=Object.fromEntries(Engine.C);
// rot: 0, 90, 180, 270. 칸 위치는 돌리되 그림과 숫자는 바로 서 있게 한다.
export function draw(svg,g,{lit,goal,rot=0}={}){
  const W=572,HT=520,up=`rotate(${-rot})`;
  svg.setAttribute('viewBox',rot%180?`0 0 ${HT} ${W}`:`0 0 ${W} ${HT}`);
  svg.innerHTML=`<g transform="${['',`translate(${HT} 0) rotate(90)`,`translate(${W} ${HT}) rotate(180)`,`translate(0 ${W}) rotate(270)`][rot/90]}">`+g.cells.map((c,i)=>{const[x,y]=xy(i),t=g.tiles[(i/36|0)*2+(i%12/6|0)],k=(i/12|0)%3*6+i%6,num=k===(t.flip?17:0);
    const name=Engine.T[c.t]+(c.a==='C'?', 퓨마 영역':c.a==='B'?', 곰 영역':'')+(c.s?`, ${CN[c.s.c]} ${KN[c.s.k]}`:'');
    return`<g transform="translate(${x} ${y})" ${lit&&!lit[i]?'opacity=".16"':''}><title>${name}</title><polygon points="${hex(29.3)}" fill="${FILL[c.t]}"/><g fill="none" stroke-width="2.4" stroke-linecap="round" transform="${up}">${ART[c.t]}</g>${animal(c.a)}<g transform="${up}">${piece(c.s)}</g>${num?`<g transform="translate(${t.flip?13:-13} ${t.flip?17:-17})"><circle r="10" fill="#0a2327"/><text transform="${up}" y="5.5" text-anchor="middle" font-size="16" font-weight="600" fill="#fff" font-family="sans-serif">${t.id+1}</text></g>`:''}</g>`}).join('')
  +(goal==null?'':(([x,y])=>`<g transform="translate(${x} ${y})" fill="none"><circle r="36" stroke="#0a2327" stroke-width="11"/><circle r="36" stroke="#ff7a59" stroke-width="6"/></g>`)(xy(goal)))+'</g>';
}
export const icon=b=>`<svg viewBox="-30 -30 60 60" aria-hidden="true">${b}</svg>`;
export const tile=(t,x='')=>`<polygon points="${hex(29)}" fill="${FILL[t]}"/><g fill="none" stroke-width="2.4" stroke-linecap="round">${ART[t]}</g>${x}`;
export const plain=(x='')=>`<polygon points="${hex(29)}" fill="#a9b0b5"/>${x}`;
export function qrSvg(text){const q=qrcode(0,'M');q.addData(text);q.make();const n=q.getModuleCount();let d='';
  for(let r=0;r<n;r++)for(let c=0;c<n;c++)if(q.isDark(r,c))d+=`M${c+4} ${r+4}h1v1h-1z`;
  return`<svg class="qr" viewBox="0 0 ${n+8} ${n+8}" role="img" aria-label="QR 코드" shape-rendering="crispEdges"><path fill="#fff" d="M0 0h${n+8}v${n+8}H0z"/><path fill="#000" d="${d}"/></svg>`}
