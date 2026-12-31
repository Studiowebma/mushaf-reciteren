/* Worker: laadt het spraakmodel (HisnLabs/tajweed-v2, Apache-2.0) en zet geluid om in Arabische klanken. Alles blijft op dit apparaat. */
importScripts('ort/ort.wasm.min.js');
const SR=16000,N=400,HOP=160,MEL=80,VENSTER=600,GEWOON=230,RAND=10,VERSIE='1';   // in stukjes van 10 ms: bewaard, per keer beluisterd, stilte eromheen
const KLANK='ءبتثجحخدذرزسشصضطظعغفقكلمنهوياۦۥَُِ۪ـٲڇں۾ؙۜ';
/* log-mel zoals Whisper */
const BINS=N/2+1,cos=new Float32Array(N),sin=new Float32Array(N),win=new Float32Array(N);
for(let i=0;i<N;i++){cos[i]=Math.cos(2*Math.PI*i/N);sin[i]=Math.sin(2*Math.PI*i/N);win[i]=.5-.5*cos[i]}
const FILT=(()=>{const L=Math.log(6.4)/27,hz=m=>m>=15?1000*Math.exp(L*(m-15)):200/3*m,top=15+Math.log(8)/L,f=Array.from({length:MEL+2},(_,i)=>hz(top*i/(MEL+1)));
  return Array.from({length:MEL},(_,m)=>{const w=[];for(let b=0;b<BINS;b++){const h=b*SR/N,x=Math.max(0,Math.min((h-f[m])/(f[m+1]-f[m]),(f[m+2]-h)/(f[m+2]-f[m+1])))*2/(f[m+2]-f[m]);if(x>0)w.push([b,x])}return w})})();
const buf=new Float32Array(N),pow=new Float32Array(BINS);
function frame(a,o){for(let i=0;i<N;i++)buf[i]=(a[o+i]||0)*win[i];
  for(let k=0;k<BINS;k++){let r=0,q=0;for(let i=0,j=0;i<N;i++){r+=buf[i]*cos[j];q+=buf[i]*sin[j];j+=k;if(j>=N)j-=N}pow[k]=r*r+q*q}
  const uit=new Float32Array(MEL);for(let m=0;m<MEL;m++){let s=0;for(const[b,x]of FILT[m])s+=pow[b]*x;uit[m]=Math.log10(Math.max(s,1e-10))}return uit}

let sess=null,rest=new Float32Array(N/2),frames=[],tel=0,nieuw=0,bezig=false,beurt=0,lijst=[],kost=0;
function wis(){rest=new Float32Array(N/2);frames=[];tel=0;nieuw=0;lijst=[];beurt++}
function geluid(x){const a=new Float32Array(rest.length+x.length);a.set(rest);a.set(x,rest.length);let o=0;
  for(;o+N<=a.length;o+=HOP){frames.push(frame(a,o));nieuw++;tel++}rest=a.slice(o);
  if(frames.length>VENSTER)frames.splice(0,frames.length-VENSTER)}
/* Altijd ruim 2 s tegelijk beluisteren: kortere stukjes zijn sneller klaar, maar dan worden veel meer woorden verkeerd verstaan. */
async function hoor(){const wens=Math.max(GEWOON,nieuw+80);nieuw=0;
  const F=Math.min(frames.length,VENSTER,Math.round(wens))&~1,T=F+2*RAND,van=tel-F,b=beurt,mel=new Float32Array(MEL*T).fill(-10);let max=-10;
  const fr=frames.slice(-F);for(let t=0;t<F;t++)for(let m=0;m<MEL;m++){const v=fr[t][m];mel[m*T+RAND+t]=v;if(v>max)max=v}
  for(let i=0;i<mel.length;i++)mel[i]=(Math.max(mel[i],max-8)+4)/4;
  const t0=performance.now(),r=await sess.run({mel:new ort.Tensor('float32',mel,[1,MEL,T]),riwaya:new ort.Tensor('int64',BigInt64Array.from([0n]),[1])}),ms=performance.now()-t0;
  kost=kost?kost*.6+ms/T*.4:ms/T;if(b!==beurt)return;
  const o=r[sess.outputNames[0]],[,n,c]=o.dims,d=o.data,stap=T/n,grens=van>0?van+30:-1e9;let vorig=0;
  lijst=lijst.filter(k=>k[0]<=grens&&k[0]>tel-700);
  for(let t=0;t<n;t++){let b=0;for(let k=1;k<c;k++)if(d[t*c+k]>d[t*c+b])b=k;const w=van+(t+.5)*stap-RAND;if(b&&b!==vorig&&w>grens)lijst.push([w,KLANK[b-1]]);vorig=b}
  postMessage({soort:'klanken',g:lijst.map(k=>k[1]),t:lijst.map(k=>k[0]),n:tel,ms})}
/* Eerst al het wachtende geluid binnenhalen, dan pas rekenen: anders loopt een traag apparaat steeds verder achter. */
let straks=0;
function pomp(){if(straks||bezig||!sess||nieuw<12||frames.length<80)return;straks=setTimeout(async()=>{straks=0;bezig=true;
  try{await hoor()}catch(e){postMessage({soort:'fout',e:String(e&&e.message||e)})}bezig=false;pomp()},8)}

/* model en rekenmodule: één keer ophalen, daarna uit de opslag van dit apparaat */
const opslag=()=>new Promise(ok=>{try{const r=indexedDB.open('mushaf-oor',1);r.onupgradeneeded=()=>r.result.createObjectStore('f');r.onsuccess=()=>ok(r.result);r.onerror=()=>ok(null)}catch{ok(null)}});
async function haal(url,meld){const db=await opslag(),sleutel=VERSIE+':'+url;
  if(db){const v=await new Promise(ok=>{const q=db.transaction('f').objectStore('f').get(sleutel);q.onsuccess=()=>ok(q.result);q.onerror=()=>ok(null)});if(v){meld(v.byteLength);return v}}
  const r=await fetch(url);if(!r.ok)throw Error(url+' '+r.status);const rd=r.body.getReader(),st=[];let n=0;
  for(;;){const{done,value}=await rd.read();if(done)break;st.push(value);n+=value.length;meld(n)}
  const b=await new Blob(st).arrayBuffer();if(db)try{db.transaction('f','readwrite').objectStore('f').put(b,sleutel)}catch{}
  return b}
const inOpslag=async()=>{const db=await opslag();if(!db)return false;for(const u of['ort/model.onnx','ort/ort-wasm-simd-threaded.wasm'])if(!await new Promise(ok=>{const q=db.transaction('f').objectStore('f').count(VERSIE+':'+u);q.onsuccess=()=>ok(q.result);q.onerror=()=>ok(0)}))return false;return true};
/* vast: alvast klaarzetten, maar alleen als het model al op dit apparaat staat (niet ongevraagd downloaden) */
async function laad(vast){if(vast&&!await inOpslag()){postMessage({soort:'leeg'});return}
  const stand=[0,0],TOT=23173931+14848852,meld=i=>n=>{stand[i]=n;postMessage({soort:'laden',deel:Math.min(1,(stand[0]+stand[1])/TOT)})};
  const[model,wasm]=await Promise.all([haal('ort/model.onnx',meld(0)),haal('ort/ort-wasm-simd-threaded.wasm',meld(1))]);
  ort.env.wasm.numThreads=1;ort.env.wasm.wasmBinary=wasm;ort.env.wasm.wasmPaths={mjs:new URL('ort/ort-wasm.js',self.location.href).href};
  sess=await ort.InferenceSession.create(new Uint8Array(model),{executionProviders:['wasm']});
  /* één keer proefdraaien: zo is de snelheid van dit apparaat bekend voordat het reciteren begint */
  const T=170,v=()=>sess.run({mel:new ort.Tensor('float32',new Float32Array(MEL*T),[1,MEL,T]),riwaya:new ort.Tensor('int64',BigInt64Array.from([0n]),[1])});
  await v();const t0=performance.now();await v();kost=(performance.now()-t0)/T;postMessage({soort:'klaar'})}
onmessage=e=>{const d=e.data;if(d.soort==='geluid'){geluid(d.x);pomp()}else if(d.soort==='wis')wis();else if(d.soort==='laad')laad(d.vast).catch(e=>postMessage({soort:'fout',e:String(e&&e.message||e)}))};
