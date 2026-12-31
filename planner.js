/* Planner: verdeelt wat je wilt lezen of memoriseren over een aantal dagen. Alleen rekenwerk, geen scherm.
   plan: {id, n: naam, k: 'l' lezen | 'h' memoriseren, a,b: eerste en laatste aya (index), d: dagen, s: begindag (dagnummer),
          g: gelezen bladzijden (604 tekens), i0: dag van de laatste verdeling, m0: wat toen al klaar was, h: wat er op vorige dagen is gedaan} */
{
const dagNr=(d=new Date())=>Math.round(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/864e5);
/* stukken: hele bladzijden; bij memoriseren met meer dagen dan bladzijden losse aya's */
function stukken(p,AY,PG){const u=[],p0=AY[p.a][2],p1=AY[p.b][2];
  if(p.k==='h'&&p1-p0+1<p.d){for(let i=p.a;i<=p.b;i++)u.push({a:i,b:i,p:AY[i][2],w:AY[i][6].length});u.aya=true}
  else for(let q=p0;q<=p1;q++)u.push({a:Math.max(p.a,PG[q][0]),b:Math.min(p.b,PG[q][1]),p:q,w:1});
  return u}
const meest=(p,AY)=>p.k==='h'?p.b-p.a+1:AY[p.b][2]-AY[p.a][2]+1;
/* grenzen van L porties over de gewichten w; is er minder dan één stuk per dag, dan uitgesmeerd */
function verdeel(w,L){const n=w.length,g=[0];
  if(n<=L){for(let j=1;j<=L;j++)g.push(Math.ceil(j*n/L-1e-9));return g}
  const tot=w.reduce((a,b)=>a+b,0);let i=0,s=0;
  for(let j=1;j<=L;j++){const doel=tot*j/L;while(i<n&&(i<=g[j-1]||s+w[i]/2<=doel+1e-9)&&n-i>L-j){s+=w[i++]}if(j===L)i=n;g.push(i)}
  return g}
/* stand van vandaag. klaar(stuk) zegt of een stuk af is. Bij een nieuwe dag wordt wat over is opnieuw verdeeld over de dagen die er nog zijn;
   binnen één dag blijft de portie gelijk. Geeft {U,K,n,dag,porties,vandaag,af,nieuw} */
function stand(p,vandaag,U,klaar){const K=U.map(klaar),i=vandaag-p.s,dag=Math.min(p.d-1,Math.max(0,i));let nieuw=false;p.h=p.h||[];
  const snij=()=>{const rest=[];for(let k=0;k<U.length;k++)if(p.m0[k]!=='1')rest.push(k);const L=p.d-p.i0,g=verdeel(rest.map(k=>U[k].w),L);return Array.from({length:L},(_,j)=>rest.slice(g[j],g[j+1]))};
  const vers=()=>{p.i0=dag;p.m0=K.map(x=>x?'1':'0').join('');nieuw=true};
  if(p.i0==null||p.m0?.length!==U.length||p.i0>=p.d)vers();
  else if(dag>p.i0){const d=snij();for(let j=p.i0;j<dag;j++){const r=d[j-p.i0],f=j===p.i0?r.filter(k=>K[k]).length:0;p.h[j]=r.length?[U[r[0]].a,U[r[r.length-1]].b,f,r.length]:0}vers()}
  const porties=snij(),van=porties[dag-p.i0]||[],n=K.filter(Boolean).length;
  return{U,K,n,dag,porties,vandaag:van,over:van.filter(k=>!K[k]),begonnen:i>=0,om:i>=p.d,af:n===U.length,nieuw}}
globalThis.Planner={dagNr,stukken,meest,verdeel,stand};
}
