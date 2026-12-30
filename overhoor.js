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
  constructor(tekst){Object.assign(this,{E:tekst.E,A:tekst.A,W:tekst.W,S:tekst.S});this.naar(0)}
  /* pos = eerste klank van het woord dat nu aan de beurt is */
  naar(aya){this.zet(this.S[aya]);this.eerste=true;this.n=undefined}
  zet(pos){this.pos=pos;this.na=this.start=-1e9;this.fout=this.eerste=this.los=false}
  get aya(){return this.pos<this.E.length?this.A[this.pos]:this.S.length-1}
  get woord(){return this.pos<this.E.length?this.W[this.pos]:0}
  einde(p=this.pos){let e=p;while(e<this.E.length&&this.A[e]===this.A[p]&&this.W[e]===this.W[p])e++;return e}
  /* begin hier; de plek is al herkend, dus een half gehoord eerste woord mag wegvallen. Geeft het aantal woorden dat al goed gezegd is */
  begin(pos,g,t,n){let p=pos,r=0;for(let k=0;k<3&&p<this.E.length;k++){this.zet(p);this.los=true;if(r=this.stap(g,t,n))return r;p=this.einde(p)}
    this.zet(pos);this.los=true;return 0}
  /* het woord toch laten zien (hulp); wie intussen al verder las, wordt meteen ingehaald */
  toon(){this.pos=this.einde();this.fout=false;this.eerste=false;this.los=true}
  /* geeft het aantal nieuwe goede woorden */
  stap(g,t,n){const H=schoon(g,t);let goed=0;this.n=n;
    while(this.pos<this.E.length&&this.een(H,n))goed++;
    if(goed)this.fout=false;
    else{const m=this.einde()-this.pos,r=H.filter(h=>h.b>this.na+.5).length;if(!this.eerste&&!this.fout&&(r>=m+Overhoor.VER+4||r>=Math.max(2,m-2)&&n-H[H.length-1].e>=150))this.fout=true}
    return goed}
  /* Is het volgende woord gezegd? Bijna precies goed: meteen. Minder goed verstaan: pas als de woorden erna wél kloppen
     (dan is er gewoon doorgelezen). Een ander of overgeslagen woord lijkt er te weinig op en houdt hem tegen. */
  een(H,n){const i0=H.findIndex(h=>h.b>this.na+.5);if(i0<0)return false;
    const e=this.einde(),P=this.E.slice(this.pos,e),Q=this.E.slice(e,e+Overhoor.VER),V=vormen(P,this.E[e]||'',this.pos===this.S[this.aya]);
    const vorig=this.E.slice(Math.max(0,this.pos-4),this.pos);let best=null;
    for(let s=Math.max(0,i0-2);s<H.length;s++){const terug=s<i0;if(terug&&H[s].b<=this.start)continue;   // het vorige woord kan een klank te veel hebben gepakt
      /* sluit dit aan? direct erna, na een stilte, of na het herhalen van het vorige woord */
      let vrij=this.los||s<=i0||H[s].b-H[s-1].e>=30,over=0;
      if(!vrij&&vorig.length===4&&s-i0>=4){let c=0;for(let k=0;k<4;k++)c+=ruil(vorig[k],H[s-4+k].c);vrij=c<=1.5}
      if(!vrij){for(let k=i0;k<s;k++)over+=erbij(H[k].c);vrij=s-i0<=4}                                  // overgeslagen klanken tellen mee als verschil
      for(const v of V){const r=this.past(v,Q,H,s,n,vrij,terug,over);if(r&&(!best||r.k<best.k-.05||r.k<best.k+.01&&r.s===best.s&&r.t>best.t))best=r}}
    if(!best)return false;this.na=best.t;this.start=H[best.s].b;this.pos=e;this.eerste=this.los=false;return true}
  past(P,Q,H,s,n,vrij,terug,over){const m=P.length,L=Math.min(H.length-s,m+5),K=Math.min(H.length-s,L+Q.length+4);let D=new Float32Array(L+1);
    for(let j=1;j<=L;j++)D[j]=D[j-1]+erbij(H[s+j-1].c);
    for(let i=1;i<=m;i++){const N=new Float32Array(L+1),g=i===m&&KL.has(P[i-1])?.05:weg(P[i-1]);      // slotklinker valt weg bij stoppen
      N[0]=D[0]+g;for(let j=1;j<=L;j++)N[j]=Math.min(D[j-1]+ruil(P[i-1],H[s+j-1].c),D[j]+g,N[j-1]+erbij(H[s+j-1].c));D=N}
    const u=Math.max(m,2.5),{RUIM,STEUN,MAG,SAMEN,STIL}=Overhoor;let best=null;
    for(let b=1;b<=L;b++){const c=vrij?D[b]+over:D[b];if(c>RUIM*u)continue;const na=K-b;
      let ok=!terug&&(c<=.15||c<=MAG*u&&(na>=2||n-H[s+b-1].e>=25)||c<=STIL*u&&na<2&&n-H[H.length-1].e>=60),steun=9;
      for(const l of[Overhoor.NA,Overhoor.VER]){if(Q.length<l&&Q.length<4||na<Math.min(l,Q.length))continue;const x=this.vervolg(Q.slice(0,l),H,s+b,s+K)/Math.min(l,Q.length);if(x<=STEUN&&c/u+x<=SAMEN&&(H[s+b-1].e>this.na)){steun=Math.min(steun,x);ok=true}}
      if(!vrij&&!(m>=3&&c<=MAG*m&&(c<=.05*m||steun<=STEUN)))ok=false;
      const k=c/u+Math.min(steun,.6)*.5;if(ok&&(!best||k<best.k||k===best.k))best={k,s,t:H[s+b-1].e}}
    return best}
  /* hoe goed volgen de volgende klanken, vanaf plek a */
  vervolg(Q,H,a,z){const L=z-a;let D=new Float32Array(L+1);for(let j=1;j<=L;j++)D[j]=D[j-1]+erbij(H[a+j-1].c);
    for(const q of Q){const N=new Float32Array(L+1),g=weg(q);N[0]=D[0]+g;for(let j=1;j<=L;j++)N[j]=Math.min(D[j-1]+ruil(q,H[a+j-1].c),D[j]+g,N[j-1]+erbij(H[a+j-1].c));D=N}
    return Math.min(...D)}
}
/* toegestaan verschil per klank: RUIM als het vervolg klopt (STEUN = vervolg, SAMEN = opgeteld), MAG zonder vervolg, STIL voor een adempauze;
   NA/VER = hoeveel klanken vervolg (kort en lang) */
Object.assign(Overhoor,{RUIM:.45,STEUN:.25,SAMEN:.5,MAG:.06,STIL:.25,NA:7,VER:14});
Object.assign(Reciteer,{Overhoor});
}
