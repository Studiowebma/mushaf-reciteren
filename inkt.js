/* Overhoren: bij welk woord hoort elk stukje inkt van de bladzijde? Letters lopen over regels en over elkaar heen; daarom
   geen rechte vlakken, maar losse stukjes inkt: eerst welke regel, dan welk woord. Tekens gaan mee met de letter waar ze bij staan.
   Uitvoer: per beeldpunt 0 = leeg, 1 = blijft altijd staan (titel, basmala, versnummer), 2+n = woord n van de bladzijde.
   px: RGBA van B×H; ayat: [{x,y: midden versnummer, r: vlakken per regel, n: aantal woorden, plek: vakken per woord, kop: titel erboven?, af: einde basmala}] in 0–10000 */
{
function inktkaart(px,B,H,ayat,ruim){
  const N=B*H,X=v=>v/1e4*B,Y=v=>v/1e4*H,s=B/984,ink=new Uint8Array(N);
  for(let i=0,o=0;i<N;i++,o+=4)if(Math.min(px[o],px[o+1],px[o+2])<205)ink[i]=1;
  /* regels: tekstregels en vaste stroken (titel met basmala, onder de laatste regel) */
  const R=[],basis=[];let tel=0;
  const regel=(y0,y1)=>{let r=R.find(r=>!r.vast&&Math.abs(r.y0-y0)<150);if(!r)R.push(r={y0,y1,w:[]});return r};
  ayat.forEach((a,i)=>{basis.push(tel);const rs=[];for(let k=0;k<a.r.length;k+=4)rs.push([regel(a.r[k+1],a.r[k+3]),a.r[k],a.r[k+2]]);
    if(a.plek?.length===a.n)a.plek.forEach((q,w)=>{if(q)regel(q[1],q[3]).w.push([q[0],q[2],tel+w])});
    else rs.forEach(([r,x0,x1])=>r.w.push([x0,x1,tel+a.n-1]));      // plek van de woorden onbekend: het hele vers tegelijk
    tel+=a.n});
  R.sort((a,b)=>a.y0-b.y0);
  ayat.forEach(a=>{if(!a.kop)return;const r=R.find(r=>Math.abs(r.y0-a.r[1])<150),k=R.indexOf(r),y=r.y0+a.af;R.splice(k,0,{y0:k?R[k-1].y1:0,y1:y,vast:true,w:[]});r.y0=y});
  const l=R[R.length-1];if(l.y1<9700)R.push({y0:l.y1,y1:1e4,vast:true,w:[]});
  if(R[0].y0>500)R.unshift({y0:0,y1:R[0].y0,vast:true,w:[]});
  const nR=R.length,opX=R.map(r=>{const t=new Int32Array(B).fill(-1);if(r.vast)return t;r.w.sort((a,b)=>a[0]-b[0]);
    for(let x=0;x<B;x++){let d=1e9,u=-1;for(const[a,b,k]of r.w){const m=x<X(a)?X(a)-x:x>X(b)?x-X(b):0;if(m<d){d=m;u=k}else if(m===d&&m===0&&Math.abs(x-X((a+b)/2))/(b-a)<.5&&x>X(a)+(X(b)-X(a))/2)u=k}t[x]=u}return t});
  /* versnummers: alles binnen de rand blijft staan */
  const K=new Uint16Array(N),kr=[X(ruim[0]),Y(ruim[1])];
  const C=new Int32Array(N),st=[],S=[null];         // samenhangende stukjes inkt
  const munt=new Uint8Array(N);
  /* precieze midden: een versnummer is links en rechts gelijk (de opgegeven plek kan er een paar puntjes naast zitten) */
  ayat=ayat.map(a=>{const cx=Math.round(X(a.x)),cy=Math.round(Y(a.y)),G=18*s|0;
    const tel=m=>{let n=0;for(let y=Math.max(0,cy-kr[1]*.6|0);y<Math.min(H,cy+kr[1]*.6);y++)for(let u=kr[0]*.6|0;u<=kr[0]*1.02;u++){const l=m-u,q=m+u;if(l>=0&&q<B&&ink[y*B+l]&&ink[y*B+q])n++}return n};
    const n0=Math.max(tel(cx),tel(cx-1),tel(cx+1));let b=n0*1.15,m=0;for(let d=-G;d<=G;d++){const n=tel(cx+d);if(n>b){b=n;m=d}}
    return m?{...a,x:(cx+m)/B*1e4,schuif:m}:a});
  for(const a of ayat){const cx=X(a.x),cy=Y(a.y);for(let y=Math.max(0,cy-kr[1]|0);y<=Math.min(H-1,cy+kr[1]);y++)for(let x=Math.max(0,cx-kr[0]|0);x<=Math.min(B-1,cx+kr[0]);x++)if(((x-cx)/kr[0])**2+((y-cy)/kr[1])**2<=1)munt[y*B+x]=1}
  /* de titelbalk is een eigen stuk, ook als een letter van de regel erboven hem raakt */
  const vol=new Uint8Array(H);for(let y=0;y<H;y++){let n=0;for(let x=0;x<B;x++)n+=ink[y*B+x];vol[y]=n>B*.8}
  for(const r of R)if(r.vast){let a=-1,b=-1;for(let y=Math.max(0,Y(r.y0)-60*s|0);y<Math.min(H,Y(r.y1));y++)if(vol[y]){if(a<0)a=y;b=y}
    if(b-a>30*s)for(let y=a;y<=b;y++)for(let x=0;x<B;x++)if(!munt[y*B+x])munt[y*B+x]=2}
  for(let i=0;i<N;i++){if(!ink[i]||C[i])continue;const c=S.length,m=munt[i];let n=0,sx=0,sy=0,x0=B,x1=0,y0=H,y1=0;C[i]=c;st.push(i);
    while(st.length){const j=st.pop(),x=j%B,y=(j-x)/B;n++;sx+=x;sy+=y;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;
      for(let b=-1;b<2;b++)for(let a=-1;a<2;a++){const u=x+a,v=y+b;if(u<0||v<0||u>=B||v>=H)continue;const k=v*B+u;if(ink[k]&&!C[k]&&munt[k]===m){C[k]=c;st.push(k)}}}
    S.push({n,x:sx/n,y:sy/n,x0,x1,y0,y1,vast:!!m})}
  /* losse randjes tegen een versnummer aan horen bij het versnummer */
  for(const c of S)if(c&&!c.vast)for(const a of ayat){const dx=(c.x-X(a.x))/kr[0],dy=(c.y-Y(a.y))/kr[1];if(dx*dx+dy*dy<1.35&&c.n<60*s*s&&c.x1-c.x0<16*s&&c.y1-c.y0<16*s)c.rand=true}
  /* smalle stukjes van de rand zelf: elk beeldpunt vlak langs het versnummer */
  for(const c of S)if(c&&!c.vast&&!c.rand&&c.n<900*s*s&&c.x1-c.x0<2.4*kr[0]&&c.y1-c.y0<2.4*kr[1])for(const a of ayat){const cx=X(a.x),cy=Y(a.y),nr=S.indexOf(c);if(Math.abs(c.x-cx)>1.3*kr[0]||Math.abs(c.y-cy)>1.3*kr[1])continue;
    let bij=true;for(let y=c.y0;y<=c.y1&&bij;y++)for(let x=c.x0;x<=c.x1;x++)if(C[y*B+x]===nr&&((x-cx)/kr[0])**2+((y-cy)/kr[1])**2>1.42){bij=false;break}
    if(bij)c.rand=true}
  /* en andersom: het puntje van een letter dat net over de rand van het versnummer steekt, blijft bij die letter */
  for(let i=B+1;i<N-B-1;i++)if(munt[i]===1&&ink[i]){const q=S[C[i]];if(q.mee||q.n>200*s*s)continue;
    for(const d of[-1,1,-B,B,-B-1,-B+1,B-1,B+1]){const e=S[C[i+d]];if(e&&e!==q&&!e.vast&&!e.rand){q.mee=e;break}}}
  const rijVan=y=>{const v=y/H*1e4;let k=0,d=1e9;R.forEach((r,i)=>{const m=v<r.y0?r.y0-v:v>r.y1?v-r.y1:0;if(m<d){d=m;k=i}});return k};
  /* letters (grote stukken) eerst */
  const boven=R.map(()=>new Float32Array(B).fill(1e9)),onder=R.map(()=>new Float32Array(B).fill(-1e9));
  const letter=c=>c.n>=200*s*s&&(c.y1-c.y0>=22*s||c.x1-c.x0>=30*s);
  for(let c=1;c<S.length;c++){const q=S[c];if(q.vast)continue;q.letter=letter(q);q.r=rijVan(q.y);
    if(!q.letter){const r=R[q.r],h=(q.y/H*1e4-r.y0)/(r.y1-r.y0);q.letter=!r.vast&&q.n>=90*s*s&&h>.38&&h<.78&&q.x1-q.x0>=10*s}}   // losse hamza op de regel
  for(let i=0;i<N;i++){const c=C[i];if(!c)continue;const q=S[c];if(!q.letter)continue;const x=i%B,y=(i-x)/B;if(y<boven[q.r][x])boven[q.r][x]=y;if(y>onder[q.r][x])onder[q.r][x]=y;
    const w=opX[q.r][x];(q.t??=new Map()).set(w,(q.t.get(w)||0)+1)}
  const drager=new Map();                            // per regel de letters, om tekens aan te hangen
  for(let c=1;c<S.length;c++){const q=S[c];if(!q.letter)continue;const t=[...q.t].sort((a,b)=>b[1]-a[1]);q.w=t[0][0];
    if(t.length>1&&t[1][1]>q.n*.3&&t[1][1]>140*s*s)q.deel=true;      // twee woorden die aan elkaar vastzitten: op de grens knippen
    if(!drager.has(q.r))drager.set(q.r,[]);drager.get(q.r).push(q)}
  /* een woord dat helemaal aan zijn buur vastzit: ook daar knippen */
  const heeft=new Set(S.filter(q=>q?.letter).map(q=>q.w));for(const q of S)if(q?.letter&&!q.deel&&q.t.size>1)for(const[w,n]of q.t)if(w>=0&&!heeft.has(w)&&n>60*s*s)q.deel=true;
  /* hoeveel tekens kunnen er volgens de tekst onder elk woord staan? (alleen kasra's; puntjes zijn dikker en tellen niet mee) */
  const plaats=new Int16Array(tel).fill(99),na=[];ayat.forEach((a,i)=>a.w?.forEach((w,j)=>{const n=q=>(w.match(q)||[]).length;plaats[basis[i]+j]=n(/[\u0650\u0655]/g)+2*n(/[\u064d\u08f2]/g)}));
  const plat=q=>q.y1-q.y0<=17*s&&q.x1-q.x0>q.y1-q.y0&&q.n>=60*s*s&&q.n<.52*(q.y1-q.y0+1)*(q.x1-q.x0+1);
  /* tekens: hoort het bij de regel erboven of eronder? de dichtstbijzijnde letter in dezelfde strook beslist */
  const D=9*s|0;
  for(let c=1;c<S.length;c++){const q=S[c];if(q.vast||q.letter)continue;let r=rijVan(q.y),bd=1e9,br=r;const hoogte=Y(R[r].y1-R[r].y0);
    for(let k=Math.max(0,r-1);k<=Math.min(nR-1,r+1);k++){const gr=k<r?q.y-Y(R[r].y0):k>r?Y(R[r].y1)-q.y:0;if(k<r&&!R[r].vast&&q.y1-q.y0>q.x1-q.x0&&q.n>.5*(q.y1-q.y0+1)*(q.x1-q.x0+1))continue;      // een pauzeteken staat nooit onder een regel
      if(k!==r&&gr>(R[r].vast&&k<r?20*s:.24*Math.min(hoogte,97*s)))continue;
      let t=1e9,o=-1e9;for(let x=Math.max(0,q.x0-D|0);x<=Math.min(B-1,q.x1+D);x++){if(boven[k][x]<t)t=boven[k][x];if(onder[k][x]>o)o=onder[k][x]}
      const g=(t>1e8?90*s:q.y1<t?t-q.y1:q.y0>o?q.y0-o:0)+(R[r].vast&&k<r?(gr<20*s&&t<1e8?-14*s:0):k===r?0:6*s+.55*gr);if(g<bd){bd=g;br=k}}
    if(plat(q)&&!R[br].vast){                       // plat streepje onder de letters van zijn regel?
      let o=-1e9;for(let x=Math.max(0,q.x0-D);x<=Math.min(B-1,q.x1+D);x++)if(onder[br][x]>o)o=onder[br][x];
      if(q.y>o){const w=[0,-13,13,-28,28,-45,45].map(d=>d*s|0).map(d=>opX[br][Math.max(0,Math.min(B-1,Math.round(q.x)+d))]).find(w=>w>=0&&plaats[w]>0),v=R[br+1],diep=(q.y/H*1e4-R[br].y1)/(R[br].y1-R[br].y0);
        if(w!==undefined)plaats[w]--;else if(v&&!v.vast&&diep>-.2){let t=1e9;for(let x=Math.max(0,q.x0-D);x<=Math.min(B-1,q.x1+D);x++)if(boven[br+1][x]<t)t=boven[br+1][x];
          if(t-q.y1<34*s){br++;q.wissel=true}}}}
    q.twijfel=br!==r;q.g=[r,br];
    if(br!==r&&!q.wissel&&!R[r].vast&&!R[br].vast){let d=1e9;for(const e of drager.get(br)||[])d=Math.min(d,Math.hypot(Math.max(0,e.x0-q.x1,q.x0-e.x1),Math.max(0,e.y0-q.y1,q.y0-e.y1)));if(d>24*s)br=r}
    q.r=br;const x=Math.max(0,Math.min(B-1,Math.round(q.x))),op=opX[br];q.w=op[x];if(R[br].vast)continue;
    const M=13*s|0,l=op[Math.max(0,x-M)],m=op[Math.min(B-1,x+M)];
    if(l!==m){let d=1e9;for(const e of drager.get(br)||[]){if(e.deel||e.w!==l&&e.w!==m)continue;const dx=q.x<e.x0?e.x0-q.x:q.x>e.x1?q.x-e.x1:0,dy=q.y<e.y0?e.y0-q.y:q.y>e.y1?q.y-e.y1:0,v=dx+.35*dy;if(v<d){d=v;q.w=e.w}}}}
  /* gestapelde tekens (klinker op shadda, dubbele klinker) horen bij elkaar: het onderste beslist */
  const los=S.filter(q=>q&&!q.vast&&!q.rand&&!q.letter&&q.n>=40*s*s);
  for(const q of los)if(q.g&&q.r===q.g[0]-1&&plat(q)&&!R[q.r].vast)for(const e of los)if(e!==q&&e.r===q.r+1&&e.y>q.y&&e.y0-q.y1<=3*s&&Math.min(e.x1,q.x1)-Math.max(e.x0,q.x0)>.6*(q.x1-q.x0)){q.r=e.r;q.w=e.w;q.stapel=true;break}
  /* kruimels (het stipje in een pauzeteken) gaan mee met het teken waar ze tegenaan zitten */
  const heel=S.filter(q=>q&&!q.vast&&!q.rand&&!q.deel&&q.n>=40*s*s);
  for(const q of S)if(q&&!q.vast&&!q.rand&&q.n<40*s*s){let d=4.5*s;for(const e of heel){const v=Math.max(0,e.x0-q.x1,q.x0-e.x1)+Math.max(0,e.y0-q.y1,q.y0-e.y1);if(v<d&&!e.letter){d=v;q.r=e.r;q.w=e.w}}}
  for(let i=0;i<N;i++){const c=C[i];if(!c)continue;const q=S[c].mee||S[c];K[i]=q.vast||q.rand||R[q.r].vast?1:(q.deel?opX[q.r][i%B]:q.w)+2}
  /* zachte randen van de letters horen erbij */
  let rij=[];for(let i=0;i<N;i++)if(K[i])rij.push(i);
  for(let d=0;d<3;d++){const n=[];for(const i of rij){const x=i%B,k=K[i];if(x>0&&!K[i-1]){K[i-1]=k;n.push(i-1)}if(x<B-1&&!K[i+1]){K[i+1]=k;n.push(i+1)}if(i>=B&&!K[i-B]){K[i-B]=k;n.push(i-B)}if(i<N-B&&!K[i+B]){K[i+B]=k;n.push(i+B)}}rij=n}
  const vak=[];for(const q of S)if(q?.letter&&!q.deel&&q.w>=0){const b=vak[q.w]??=[1e9,-1e9];b[0]=Math.min(b[0],q.x0/B*1e4);b[1]=Math.max(b[1],q.x1/B*1e4)}
  for(const q of S)if(q?.deel)for(const w of q.t.keys())vak[w]=null;
  return{K,B,H,basis,tel,vak,S,R,ayat}}
globalThis.inktkaart=inktkaart;
}
