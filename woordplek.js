/* Zoekt in de bladzijde-afbeelding waar elk woord staat. Per aya zijn de vlakken per regel bekend; daarbinnen
   worden de knippen tussen woorden gekozen: het liefst in een brede witte strook, en zo dat elk woord ongeveer
   zo breed is als het in het lettertype hoort te zijn. Uitvoer per aya: per woord [x0,y0,x1,y1] in 0–10000. */
{
const meet=document.createElement('canvas').getContext('2d'),STAP=2;
const breed=w=>{meet.font='40px "Amiri Quran"';return meet.measureText(w.replace(/[\u06d6-\u06dc\u06de\u06e9]/g,'')).width+4};
/* px: beeldpunten van één bladzijde (RGBA), B×H; ayat: [{r:vlakken, x:midden ayanummer, w:woorden}] */
async function woordplekken(px,B,H,ayat){
  /* begint een aya met een paar woorden links van het vorige ayanummer, dan mist dat stukje in de vlakken: aanvullen */
  ayat=ayat.map((a,i)=>{const v=ayat[i-1];if(!v)return a;const q=v.r.slice(-4);
    return q[0]>330&&a.r[1]>=q[3]-60&&a.r[2]>9700?{...a,r:[Math.min(102,q[0]),q[1],q[0],q[3],...a.r]}:a});
  const segs=ayat.map(a=>{const s=[];for(let k=0;k<a.r.length;k+=4){let[x0,y0,x1,y1]=a.r.slice(k,k+4);if(k+4>=a.r.length)x0=a.x+(a.x-x0)*1.04;   // laatste regel: zonder ayanummer
      const l=Math.round(x0/1e4*B),r=Math.round(x1/1e4*B),t=Math.round(y0/1e4*H),b=Math.round(y1/1e4*H),n=Math.max(0,Math.floor((r-l)/STAP)),ink=new Float32Array(n),romp=new Float32Array(n);   // romp: alleen de letters, zonder tekens erboven en eronder
      for(let c=0;c<n;c++){let som=0,ro=0;for(let y=t;y<b;y++)for(let q=0;q<STAP;q++){const o=(y*B+r-1-c*STAP-q)*4;if(Math.min(px[o],px[o+1],px[o+2])<170){const h=(y-t)/(b-t);som++;if(h>.34&&h<.88)ro++}}ink[c]=som/STAP;romp[c]=ro/STAP}   // c telt van rechts naar links
      if(n>3&&ink.reduce((q,v)=>q+(v>0),0)>5)s.push({n,ink,romp,r,y0,y1})}
    return s});
  let inkt=0,maat=0;const br=ayat.map(a=>a.w.map(breed));
  segs.forEach(s=>s.forEach(g=>g.ink.forEach(v=>inkt+=v>0)));br.forEach(b=>b.forEach(v=>maat+=v));const schaal=inkt/maat;
  const uit=[];for(let i=0;i<ayat.length;i++){const a=ayat[i];if(i%2)await new Promise(r=>setTimeout(r));
    /* hizb-sterretje vooraan en sajda-teken achteraan tellen mee als los teken, maar horen niet bij een woord */
    const ster=a.w[0]?.includes('\u06de'),sajda=a.w.at(-1)?.includes('\u06e9'),wil=br[i].map(v=>v*schaal),al=a.w.map(w=>/^\u06de?[اٱأإ]/.test(w));
    if(ster){wil.unshift(42/984*B/STAP);al.unshift(false)}if(sajda){wil.push(28/984*B/STAP);al.push(false)}
    const u=knip(segs[i],wil,B,al);if(u.length){if(ster)u.shift();if(sajda)u.pop()}uit.push(u)}
  return uit}
function knip(segs,wil,B,alif){
  const N=segs.reduce((s,g)=>s+g.n,0),W=wil.length;if(!N||!W)return[];
  const ink=new Float32Array(N),romp=new Float32Array(N),som=new Float32Array(N+1),seg=new Int16Array(N),kost=new Float32Array(N+1);let o=0;
  segs.forEach((g,k)=>{ink.set(g.ink,o);romp.set(g.romp,o);seg.fill(k,o,o+g.n);o+=g.n});for(let c=0;c<N;c++)som[c+1]=som[c]+(ink[c]>0);
  for(let c=1;c<N;c++){if(seg[c]!==seg[c-1]){kost[c]=-1.2;continue}
    const v=Math.min(romp[c],romp[c-1]),e=.03*Math.min(ink[c],ink[c-1]);if(v>0){kost[c]=1+v*.16+e;continue}
    let a=c,b=c;while(a>0&&!romp[a-1]&&seg[a-1]===seg[c])a--;while(b<N-1&&!romp[b+1]&&seg[b+1]===seg[c])b++;kost[c]=e-Math.min(1.2,(b-a+1)*STAP/B*984*.1)}
  /* begint hier een losse alif? smal streepje met wit erna; zo niet, dan kan een woord met alif hier niet beginnen */
  const geen=new Float32Array(N+1);for(let c=0;c<N;c++){let a=c;while(a<N&&!romp[a]&&seg[a]===seg[c])a++;let b=a;while(b<N&&romp[b]&&seg[b]===seg[a])b++;geen[c]=(b-a)*STAP/B*984>13*(segs[seg[c]].y1-segs[seg[c]].y0)/667?2.5:0}
  /* f[c]: beste kosten met woord w eindigend op kolom c */
  let f=new Float32Array(N+1).fill(1e9);f[0]=0;const terug=[];
  for(let w=0;w<W;w++){const g=new Float32Array(N+1).fill(1e9),t=new Int32Array(N+1).fill(-1);
    for(let c=1;c<=N;c++){const s=seg[c-1];if(w===W-1&&c<N)continue;
      for(let v=c-1;v>=0&&seg[v]===s;v--){const br=som[c]-som[v];if(br>wil[w]*2.6+8)break;if(f[v]>1e8||br<1)continue;
        const q=Math.log((br+3)/(wil[w]+3)),k=f[v]+q*q*7+(c<N?kost[c]:0)+(alif[w]?geen[v]:0);if(k<g[c]){g[c]=k;t[c]=v}}}
    terug.push(t);f=g}
  const uit=[];let c=N;if(terug[W-1][N]<0)return[];
  for(let w=W-1;w>=0;w--){const v=terug[w][c];uit[w]=[v,c];c=v}
  const af=[];segs.reduce((s,g)=>(af.push(s),s+g.n),0);
  return uit.map(([v,c])=>{while(v<c-1&&!ink[v])v++;while(c>v+1&&!ink[c-1])c--;const k=seg[v],g=segs[k],x1=(g.r-(v-af[k])*STAP)/B*1e4,x0=(g.r-(c-af[k])*STAP)/B*1e4;return[x0-25,g.y0,x1+25,g.y1]})}
globalThis.woordplekken=woordplekken;
}
