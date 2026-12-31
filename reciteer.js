/* Reciteren volgen: Uthmani-tekst -> klanken, en gehoorde klanken -> plek in de tekst.
   Gewoon script: zet alles op globalThis.Reciteer (werkt in de browser en in Node). */
{
const KORT={'\u064e':'َ','\u064f':'ُ','\u0650':'ِ'};
const TANWIN={'\u064b':'َ','\u08f0':'َ','\u064c':'ُ','\u08f1':'ُ','\u064d':'ِ','\u08f2':'ِ'};
const LANG={'َ':'ا','ُ':'ۥ','ِ':'ۦ'}, KORTVAN={'ا':'َ','ۥ':'ُ','ۦ':'ِ'};
const SHADDA='\u0651',SUKUN='\u06e1',STIL=['\u0652','\u06e0'],DOLK='\u0670',HAMZA=['\u0654','\u0655'],IQLAB=['\u06e2','\u06ed'];
const KLINKER=new Set('َُِاۥۦ');
const MODEL={'ں':'ن','۾':'م','ٲ':'ا','۪':'ِ','ڇ':'','ـ':'','ؙ':'','ۜ':''};
const NAAM={'ا':'ءَلِف','ل':'لاااام','م':'مۦۦم','ص':'صاااد','ر':'را','ك':'كاااف','ه':'ها','ي':'يا','ع':'عَين','ط':'طا','س':'سۦۦن','ح':'حا','ق':'قاااف','ن':'نۥۥن'};
const LETTERS=/^[\u0621-\u063a\u0641-\u064a\u0671]$/;

/* Woorden zoals ze getoond worden. In de bron staat na een open tanwin soms een spatie voor de stomme alif. */
const woorden=t=>t.replace(/\u200f/g,'').replace(/([\u08f0\u064b])\s+(?=[اى])/g,'$1').split(/\s+/).filter(w=>/[\u0621-\u064a\u0671]/.test(w));

function letters(w){const uit=[];
  for(const c of w.replace(/[\u0653\u06e4]/g,'').normalize('NFC')){
    if(LETTERS.test(c)||c==='ـ')uit.push({c,m:new Set()});
    else if(c==='\u06e5'||c==='\u06e6'||c==='\u06e7'||c==='\u06e8')uit.push({c,m:new Set()});
    else if(uit.length)uit[uit.length-1].m.add(c)}
  return uit}
const een=(m,t)=>{for(const x of m)if(x in t)return t[x]};

/* Klanken van een hele aya, met per klank het woordnummer: [[klank,woord],...] */
function ayaKlanken(tekst){
  const ws=woorden(tekst),L=[],uit=[];
  ws.forEach((w,wi)=>{const ls=letters(w);
    if(wi===0&&ls.every(l=>![...l.m].some(x=>x in KORT||x in TANWIN||x===SUKUN||x===SHADDA))&&ls.every(l=>NAAM[l.c]))
      {for(const l of ls)for(const k of NAAM[l.c])uit.push([k,wi])}
    else ls.forEach((l,i)=>L.push({...l,w:wi,i}))});
  const vorig=()=>uit.length?uit[uit.length-1][0]:'';
  const volgendeShadda=n=>{for(let j=n+1;j<L.length;j++){const x=L[j];if(x.c==='ٱ'||(x.c==='ا'&&!x.m.size)||x.c==='ى'||x.c==='ـ')continue;return x.m.has(SHADDA)}return false};
  const eersteUit=uit.length===0;
  L.forEach((l,n)=>{const{c,m,w}=l,zet=(...k)=>k.forEach(x=>uit.push([x,w]));
    const laatste=n===L.length-1,hamza=HAMZA.some(h=>m.has(h));
    const kl=een(m,KORT),tan=een(m,TANWIN),dolk=m.has(DOLK),v=vorig();
    const lang=x=>{if(uit.length&&LANG[v]===x)uit[uit.length-1]=[x,w];else if(v!==x)zet(x)};
    if(c==='ٱ'){
      if(uit.length===0){let k='َ';if(L[1]&&L[1].c!=='ل'){const d=L[2]&&een(L[2].m,KORT);k=d==='ُ'?'ُ':'ِ'}zet('ء',k)}
      else if(KORTVAN[v]&&l.i===0)uit[uit.length-1]=[KORTVAN[v],uit[uit.length-1][1]];   // lange klinker vóór verbinding wordt kort
      return}
    if(c==='\u06e5'){if(!laatste)lang('ۥ');return}
    if(c==='\u06e6'||c==='\u06e7'){if(!laatste)lang('ۦ');return}
    if(c==='\u06e8'){zet('ن');return}
    if(STIL.some(s=>m.has(s))&&!hamza)return;
    const kaal=!kl&&!tan&&!m.has(SHADDA)&&!m.has(SUKUN)&&!hamza;
    if(kaal){
      if(dolk){lang('ا');return}                                      // ىٰ وٰ ـٰ
      if(c==='ا'||c==='ى'||c==='ـ'){if(c!=='ـ'&&v==='َ')lang('ا');return}
      if(c==='و'&&(v==='ُ'||v==='ۥ')){lang('ۥ');return}
      if(c==='ي'&&(v==='ِ'||v==='ۦ')){lang('ۦ');return}
      if(IQLAB.some(q=>m.has(q))){zet('م');return}
      if(volgendeShadda(n))return}                                    // samengesmolten: zonneletter, idgham
    zet(hamza||'أإؤئ'.includes(c)||c==='ـ'?'ء':c==='ة'?(laatste?'ه':'ت'):c==='ى'?'ي':c);
    if(kl&&!(laatste&&!dolk))zet(kl);
    if(c==='ل'&&kl==='َ'&&m.has(SHADDA)&&!dolk&&L[n-1]?.c==='ل'&&L[n+1]?.c==='ه'&&L[n+1].w===w&&!L[n+1].m.has(SUKUN))lang('ا');  // Allah
    if(dolk)lang('ا');
    if(tan){const rest=L.slice(n+1),einde=rest.every(x=>x.w===w);
      if(einde){if(tan==='َ'&&c!=='ة')zet('ا')}
      else{zet(tan);if(IQLAB.some(q=>m.has(q)))zet('م');else if(!volgendeShadda(n))zet('ن')}}
  });
  return uit}

/* lengte van madd en verdubbeling negeren */
function kort(k){const uit=[];
  for(const x of k){const v=uit[uit.length-1];if(v&&v[0]===x[0])continue;if(v&&LANG[v[0]]===x[0]){uit[uit.length-1]=x;continue}uit.push(x)}
  return uit}
const kern=g=>kort(g.map(k=>[k in MODEL?MODEL[k]:k]).filter(x=>x[0])).map(x=>x[0]);

/* ayat: lijst teksten -> alles achter elkaar: E klanken, A aya-index, W woord binnen de aya, S begin van elke aya */
function bouw(teksten){const E=[],A=[],W=[],S=[];
  teksten.forEach((t,a)=>{S.push(E.length);for(const[k,w]of kort(ayaKlanken(t))){E.push(k);A.push(a);W.push(w)}});
  S.push(E.length);return{E,A,W,S}}

const LIJKT=['سصث','تطد','ضدظ','ذزظ','هحخ','قكغ','ءعه','من','وۥُ','يۦِ'];
const memo=new Map();
function ruil(a,b){if(a===b)return 1;const k=a+b;let r=memo.get(k);
  if(r===undefined){r=KLINKER.has(a)&&KLINKER.has(b)?-.2:LIJKT.some(g=>g.includes(a)&&g.includes(b))?-.1:-1;memo.set(k,r)}return r}
const weg=c=>KLINKER.has(c)?-.3:-.7;

const vijf=(H,i)=>{let h=0;for(let k=0;k<5;k++)h=(Math.imul(h,43)+H[i+k].charCodeAt(0)*7919)|0;return(h^h>>>14)&262143};
/* zoeken in de hele Koran: hoe goed het moet kloppen bij weinig (E1) tot veel (E4) klanken, en hoeveel beter dan de nummer twee (M) */
const Z={KORT:10,TOP:24,NAKOP:3,SOERA:1.5,AYA:.8,E1:.9,E2:.82,E3:.68,E4:.6,M1:2.6,M2:2.5};
class Volger{
  constructor(tekst){Object.assign(this,tekst);
    if(!this.kop){const E=this.E,n=E.length;tekst.kop=new Int32Array(1<<18).fill(-1);tekst.volg=new Int32Array(n);
      for(let i=0;i+5<=n;i++){const h=vijf(E,i);tekst.volg[i]=tekst.kop[h];tekst.kop[h]=i}
      const kl=t=>[...bouw([t]).E],ta='أَعُوذُ بِٱللَّهِ مِنَ ٱلشَّيۡطَٰنِ ٱلرَّجِيمِ',ba='بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ';
      tekst.INTRO=[kl(ta),kl(ba)];tekst.HEEL=kl(ta+' '+ba);tekst.B=(tekst.soera||[]).map(a=>this.S[a]);Object.assign(this,tekst)}
    this.naar(0,false)}
  /* zet de plek op een aya; vast=true: de gebruiker koos deze aya zelf */
  naar(aya,vast,tot){this.pos=this.S[aya];this.van=this.S[aya];this.tot=this.S[Math.min(this.S.length-1,tot??aya+1)];this.vast=vast;this.mis=0;this.laatste='';this.gevonden=false}
  stap(gehoord){
    const H=kern(gehoord).slice(-40),s=H.join('');
    if(H.length<5||s===this.laatste)return false;this.laatste=s;
    let j=null;
    if(this.vast){j=this.beste(H,this.pos-45,this.pos+35,.45);
      if(j===null&&++this.mis>=3&&H.length>=14)j=this.beste(H,this.pos-900,this.pos+900,.65)}
    else if(H.length>=9)j=this.pagina(H);
    /* niet op deze bladzijde (of echt kwijt): in de hele Koran zoeken */
    if(j===null&&(!this.vast||this.mis>=4))j=this.overal(H);
    if(j===null)return false;
    this.mis=0;this.vast=this.gevonden=true;const w=this.W[j-1],a=this.A[j-1],anders=a!==this.aya||w!==this.woord;
    this.pos=j;this.aya=a;this.woord=w;return anders}
  /* waar begon de stem? eerste klank van het vers waar het gehoorde stuk mee begint, of van het woord als er midden in een vers is begonnen */
  begin(gehoord){let H=kern(gehoord).slice(-40),k=0;const E=this.E,A=this.A,einde=this.pos;
    for(const s of this.van===0||A[einde-1]<7?this.INTRO.slice(0,1):this.INTRO)for(let e=s.length-3;e<=H.length;e++)if(e>k&&this.score(H.slice(Math.max(0,e-s.length),e),s)>=.75)k=e;
    if(H.length-k>=7)H=H.slice(k);
    let p=einde-H.length;for(let q=0;q+10<=H.length;q+=5){const j=this.los(H.slice(q,q+10),einde-H.length-20,einde);if(j&&j[1]>=.5){p=j[0]-10;break}}
    p=Math.max(0,Math.min(p,einde-1));let a=A[Math.min(p+4,einde-1)];
    if(p-this.S[a]<=8)return this.S[a];
    while(p>this.S[a]&&this.W[p-1]===this.W[p])p--;return p}
  pagina(H){return this.beste(H,this.van-30,this.tot+30,H.length>=18?.62:.72,H.length<18)}
  score(H,K){const v=this.E,p=this.vast;this.E=K;this.vast=false;const j=this.beste(H,0,K.length,-9);this.E=v;this.vast=p;return this.sc}
  overal(H){
    /* ta'awwudh en basmala horen niet bij de soera: eraf, en dan eerst kijken of er een soera begint */
    let k=0;for(const s of this.INTRO)for(let e=s.length-3;e<=H.length;e++)if(e>k&&this.score(H.slice(Math.max(0,e-s.length),e),s)>=.75)k=e;
    if(this.van===0&&!this.vast){let q=0;const s=this.INTRO[0];for(let e=s.length-3;e<=H.length;e++)if(this.score(H.slice(Math.max(0,e-s.length),e),s)>=.75)q=e;
      if(q&&H.length-q>=9){const j=this.pagina(H.slice(q));if(j!==null)return j}}   // Al-Fatiha: daar is de basmala zelf een aya
    if(!k&&this.score(H,this.HEEL)>=.6)return null;
    if(k){H=H.slice(k);if(H.length<Z.KORT)return null;if(!this.vast){const j=this.pagina(H);if(j!==null)return j}}
    /* eerst alles wat gehoord is, dan alleen het laatste stuk: een rommelig begin mag het zoeken niet ophouden */
    for(const n of[40,26,18]){if(n<40&&H.length<n+4)continue;const j=this.zoek(n<40?H.slice(-n):H,k>0,n===40&&!this.vast&&H.length+k<38);if(j!==null)return j}
    return null}
  /* plekken die op klanken lijken, met een streepje voor voor het begin van een soera of aya: daar begint men meestal */
  zoek(H,kop,vers){const L=H.length,S=this.S,A=this.A;if(L<Z.KORT)return null;
    const stem=new Map();for(let i=0;i+5<=L;i++)for(let p=this.kop[vijf(H,i)];p>=0;p=this.volg[p]){const v=(p-i)>>4;stem.set(v,(stem.get(v)||0)+1)}
    const r=[],gehad=new Set();
    if(kop||vers)for(const b of this.B){const j=this.los(H,b-2,b+L+8);if(j&&j[1]>.4)r.push([j[0],j[1]*L+(kop?Z.NAKOP:Z.SOERA),j[1]])}
    const top=[...stem].map(([v,n])=>[v,n+(stem.get(v+1)||0)]).sort((a,b)=>b[1]-a[1]).slice(0,Z.TOP);
    for(const[v]of top){if(gehad.has(v-1)||gehad.has(v+1))continue;gehad.add(v);const j=this.los(H,v*16-12,v*16+L+40);if(!j)continue;
      let extra=0;if(vers){const b=j[0]-L,a=A[Math.max(0,Math.min(b+5,this.E.length-1))];if(Math.abs(S[a]-b)<=5)extra=Z.AYA}r.push([j[0],j[1]*L+extra,j[1]])}
    r.sort((a,b)=>b[1]-a[1]);const a=r[0];if(!a)return null;
    const eis=L<14?Z.E1:L<20?Z.E2:L<30?Z.E3:Z.E4;if(a[2]<eis)return null;
    const marge=L<20?Z.M1:Z.M2;return r.some(b=>Math.abs(b[0]-a[0])>12&&b[1]>a[1]-marge)?null:a[0]}
  los(H,lo,hi){const p=this.vast;this.vast=false;const j=this.beste(H,lo,hi,-9);this.vast=p;return j===null?null:[j,this.sc]}
  beste(H,lo,hi,eis,duidelijk){
    lo=Math.max(0,lo);hi=Math.min(this.E.length,hi);const n=hi-lo,E=this.E;let D=new Float32Array(n+1),N=new Float32Array(n+1);
    for(const h of H){const g=weg(h);N[0]=D[0]+g;
      for(let j=1;j<=n;j++){const e=E[lo+j-1];let x=D[j-1]+ruil(h,e);const y=D[j]+g,z=N[j-1]+weg(e);if(y>x)x=y;if(z>x)x=z;N[j]=x}
      [D,N]=[N,D]}
    let b=-1,bw=-1e9;
    for(let j=1;j<=n;j++){const d=lo+j-this.pos,w=D[j]-(this.vast?Math.min(3,d>0?.03*d:-.04*d):0);if(w>bw){bw=w;b=j}}
    this.len=H.length;this.sc=b<0?-9:D[b]/H.length;
    if(b<0||this.sc<eis)return null;
    if(duidelijk)for(let j=1;j<=n;j++)if(Math.abs(j-b)>12&&D[j]>D[b]-1.5)return null;   // nog niet te onderscheiden
    return lo+b}
}
/* Tempo: het herkennen loopt altijd iets achter op de stem. Uit de laatste seconden volgt hoe snel er gelezen wordt;
   daarmee schuift de markering die achterstand vooruit, maar nooit voorbij het einde van de aya. */
class Tempo{
  constructor(v){this.v=v;this.wis()}
  wis(){this.p=[];this.a=-1;this.w=-1;this.t=0}
  toon(nu,achter,stem=true){const v=this.v,p=this.p,l=p[p.length-1];
    if(l&&(v.pos<l[1]-3||v.pos>l[1]+45))p.length=0;
    if(!l||v.pos!==l[1])p.push([nu,v.pos]);while(p.length>2&&nu-p[0][0]>2500)p.shift();
    let j=v.pos;const q=p[p.length-1];
    if(stem&&p.length>1&&nu-q[0]<450){const snel=Math.min(.03,Math.max(0,(q[1]-p[0][1])/Math.max(600,nu-p[0][0])));j=Math.min(v.S[v.aya+1],j+Math.min(12,Math.round(snel*achter)))}
    const w=v.woord===0?0:Math.min(v.W[j-1],v.woord+1);   // het eerste woord van een aya niet overslaan
    /* niet heen en weer springen als de schatting net iets te ver was */
    if(this.a===v.aya&&w<this.w&&this.w-v.woord<=1&&nu-this.t<1500)return this.w;
    if(this.a!==v.aya||w!==this.w)this.t=nu;this.a=v.aya;return this.w=w}
}
globalThis.Reciteer={Z,Tempo,woorden,ayaKlanken,kort,kern,bouw,Volger};
}
