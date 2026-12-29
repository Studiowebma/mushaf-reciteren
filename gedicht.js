/* Gedichten volgen: gewoon geschreven Arabisch (met klinkertekens) -> klanken, voor dezelfde volger als bij de Koran.
   Zet Reciteer.gedicht op globalThis; werkt in de browser en in Node, na reciteer.js. */
{
const KORT={'\u064e':'َ','\u064f':'ُ','\u0650':'ِ'},TANWIN={'\u064b':'َ','\u064c':'ُ','\u064d':'ِ','\u08f0':'َ','\u08f1':'ُ','\u08f2':'ِ'};
const LANG={'َ':'ا','ُ':'ۥ','ِ':'ۦ'},KORTVAN={'ا':'َ','ۥ':'ُ','ۦ':'ِ'},SHADDA='\u0651',SUKUN=['\u0652','\u06e1'],STIL='\u06df',DOLK='\u0670';
const LETTER=/[\u0621-\u063a\u0641-\u064a\u0671]/,TEKEN=/[\u064b-\u065f\u0670\u06d6-\u06ed\u08f0-\u08f2]/;
const een=(m,t)=>{for(const x of m)if(x in t)return t[x]};
/* woorden zoals ze op het scherm staan; losse leestekens zitten al aan een woord vast */
const woorden=t=>t.split(/\s+/).filter(Boolean);
function letters(w){const uit=[];
  for(const c of w.normalize('NFC')){
    if(LETTER.test(c)||c==='\u06e5'||c==='\u06e6'||c==='\u06e8')uit.push({c,m:new Set()});
    else if(TEKEN.test(c)&&uit.length)uit[uit.length-1].m.add(c)}
  /* لاَ en لىَ: de klinker staat op de alif maar hoort bij de letter ervoor */
  for(let i=1;i<uit.length;i++){const x=uit[i],y=uit[i-1];if((x.c==='ا'||x.c==='ى')&&x.m.has('\u064e')&&!een(y.m,KORT)&&!een(y.m,TANWIN)&&!SUKUN.some(q=>y.m.has(q))&&y.c!=='ا'){x.m.delete('\u064e');y.m.add('\u064e')}}
  return uit}
/* klanken van één vers (twee helften): [[klank,woord],...] */
function versKlanken(a,b){
  const ws=[...woorden(a),...woorden(b)].map(letters),uit=[],v=()=>uit.length?uit[uit.length-1][0]:'';
  ws.forEach((ls,w)=>{const zet=(...k)=>k.forEach(x=>uit.push([x,w])),lang=x=>{if(v()===x)return;if(LANG[v()]===x)uit[uit.length-1]=[x,w];else zet(x)};
    const ske=ls.map(l=>l.c).join(''),n=ls.length;if(!n)return;
    const god=/^[أوفبتك]*[اٱ]?لله(م)?$/.test(ske)?ske.indexOf('لله'):-1;
    let begin=true;
    for(let i=0;i<n;i++){const{c,m}=ls[i],vg=ls[i+1],kl=een(m,KORT),tan=een(m,TANWIN),suk=SUKUN.some(s=>m.has(s)),sh=m.has(SHADDA),kaal=!kl&&!tan&&!suk&&!sh;
      const eerst=begin;begin=false;
      if(m.has(STIL))continue;
      if(c==='\u06e5'){lang('ۥ');continue}if(c==='\u06e6'){lang('ۦ');continue}if(c==='\u06e8'){zet('ن');if(kl)zet(kl);continue}
      if(i===god){                                                       // Allah, lillah: de lange aa staat niet in het schrift
        if(i===0){zet('ل','ِ')}zet('ل','َ','ا');i++;continue}
      if((c==='ا'||c==='ٱ')&&!kl&&!tan){
        if(eerst){                                                       // verbindingshamza aan het begin van een woord
          if(!uit.length)zet('ء',vg&&vg.c==='ل'?'َ':'ِ');
          else if(KORTVAN[v()])uit[uit.length-1]=[KORTVAN[v()],uit[uit.length-1][1]];
          continue}
        if(c==='ٱ')continue;
        /* wa-/fa-/bi-/ka- voor een verbindingshamza (وَالْ, فَاعْلَمْ): alif stil */
        if(i===1&&'وفبكأ'.includes(ls[0].c)&&vg&&n>3){const x=vg.m,z=een(x,KORT);if(SUKUN.some(s=>x.has(s))||x.has(SHADDA)||(!z&&!een(x,TANWIN)&&!(vg.c==='و'||vg.c==='ي')))continue}
        if(v()==='َ')lang('ا');else if(i&&!een(ls[i-1].m,KORT)&&!een(ls[i-1].m,TANWIN)&&!'اوى'.includes(ls[i-1].c))zet('َ','ا');
        continue}
      if(c==='ا'&&tan){if(v()!=='َ')zet('َ');zet('ن');continue}
      if(c==='آ'){if(v()==='َ'&&!eerst&&vg&&(vg.c==='ء'||vg.m.has(SHADDA))&&i>1)lang('ا');else zet('ء','َ','ا');continue}
      if(c==='ل'&&kaal&&vg&&vg.m.has(SHADDA)&&i<=3)continue;               // zonneletter
      if((c==='ي'||c==='ى')&&!kl&&!tan&&!sh){if(v()==='ِ'||v()==='ۦ'){lang('ۦ');continue}if(c==='ى'){if(v()==='َ'||m.has(DOLK))lang('ا');continue}}
      if(c==='و'&&!kl&&!tan&&!sh&&(v()==='ُ'||v()==='ۥ')){lang('ۥ');continue}
      zet('أإؤئء'.includes(c)?'ء':c==='ة'?(kl||tan?'ت':'ه'):c==='ى'?'ي':c);
      if(kl)zet(kl);else if(c==='إ'&&!suk)zet('ِ');else if(c==='أ'&&kaal&&eerst)zet('َ');
      if(m.has(DOLK))lang('ا');
      else if(kl==='َ'&&vg&&(c==='ه'&&vg.c==='ذ'||c==='ذ'&&ls[i+2]?.c==='ك'&&vg.c==='ل'||c==='ل'&&vg.c==='ك'&&/^[وف]?لكن/.test(ske)||c==='م'&&ske.endsWith('رحمن')||c==='ل'&&/^[وفبك]*إله/.test(ske)))lang('ا');
      if(tan)zet(tan,'ن')}
  });
  /* nun en tanwin die samensmelten met het volgende woord */
  return uit.filter((x,i)=>{const y=uit[i+1];if(x[0]!=='ن'||!y||y[1]===x[1])return true;if('رلمن'.includes(y[0]))return false;if(y[0]==='ب')x[0]='م';return true})}
/* v: [[kop,helft,helft],...] -> tekst voor de Volger; W telt de woorden over beide helften door */
function gedicht(v){const E=[],A=[],W=[],S=[];
  v.forEach((r,a)=>{S.push(E.length);for(const[k,w]of Reciteer.kort(versKlanken(r[1],r[2]))){E.push(k);A.push(a);W.push(w)}});
  S.push(E.length);return{E,A,W,S,soera:[]}}
Object.assign(Reciteer,{gedicht,versKlanken,versWoorden:woorden});
}
