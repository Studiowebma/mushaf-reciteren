/* Overhoren: alleen verder als het volgende woord echt goed gezegd is.
   Gebruikt de klanken mét tijd uit reciteer-oor.js; zet Reciteer.Overhoor op globalThis (na reciteer.js). */
{
const KL=new Set('َُِاۥۦ'),PAAR={'َ':'ا','ُ':'ۥ','ِ':'ۦ'},LIJKT=['سصث','تطد','ضدظ','ذزظ','هحخ','قكغ','ءعه','من','وۥُ','يۦِ'];
const MODEL={'ں':'ن','۾':'م','ٲ':'ا','۪':'ِ','ڇ':'','ـ':'','ؙ':'','ۜ':''};
/* prijs van een verschil: lange/korte klinker bijna niets, verwante letter half, andere letter vol */
const ruil=(a,b)=>a===b?0:PAAR[a]===b||PAAR[b]===a?.12:KL.has(a)&&KL.has(b)?.7:'نم'.includes(a)&&'نم'.includes(b)?.2:LIJKT.some(g=>g.includes(a)&&g.includes(b))?.55:1;
const erbij=c=>KL.has(c)?.3:.55, weg=c=>KL.has(c)?.45:1;
/* klanken met begin- en eindtijd; dubbel en lang tellen als één */
function schoon(g,t){const u=[];g.forEach((k,i)=>{const c=k in MODEL?MODEL[k]:k;if(!c)return;const v=u[u.length-1];
    if(v&&(v.c===c||PAAR[v.c]===c)){v.c=c;v.e=t[i];return}u.push({c,b:t[i],e:t[i]})});return u}
/* dezelfde woorden kunnen aan het eind (en aan het begin van een aya) anders klinken: doorlezen, stoppen, samensmelten */
function vormen(P,volgend,begin){const u=[P],m=P.length,kort='َُِ',l=P[m-1];
  if(l==='ن'&&m>=2&&kort.includes(P[m-2])){
    if(m>=4){u.push(P.slice(0,-1),P.slice(0,-2));if(P[m-2]==='َ')u.push([...P.slice(0,-2),'ا'])}   // tanwin: samengesmolten of gestopt
    else if('يورلمن'.includes(volgend))u.push(P.slice(0,-1));
    if(m>=5&&P[m-3]==='ت')u.push([...P.slice(0,-3),'ه'])}
  else if(m>=4&&kort.includes(l)&&P[m-2]==='ت')u.push([...P.slice(0,-2),'ه']);
  if(l==='ن'&&'بمو'.includes(volgend))u.push([...P.slice(0,-1),'م']);
  if(begin&&P[0]==='ء'&&m>=5&&!KL.has(P[2]))for(const v of u.slice())u.push(v.slice(2));               // verbindingshamza na de vorige aya
  return u}
class Overhoor{
  /* mag = toegestaan verschil per klank; bij het herhalen na een fout iets ruimer, omdat het model zich ook kan verhoren */
  constructor(tekst,mag=.05,nog=.08){Object.assign(this,{E:tekst.E,A:tekst.A,W:tekst.W,S:tekst.S,mag,nog});this.naar(0)}
  /* pos = eerste klank van het woord dat nu aan de beurt is */
  naar(aya){this.zet(this.S[aya]);this.eerste=true;this.n=undefined}
  zet(pos){this.pos=pos;this.na=-1e9;this.fout=false;this.sinds=1e9;this.eerste=false}
  get aya(){return this.pos<this.E.length?this.A[this.pos]:this.S.length-1}
  get woord(){return this.pos<this.E.length?this.W[this.pos]:0}
  einde(p=this.pos){let e=p;while(e<this.E.length&&this.A[e]===this.A[p]&&this.W[e]===this.W[p])e++;return e}
  /* het woord toch laten zien (hulp) */
  toon(n){this.pos=this.einde();this.na=n??this.na;this.fout=false;this.sinds=1e9;this.eerste=false}
  /* geeft het aantal nieuwe goede woorden */
  stap(g,t,n){const H=schoon(g,t);let goed=0;this.n=n;
    while(this.pos<this.E.length&&this.een(H,n))goed++;
    if(goed){this.fout=false;this.sinds=1e9}
    else{const m=this.einde()-this.pos,r=H.filter(h=>h.b>this.na+.5).length;if(!this.eerste&&!this.fout&&r>=m+5){this.fout=true;this.sinds=n}}
    return goed}
  een(H,n){let i0=H.findIndex(h=>h.b>this.na+.5);if(i0<0)return false;
    const e=this.einde(),P=this.E.slice(this.pos,e),m=P.length,L=H.length,V=vormen(P,this.E[e]||'',this.pos===this.S[this.aya]);let best=null;
    const vorig=this.E.slice(Math.max(0,this.pos-4),this.pos);
    for(let s=i0;s<L;s++){
      /* sluit dit aan? direct erna, na een stilte, of na het herhalen van het vorige woord */
      let vrij=s-i0<=2||H[s].b-H[s-1].e>=30;
      if(!vrij&&vorig.length===4&&s-i0>=4){let c=0;for(let k=0;k<4;k++)c+=ruil(vorig[k],H[s-4+k].c);vrij=c<=1}
      for(const v of V){const r=this.past(v,H,s,n,vrij);if(r&&(!best||r.q>best.q+.05||r.q>best.q-.01&&r.t>best.t&&r.s===best.s))best=r}}
    if(!best)return false;this.na=best.t;this.pos=e;this.eerste=false;return true}
  past(P,H,s,n,vrij){const m=P.length,L=Math.min(H.length-s,m+5);let D=new Float32Array(L+1);
    for(let j=1;j<=L;j++)D[j]=D[j-1]+erbij(H[s+j-1].c);
    for(let i=1;i<=m;i++){const N=new Float32Array(L+1),slot=i===m&&KL.has(P[i-1]);      // slotklinker valt weg bij stoppen
      N[0]=D[0]+(slot?.05:weg(P[i-1]));for(let j=1;j<=L;j++)N[j]=Math.min(D[j-1]+ruil(P[i-1],H[s+j-1].c),D[j]+(slot?.05:weg(P[i-1])),N[j-1]+erbij(H[s+j-1].c));D=N}
    let b=1;for(let j=2;j<=L;j++)if(D[j]<=D[b])b=j;if(!L)return null;
    const c=D[b],q=1-c/m,na=H.length-s-b,af=c<=.15||na>=2||n-H[s+b-1].e>=25;
    const p=H[s].b>this.sinds?this.nog:this.mag,mag=vrij?p*Math.max(m,3):Math.min(p,.12)*m;
    return af&&c<=mag&&(vrij||m>=3)?{q,s,t:H[s+b-1].e}:null}
}
Object.assign(Reciteer,{Overhoor});
}
