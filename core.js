'use strict';
/* Moteur de Mon Budget : catégories, lecture des relevés, calculs.
   Partagé entre la page (index.html) et le service worker (notification du soir). Aucun accès au DOM ici. */
/* ---------- Catégories ---------- */
const CATS=[
 {id:'revenus',n:'Revenus',e:'💰'},{id:'courses',n:'Courses',e:'🛒'},{id:'logement',n:'Logement',e:'🏠'},
 {id:'factures',n:'Factures & assurances',e:'⚡'},{id:'telecom',n:'Téléphone & internet',e:'📱'},
 {id:'transport',n:'Transport',e:'🚗'},{id:'restos',n:'Restos & livraisons',e:'🍔'},
 {id:'abonnements',n:'Abonnements',e:'🔁'},{id:'shopping',n:'Shopping',e:'🛍️'},{id:'sante',n:'Santé',e:'💊'},
 {id:'loisirs',n:'Loisirs & sorties',e:'🎉'},{id:'credits',n:'Crédits & paiements en plusieurs fois',e:'💳'},
 {id:'epargne',n:'Épargne',e:'🐷'},{id:'banque',n:'Frais bancaires',e:'🏦'},
 {id:'retraits',n:'Retraits espèces',e:'💶'},{id:'carte',n:'Débit carte (total du mois)',e:'🧾'},{id:'autres',n:'Autres',e:'❓'}];
const CAT_COLORS={revenus:'#34d399',courses:'#f59e0b',logement:'#60a5fa',factures:'#facc15',telecom:'#a78bfa',transport:'#38bdf8',restos:'#fb923c',
 abonnements:'#f472b6',shopping:'#e879f9',sante:'#2dd4bf',loisirs:'#c084fc',credits:'#f87171',epargne:'#4ade80',banque:'#94a3b8',retraits:'#a3e635',carte:'#64748b',autres:'#9ca3af'};
CATS.forEach(c=>c.c=CAT_COLORS[c.id]);
const CAT=Object.fromEntries(CATS.map(c=>[c.id,c]));
// « carte » = la ligne de total du débit différé : les achats sont déjà comptés un par un, on ne la compte pas une 2e fois.
const SPEND_CATS=CATS.filter(c=>!['revenus','epargne','carte'].includes(c.id));
const KW={
 carte:['DEBIT MENSUEL CARTE','RELEVE CARTE','RELEVE CB','TOTAL CARTE','TOTAL FACTURES CARTE','DEBIT DIFFERE','ARRETE CARTE'],
 credits:['COFIDIS','CETELEM','SOFINCO','FLOA','ONEY','ALMA','KLARNA','SCALAPAY','YOUNITED','FRANFINANCE','CA CONSUMER','CARREFOUR BANQUE','BNP PERSONAL FINANCE','BNP PARIBAS PERSONAL','PERSONAL FINANCE','FINANCO','CREATIS','CREDIT RENOUVELABLE','ECHEANCE PRET','ECH PRET','PRET PERSO','REMBOURSEMENT PRET','4X','3X','PAYPAL PAY IN','PAY IN 4'],
 retraits:['RETRAIT DAB','RETRAIT','DAB'],
 banque:['FRAIS','COMMISSION','COMMISSIONS','COTISATION','AGIOS','ESPRIT LIBRE','INTERETS DEBITEURS'],
 epargne:['LIVRET A','LIVRET','LDDS','LEP','PEL','EPARGNE','ASSURANCE VIE'],
 restos:['UBER EATS','UBEREATS','DELIVEROO','JUST EAT','MCDONALD','MCDONALDS','MC DO','BURGER KING','KFC','STARBUCKS','RESTAURANT','RESTO','BRASSERIE','BOULANGERIE','SUSHI','PIZZA','TACOS','O TACOS','FIVE GUYS','DOMINOS','QUICK','SUBWAY','CAFE'],
 abonnements:['NETFLIX','SPOTIFY','DEEZER','DISNEY','PRIME VIDEO','AMAZON PRIME','CANAL','APPLE COM BILL','APPLE.COM','ICLOUD','GOOGLE','YOUTUBE','PLAYSTATION','XBOX','NINTENDO','BASIC FIT','BASIC-FIT','FITNESS PARK','KEEP COOL','ON AIR','CHATGPT','OPENAI','ANTHROPIC','CLAUDE','AUDIBLE','CRUNCHYROLL','MOLOTOV','DAZN','BEIN'],
 telecom:['FREE MOBILE','FREE TELECOM','FREE HAUT DEBIT','ORANGE','SFR','BOUYGUES','SOSH','RED BY SFR','B&YOU','LA POSTE MOBILE','PRIXTEL','YOUPRICE'],
 factures:['EDF','ENGIE','TOTALENERGIES','TOTAL ENERGIES','VEOLIA','SUEZ','EAU DE','ASSURANCE','MAIF','MACIF','MATMUT','AXA','ALLIANZ','GMF','MMA','GROUPAMA','DIRECT ASSURANCE','LUKO','IMPOTS','DGFIP','TRESOR PUBLIC','AMENDE','ANTAI'],
 logement:['LOYER','FONCIA','NEXITY','CITYA','SYNDIC','CROUS','OPH','HLM'],
 sante:['PHARMACIE','PHARMA','DOCTOLIB','MEDECIN','DOCTEUR','DR ','DENTISTE','MUTUELLE','AMELI','CPAM','LABO','LABORATOIRE','OPTIC','OPTICIEN','KINE','HOPITAL','CLINIQUE'],
 courses:['CARREFOUR','LECLERC','E.LECLERC','LIDL','ALDI','AUCHAN','INTERMARCHE','MONOPRIX','FRANPRIX','CASINO','SUPER U','HYPER U','U EXPRESS','SYSTEME U','PICARD','NETTO','GRAND FRAIS','BIOCOOP','NATURALIA','LEADER PRICE','CORA','SPAR','PROXI','G20','DIA','LA VIE CLAIRE','MARCHE'],
 transport:['SNCF','OUIGO','TRAINLINE','RATP','NAVIGO','TCL','TISSEO','ESSO','SHELL','AVIA','STATION','TOTAL ','UBER','BOLT','HEETCH','BLABLACAR','PEAGE','VINCI','SANEF','APRR','PARKING','INDIGO','LIME','DOTT','AIR FRANCE','EASYJET','RYANAIR','TRANSAVIA','CARBURANT'],
 shopping:['AMAZON','AMZN','FNAC','DARTY','BOULANGER','ZARA','H&M','H & M','DECATHLON','IKEA','ACTION','PRIMARK','SHEIN','VINTED','LEROY MERLIN','CASTORAMA','CDISCOUNT','ALIEXPRESS','TEMU','SEPHORA','NOCIBE','KIABI','JULES','CELIO','UNIQLO','NIKE','ADIDAS','APPLE STORE','LEBONCOIN','ZALANDO'],
 loisirs:['CINEMA','UGC','PATHE','GAUMONT','MK2','STEAM','EPIC GAMES','TICKETMASTER','FNAC SPECTACLES','CONCERT','BOWLING','MUSEE','AIRBNB','BOOKING','HOTEL']
};
const KW_ORDER=['carte','retraits','credits','banque','epargne','restos','abonnements','telecom','factures','logement','sante','courses','transport','shopping','loisirs'];
const KW_REV=['SALAIRE','PAIE','REMUNERATION','CAF','POLE EMPLOI','FRANCE TRAVAIL','BOURSE','PRIME ACTIVITE','RETRAITE'];
const reCache={};
const esc=s=>String(s).replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const hasKw=(U,k)=>(reCache[k]||(reCache[k]=new RegExp('(^|[^A-Z0-9])'+esc(k.trim())+'($|[^A-Z0-9])'))).test(U);
const up=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toUpperCase();

const NOISE=new Set(['FACTURE','CARTE','CB','PRLV','SEPA','VIR','VIREMENT','RECU','EMIS','DE','DU','DES','LE','LA','LES','PAIEMENT','PAR','ACHAT','ECH','ID','EMETTEUR','MDT','REF','LIB','MOTIF','POUR','A','AU','INST','INSTANTANE','PRELEVEMENT','WEB','SC','X','XX','XXX','EUR','PERMANENT','INTERNET','MOBILE PAYMENT']);
function tokens(label){return up(label).replace(/[^A-Z0-9& ]/g,' ').split(/\s+/).filter(t=>t&&!/\d/.test(t)&&!NOISE.has(t)&&!/^X+$/.test(t))}
function cleaned(label){return tokens(label).join(' ')}
function keyOf(label){const t=tokens(label);return t.slice(0,3).join(' ')||up(label).trim().slice(0,24)||'OPERATION'}
const pretty=k=>k.toLowerCase().replace(/(^|[\s&-])([a-zà-ÿ])/g,(m,a,b)=>a+b.toUpperCase());

function categorize(label,amount){
  const C=cleaned(label),U=up(label);
  for(const r of S.rules) if(C.includes(r.kw)) return r.cat;
  if(amount>0){
    if(KW_REV.some(k=>hasKw(U,k))) return 'revenus';
    if(KW.epargne.some(k=>hasKw(U,k))) return 'epargne';
    return 'revenus';
  }
  for(const id of KW_ORDER) if(KW[id].some(k=>hasKw(U,k))) return id;
  return 'autres';
}

/* ---------- Dates & montants ---------- */
const pad=n=>String(n).padStart(2,'0');
function iso(y,m,d){if(!(m>=1&&m<=12&&d>=1&&d<=31&&y>1990&&y<2100))return null;const dt=new Date(Date.UTC(y,m-1,d));if(dt.getUTCMonth()!==m-1)return null;return `${y}-${pad(m)}-${pad(d)}`}
function todayISO(){const n=new Date();return iso(n.getFullYear(),n.getMonth()+1,n.getDate())}
const toUTC=s=>Date.UTC(+s.slice(0,4),+s.slice(5,7)-1,+s.slice(8,10));
const daysBetween=(a,b)=>Math.round((toUTC(b)-toUTC(a))/864e5);
function addDays(s,k){const d=new Date(toUTC(s)+k*864e5);return iso(d.getUTCFullYear(),d.getUTCMonth()+1,d.getUTCDate())}
const dim=(y,m)=>new Date(Date.UTC(y,m,0)).getUTCDate();
function clampDate(y,m,d){while(m>12){m-=12;y++}while(m<1){m+=12;y--}return iso(y,m,Math.min(d,dim(y,m)))}
function addMonths(s,k){return clampDate(+s.slice(0,4),+s.slice(5,7)+k,+s.slice(8,10))}
function parseDate(s){s=String(s||'').trim();let m;
  if((m=s.match(/^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2,4})/))){let y=+m[3];if(y<100)y+=2000;return iso(y,+m[2],+m[1])}
  if((m=s.match(/^(\d{4})-(\d{2})-(\d{2})/)))return iso(+m[1],+m[2],+m[3]);
  if((m=s.match(/^(\d{4})(\d{2})(\d{2})$/)))return iso(+m[1],+m[2],+m[3]);
  return null}
function parseAmount(s){if(s==null)return NaN;s=String(s).trim().replace(/[\s  €]|EUR/g,'').replace(/[−–]/g,'-');if(!s)return NaN;
  let neg=false;if(/^\(.*\)$/.test(s)){neg=true;s=s.slice(1,-1)}if(s.endsWith('-')){neg=true;s=s.slice(0,-1)}if(s.startsWith('+'))s=s.slice(1);
  const lc=s.lastIndexOf(','),ld=s.lastIndexOf('.');
  if(lc>-1&&ld>-1){s=lc>ld?s.replace(/\./g,'').replace(',','.'):s.replace(/,/g,'')}else if(lc>-1)s=s.replace(',','.');
  if(!/^-?\d+(\.\d+)?$/.test(s))return NaN;const n=parseFloat(s);return neg?-n:n}
const EUR=new Intl.NumberFormat('fr-FR',{style:'currency',currency:'EUR'});
const EUR0=new Intl.NumberFormat('fr-FR',{style:'currency',currency:'EUR',maximumFractionDigits:0});
const money=(n,round)=>(round?EUR0:EUR).format(n);
const fmtDay=s=>new Date(toUTC(s)).toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long',timeZone:'UTC'});
const fmtShort=s=>new Date(toUTC(s)).toLocaleDateString('fr-FR',{day:'numeric',month:'short',timeZone:'UTC'});
const fmtMonth=ym=>new Date(Date.UTC(+ym.slice(0,4),+ym.slice(5,7)-1,1)).toLocaleDateString('fr-FR',{month:'long',year:'numeric',timeZone:'UTC'});
const h=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

/* ---------- Données ---------- */
function blank(){return{tx:[],rules:[],budgets:{},ignored:[],incomes:[],credits:[],oneoffs:[],savings:[],subs:[],
  settings:{balance:null,balanceDate:null,savingsGoal:0,cardDeferred:true,cardCutoff:28,cardPending:0}}}
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
var S=blank();

/* ---------- Lecture des fichiers bancaires ---------- */
function decode(buf){try{return new TextDecoder('utf-8',{fatal:true}).decode(buf)}catch(e){return new TextDecoder('windows-1252').decode(buf)}}
function splitCSV(line,d){const out=[];let cur='',q=false;for(let i=0;i<line.length;i++){const c=line[i];
  if(q){if(c==='"'){if(line[i+1]==='"'){cur+='"';i++}else q=false}else cur+=c}
  else if(c==='"')q=true;else if(c===d){out.push(cur);cur=''}else cur+=c}
  out.push(cur);return out.map(x=>x.trim())}
function parseCSV(text){
  const lines=text.replace(/^﻿/,'').split(/\r?\n/).filter(l=>l.trim());
  const sample=lines.slice(0,40);const cnt=ch=>sample.reduce((a,l)=>a+l.split(ch).length-1,0);
  const d=[';','\t',','].sort((a,b)=>cnt(b)-cnt(a))[0];
  const rows=lines.map(l=>splitCSV(l,d));
  let map=null,start=0,balance=null;
  for(let i=0;i<Math.min(rows.length,20);i++){
    const H=rows[i].map(up);
    const dateCols=H.map((c,j)=>/DATE/.test(c)?j:-1).filter(j=>j>=0);
    if(!dateCols.length)continue;
    const di=dateCols.find(j=>!/VALEUR/.test(H[j]))??dateCols[0];
    const labs=H.map((c,j)=>/LIBELLE|DESCRIPTION|INTITULE|DETAIL|NATURE|MOTIF|BENEFICIAIRE|OPERATION/.test(c)&&j!==di&&!/DATE|MONTANT/.test(c)?j:-1).filter(j=>j>=0);
    const ai=H.findIndex(c=>/MONTANT|AMOUNT|SOMME/.test(c));
    const deb=H.findIndex(c=>/DEBIT/.test(c)),cre=H.findIndex(c=>/CREDIT/.test(c));
    if(ai>=0||(deb>=0&&cre>=0)){map={di,labs,ai,deb,cre};start=i+1;break}
  }
  const tx=[];
  for(let i=0;i<start;i++)balance=balance??balFrom(rows[i]);
  for(let i=start;i<rows.length;i++){const r=rows[i];
    if(/SOLDE/.test(up(r.join(' ')))){balance=balance??balFrom(r);continue}
    if(map){
      const date=parseDate(r[map.di]);if(!date){balance=balance??balFrom(r);continue}
      let amount;if(map.ai>=0)amount=parseAmount(r[map.ai]);
      else{const db=parseAmount(r[map.deb]),cr=parseAmount(r[map.cre]);amount=(isNaN(cr)?0:Math.abs(cr))-(isNaN(db)?0:Math.abs(db));if(isNaN(db)&&isNaN(cr))amount=NaN}
      const label=(map.labs.length?map.labs.map(j=>r[j]||'').sort((a,b)=>b.length-a.length)[0]:r.filter((c,j)=>j!==map.di&&isNaN(parseAmount(c))).sort((a,b)=>b.length-a.length)[0])||'Opération';
      if(!isNaN(amount)&&amount!==0)tx.push({date,amount,label});
    }else{
      const di=r.findIndex(c=>parseDate(c));if(di<0){balance=balance??balFrom(r);continue}
      const nums=r.map((c,j)=>j!==di&&/\d/.test(c)&&!parseDate(c)&&!isNaN(parseAmount(c))?j:-1).filter(j=>j>=0);
      if(!nums.length)continue;
      const aj=nums.find(j=>/[.,]\d{1,2}\s*$/.test(r[j].replace(/[€\s]/g,'')))??nums[nums.length-1];
      const label=r.filter((c,j)=>j!==di&&!nums.includes(j)&&!parseDate(c)).sort((a,b)=>b.length-a.length)[0]||'Opération';
      const amount=parseAmount(r[aj]);if(amount)tx.push({date:parseDate(r[di]),amount,label});
    }
  }
  return{tx,balance};
}
function balFrom(r){if(!/SOLDE/.test(up(r.join(' '))))return null;for(let j=r.length-1;j>=0;j--){const n=parseAmount(r[j]);if(!isNaN(n)&&/[.,]/.test(r[j]))return n}return null}
function parseOFX(t){const tx=[];
  for(const b of t.split(/<STMTTRN>/i).slice(1)){const blk=b.split(/<\/STMTTRN>/i)[0];
    const g=tag=>{const m=blk.match(new RegExp('<'+tag+'>([^<\\r\\n]*)','i'));return m?m[1].trim():''};
    const dt=g('DTPOSTED');const date=dt.length>=8?iso(+dt.slice(0,4),+dt.slice(4,6),+dt.slice(6,8)):null;
    const amount=parseAmount(g('TRNAMT'));const n=g('NAME'),m=g('MEMO');
    const label=(m&&!up(m).includes(up(n))?[n,m]:[n||m]).filter(Boolean).join(' ')||'Opération';
    if(date&&!isNaN(amount)&&amount!==0)tx.push({date,amount,label})}
  const lb=t.match(/<LEDGERBAL>[\s\S]*?<BALAMT>([^<\r\n]*)/i);
  return{tx,balance:lb?parseAmount(lb[1]):null}}
function parseQIF(t){const tx=[];let c={};
  for(const raw of t.split(/\r?\n/)){const l=raw.trim();if(!l)continue;const k=l[0],v=l.slice(1).trim();
    if(k==='^'){if(c.date&&!isNaN(c.amount)&&c.amount)tx.push({date:c.date,amount:c.amount,label:[c.p,c.m].filter(Boolean).join(' ')||'Opération'});c={}}
    else if(k==='D')c.date=parseDate(v.replace(/'/g,'/'));else if(k==='T'||k==='U')c.amount=parseAmount(v);else if(k==='P')c.p=v;else if(k==='M')c.m=v}
  return{tx,balance:null}}
function hash(s){let x=2166136261;for(let i=0;i<s.length;i++){x^=s.charCodeAt(i);x=Math.imul(x,16777619)}return(x>>>0).toString(36)}

// Carte à débit différé : la banque date l'opération au jour du débit, mais le libellé garde la vraie date d'achat (« CARTE DU 120324 »).
function purchaseDate(label,d){const m=up(label).match(/CARTE\s+DU\s+(\d{2})(\d{2})(\d{2})(?!\d)/);if(!m)return d;
  const p=iso(2000+ +m[3],+m[2],+m[1]);return p&&p<=d&&daysBetween(p,d)<=70?p:d}
// src : undefined = fichier importé, 's' = synchro bancaire. Les libellés diffèrent entre les deux sources :
// une opération déjà connue par l'autre source (même montant, à 3 jours près) n'est pas ajoutée une 2e fois.
function addTransactions(list,src){
  const have=new Set(S.tx.map(t=>t.id)),occ={};let added=0;
  for(const r of list){const label=String(r.label).replace(/\s+/g,' ').trim();
    const base=r.date+'|'+r.amount.toFixed(2)+'|'+up(label);occ[base]=(occ[base]||0)+1;
    const id=r.id?'s'+hash(String(r.id)):hash(base+'|'+occ[base]);if(have.has(id))continue;have.add(id);
    const amount=Math.round(r.amount*100)/100,date=purchaseDate(label,r.date);
    const twin=S.tx.find(t=>!t.twin&&(t.src||'')!==(src||'')&&Math.abs(t.amount-amount)<0.005&&Math.abs(daysBetween(t.date,date))<=3);
    if(twin){twin.twin=id;continue}
    const t={id,date,amount,label,cat:categorize(label,amount)};if(src)t.src=src;
    S.tx.push(t);added++}
  S.tx.sort((a,b)=>b.date.localeCompare(a.date));return added}

/* ---------- Synchro bancaire ----------
   Chaque soir, le dépôt privé « mon-budget-sync » lit le compte via Enable Banking et envoie une notification chiffrée :
   {v:1, d:'AAAA-MM-JJ', b:[[type,solde]], t:[nb paiements du jour, total], x:[[date,montant,libellé,id]], w:'avertissement'}
   Le service worker l'ajoute aux données puis affiche le résumé calculé avec la prévision de fin de mois. */
const BAL_ORDER=['ITBD','CLBD','XPCD','ITAV','CLAV','OPBD','PRCD'];
function pickBalance(b){if(!b||!b.length)return null;for(const t of BAL_ORDER){const f=b.find(x=>x[0]===t);if(f)return +f[1]}return +b[0][1]}
/* Reclasse les opérations restées en « Autres » quand les mots-clés s'améliorent. */
function recat(){for(const t of S.tx)if(t.cat==='autres'){const c=categorize(t.label,t.amount);if(c!=='autres')t.cat=c}}
function applySync(p){
  recat();
  const added=addTransactions((p.x||[]).map(r=>({date:r[0],amount:+r[1],label:r[2]||'Opération',id:r[3]})),'s');
  const bal=pickBalance(p.b);if(bal!=null&&!isNaN(bal)){S.settings.balance=Math.round(bal*100)/100;S.settings.balanceDate=p.d||todayISO()}
  // BNP : « solde prévisionnel » (OTHR) = solde comptable (CLBD) − achats carte à débit différé pas encore débités.
  const g=k=>{const f=(p.b||[]).find(x=>x[0]===k);return f?+f[1]:null},c=g('CLBD'),o=g('OTHR');
  if(c!=null&&o!=null&&!isNaN(c)&&!isNaN(o)){S.settings.cardPending=Math.max(0,Math.round((c-o)*100)/100);S.settings.cardAuto=p.d||todayISO()}
  S.sync={last:p.d||todayISO(),at:new Date().toISOString(),warn:p.w||null};return added}
function nightSummary(p){
  const n=p.t?p.t[0]:0,spent=p.t?Math.abs(p.t[1]):0,f=forecast(),parts=[];
  const title=n?`Aujourd’hui : ${money(spent)} dépensés (${n} paiement${n>1?'s':''})`:'Aujourd’hui : aucune dépense 👏';
  if(S.settings.balance!=null)parts.push(`Solde : ${money(S.settings.balance)}`);
  if(f){parts.push(`Fin de mois : ${money(f.projected)}`);
    if(f.projected<0)parts.push('⚠️ il manque de l’argent pour finir le mois');
    else{parts.push(`soit ${money(f.perDay,true)}/jour`);if(f.min<0)parts.push(`⚠️ découvert possible le ${fmtShort(f.minDate)}`)}}
  if(p.w)parts.push('🔑 '+p.w);
  return{title,body:parts.join(' · ')}}

/* ---------- Copie des données partagée avec le service worker (IndexedDB) ---------- */
function idbOpen(){return new Promise((res,rej)=>{const r=indexedDB.open('monbudget',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})}
async function idbGet(k){const db=await idbOpen();return new Promise((res,rej)=>{const q=db.transaction('kv').objectStore('kv').get(k);q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error)})}
async function idbSet(k,v){const db=await idbOpen();return new Promise((res,rej)=>{const tr=db.transaction('kv','readwrite');tr.objectStore('kv').put(v,k);tr.oncomplete=()=>res();tr.onerror=()=>rej(tr.error)})}
function normalize(o){const s=Object.assign(blank(),o||{});s.settings=Object.assign(blank().settings,s.settings);return s}

/* ---------- Calculs ---------- */
const eom=t=>clampDate(+t.slice(0,4),+t.slice(5,7),31);
const ymAdd=(ym,k)=>addMonths(ym+'-01',k).slice(0,7);
const ymDiff=(a,b)=>(+b.slice(0,4)-+a.slice(0,4))*12+(+b.slice(5,7)-+a.slice(5,7));
function nextDue(day,after){const y=+after.slice(0,4),m=+after.slice(5,7);let d=clampDate(y,m,day);if(d<=after)d=clampDate(y,m+1,day);return d}
function creditLeft(c,t=todayISO()){return Math.max(0,ymDiff(nextDue(c.day,t).slice(0,7),c.end)+1)}
function savedThisMonth(){const ym=todayISO().slice(0,7);return -S.tx.filter(x=>x.cat==='epargne'&&x.date.slice(0,7)===ym).reduce((a,x)=>a+x.amount,0)}
function creditByCard(c){if(!c.kw)return false;const x=S.tx.find(t=>t.amount<0&&cleaned(t.label).includes(c.kw));return !!x&&/(^|\s)CARTE\s/.test(up(x.label))}
// Une charge régulière qui a le même montant qu'un crédit suivi est ce crédit : on ne la compte pas deux fois.
const isCreditRec=r=>matchesCredit(r.key)||S.credits.some(c=>Math.abs(c.amount-r.amount)<0.01);
/* Abonnements déclarés (Spotify, iCloud… souvent payés via PayPal : le libellé BNP ne dit pas lequel, on les reconnaît au montant). */
const subMatch=(s,amt)=>Math.abs(s.amount-amt)<0.01;
const isDeclared=r=>isCreditRec(r)||(S.subs||[]).some(s=>subMatch(s,r.amount)||(s.kw&&r.key.includes(s.kw)));
function subPaid(s,ym){return S.tx.some(t=>t.amount<0&&t.date.slice(0,7)===ym&&subMatch(s,-t.amount))}
function subsSummary(){const own=(S.subs||[]).map(s=>({name:s.name,amount:s.amount,via:s.via,day:s.day,declared:true}));
  const auto=recurring().filter(r=>['abonnements','telecom'].includes(r.cat)&&!isDeclared(r)).map(r=>({name:pretty(r.key),amount:r.amount,via:'',day:+r.next.slice(8)}));
  const all=own.concat(auto).sort((a,b)=>b.amount-a.amount);return{all,total:all.reduce((a,x)=>a+x.amount,0)}}
const matchesCredit=key=>S.credits.some(c=>c.kw&&(key.includes(c.kw)||c.kw.includes(key)));
function detectIncomes(){
  const from=addDays(todayISO(),-100),g={};
  for(const x of S.tx)if(x.cat==='revenus'&&x.amount>=200&&x.date>=from){const k=keyOf(x.label);(g[k]=g[k]||[]).push(x)}
  return Object.entries(g).filter(([k,a])=>new Set(a.map(x=>x.date.slice(0,7))).size>=2&&!S.incomes.some(i=>i.kw===k)&&!S.ignored.includes(k))
    .map(([k,a])=>{a.sort((p,q)=>p.date.localeCompare(q.date));const l=a[a.length-1];return{kw:k,name:pretty(k),amount:Math.round(l.amount),day:+l.date.slice(8)}})}
function detectCredits(){
  const from=addDays(todayISO(),-60),seen={};
  for(const x of S.tx){if(x.cat!=='credits'||x.amount>=0||x.date<from)continue;const k=keyOf(x.label);
    if(matchesCredit(k)||S.ignored.includes(k)||seen[k])continue;seen[k]={kw:k,name:pretty(k),amount:-x.amount,day:+x.date.slice(8)}}
  return Object.values(seen)}
const FIXED_CATS=['logement','factures','telecom','abonnements','banque','epargne'];
function recurring(){
  const t=todayISO(),from=addDays(t,-130),groups={};
  for(const x of S.tx){if(x.amount>=0||x.date<from||x.cat==='retraits'||x.cat==='carte')continue;const k=keyOf(x.label);(groups[k]=groups[k]||[]).push(x)}
  const out=[];
  for(const[k,arr]of Object.entries(groups)){
    if(S.ignored.includes(k))continue;arr.sort((a,b)=>a.date.localeCompare(b.date));
    const months=new Set(arr.map(x=>x.date.slice(0,7)));if(months.size<2||arr.length/months.size>1.34)continue;
    const amts=arr.map(x=>-x.amount).sort((a,b)=>a-b),med=amts[Math.floor(amts.length/2)];
    const last=arr[arr.length-1],prev=arr[arr.length-2];
    // Prélèvement ou catégorie « charge fixe » : tolérance large. Achat en magasin : montant quasi identique, 3 fois minimum.
    const fixed=/^\s*(PRLV|PRELEVEMENT|ECHEANCE)/.test(up(last.label))||FIXED_CATS.includes(last.cat);
    if(fixed?Math.abs(-last.amount-med)>Math.max(2,med*.2):(arr.length<3||amts[amts.length-1]-amts[0]>Math.max(.5,med*.03)))continue;
    const gap=daysBetween(prev.date,last.date);if(gap<20||gap>45)continue;
    if(daysBetween(last.date,t)>45)continue;
    out.push({key:k,cat:last.cat,label:last.label,amount:-last.amount,day:+last.date.slice(8),last:last.date,next:addMonths(last.date,1),count:arr.length})}
  return out.sort((a,b)=>b.amount-a.amount)}
function monthStats(ym){
  const by={};let spent=0,income=0,saved=0;
  for(const x of S.tx){if(x.date.slice(0,7)!==ym)continue;
    if(x.cat==='carte')continue;
    if(x.cat==='epargne'){saved-=x.amount;continue}
    if(x.cat==='revenus'){income+=x.amount;continue}
    by[x.cat]=(by[x.cat]||0)-x.amount;spent-=x.amount}
  return{by,spent,income,saved}}
/* Prévision jusqu'à la fin du mois : solde actuel − débit carte différée − échéances de crédits
   − prélèvements/abonnements + salaires encore attendus − épargne prévue. */
function forecast(){
  const st=S.settings;if(st.balance==null)return null;
  const t=todayISO(),ref=st.balanceDate&&st.balanceDate<=t?st.balanceDate:t,end=eom(t),ev=[];
  const cutoff=clampDate(+t.slice(0,4),+t.slice(5,7),st.cardCutoff||28);
  const due=cardDueThisMonth();
  if(st.cardDeferred&&due>0)ev.push({date:end,amount:-due,name:'Débit carte différée (encours)',e:'💳'});
  for(const c of S.credits){let d=nextDue(c.day,ref);while(d<=end&&d.slice(0,7)<=c.end){
      // Payé par carte à débit différé : part avec le débit carte de fin de mois (ou le mois suivant après la date d'arrêt).
      if(st.cardDeferred&&creditByCard(c)){if(d<=cutoff)ev.push({date:end,amount:-c.amount,name:c.name+' (carte)',e:'🏦',credit:true})}
      else ev.push({date:d,amount:-c.amount,name:c.name,e:'🏦',credit:true});d=nextDue(c.day,d)}}
  for(const r of recurring()){
    if(r.cat==='epargne'||isDeclared(r))continue;
    let d=r.next;while(d<=ref)d=addMonths(d,1);if(d>end)continue;
    const byCard=st.cardDeferred&&/(^|\s)(FACTURE )?CARTE\s/.test(up(r.label));
    if(byCard){if(d>cutoff)continue;ev.push({date:end,amount:-r.amount,name:pretty(r.key)+' (carte)',e:(CAT[r.cat]||CAT.autres).e})}
    else ev.push({date:d,amount:-r.amount,name:pretty(r.key),e:(CAT[r.cat]||CAT.autres).e})}
  const ym=t.slice(0,7);
  for(const s of S.subs||[]){if(subPaid(s,ym))continue;let d=clampDate(+t.slice(0,4),+t.slice(5,7),s.day||1);
    if(d<=ref){if(daysBetween(d,ref)>7)continue;d=addDays(ref,1)>end?end:addDays(ref,1)}  // PayPal débite souvent quelques jours après
    if(s.via==='carte'){if(st.cardDeferred&&d<=cutoff)ev.push({date:end,amount:-s.amount,name:s.name+' (carte)',e:'🔁',sub:true});continue}
    ev.push({date:d,amount:-s.amount,name:s.name+(s.via?' ('+s.via+')':''),e:'🔁',sub:true})}
  for(const o of oneoffsAhead(ref,end))ev.push({date:o.date,amount:o.amount,name:o.name,e:o.amount>0?'💶':'🧾',income:o.amount>0,once:true});
  for(const i of S.incomes){let d=nextDue(i.day,ref);while(d<=end){ev.push({date:d,amount:i.amount,name:i.name,e:'💰',income:true});d=nextDue(i.day,d)}}
  ev.sort((a,b)=>a.date.localeCompare(b.date)||b.amount-a.amount);
  let run=st.balance,min=run,minDate=ref;for(const e of ev){run+=e.amount;e.after=run;if(run<min-0.005){min=run;minDate=e.date}}
  const savingsLeft=Math.max(0,(st.savingsGoal||0)-savedThisMonth());
  const projected=run-savingsLeft,days=Math.max(1,daysBetween(t,end)+1);
  return{ev,projected,end,days,perDay:projected/days,min,minDate,savingsLeft,ref,cutoff}}
/* Part de l'encours carte débitée à la fin de ce mois : après la date d'arrêt (29-31),
   les nouveaux achats partent sur le débit du mois suivant. */
function cardDueThisMonth(){
  const st=S.settings,p=+st.cardPending||0;if(!st.cardDeferred||p<=0)return 0;
  const t=todayISO(),cutoff=clampDate(+t.slice(0,4),+t.slice(5,7),st.cardCutoff||28);
  if(!st.cardAuto||t<=cutoff)return p;
  const later=S.tx.filter(x=>x.amount<0&&/FACTURE CARTE/.test(up(x.label))&&!x.twin).map(x=>({a:-x.amount,d:purchaseDate(x.label,x.date)}))
    .filter(x=>x.d>cutoff&&x.d<=t).reduce((a,x)=>a+x.a,0);
  return Math.max(0,Math.round((p-later)*100)/100)}
/* Achats carte à débit différé du cycle en cours (du 29 du mois précédent au 28) : date d'achat + commerçant. */
const isCardBuy=x=>x.amount<0&&/FACTURE CARTE/.test(up(x.label));
function cardCycle(t){t=t||todayISO();const st=S.settings,co=st.cardCutoff||28,y=+t.slice(0,4),m=+t.slice(5,7);
  const end=clampDate(y,m,co),start=addDays(clampDate(y,m-1,co),1);
  return t<=end?{start,end}:{start:addDays(end,1),end:clampDate(y,m+1,co)}}
function cardBuys(c){c=c||cardCycle();return S.tx.filter(x=>isCardBuy(x)&&!x.twin&&x.date>=c.start&&x.date<=c.end)}
/* Résumé texte à coller dans une conversation avec Claude pour avoir des conseils. */
function claudeSummary(){
  const st=S.settings,t=todayISO(),f=forecast(),L=[],m=v=>money(v);
  L.push(`Mon Budget — résumé du ${fmtShort(t)}`);
  if(st.balance!=null)L.push(`Solde : ${m(st.balance)} · encours carte différée : ${m(st.cardPending||0)}${f?` · fin de mois prévue : ${m(f.projected)} (point bas ${m(f.min)} le ${fmtShort(f.minDate)})`:''}`);
  if(S.incomes.length)L.push('Revenus : '+S.incomes.map(i=>`${i.name} ${m(i.amount)} le ${i.day}`).join(' ; '));
  const cr=S.credits.filter(c=>creditLeft(c,t)>0);
  if(cr.length)L.push('Crédits / paiements en plusieurs fois : '+cr.map(c=>`${c.name} ${m(c.amount)}/mois le ${c.day} jusqu’à ${c.end} (${creditLeft(c,t)} restantes)`).join(' ; '));
  const ss=subsSummary();if(ss.all.length)L.push('Abonnements : '+ss.all.map(x=>`${x.name} ${m(x.amount)}${x.via?' via '+x.via:''}`).join(' ; '));
  const rec=recurring().filter(r=>r.cat!=='epargne'&&!isDeclared(r));
  if(rec.length)L.push('Charges régulières : '+rec.map(r=>`${pretty(r.key)} ${m(r.amount)}`).join(' ; '));
  for(let i=2;i>=0;i--){const ym=ymAdd(t.slice(0,7),-i),s=monthStats(ym);if(!s.spent&&!s.income)continue;
    L.push(`${ym} : entrées ${m(s.income)}, dépenses ${m(s.spent)} — `+Object.entries(s.by).sort((a,b)=>b[1]-a[1]).map(([k,v])=>`${(CAT[k]||CAT.autres).n} ${m(v)}`).join(', '))}
  const c=cardCycle(),cb=cardBuys(c);
  if(cb.length)L.push(`Achats carte différée du ${fmtShort(c.start)} au ${fmtShort(c.end)} (${cb.length}, total ${m(-cb.reduce((a,x)=>a+x.amount,0))}) : `+cb.map(x=>`${x.date.slice(8)}/${x.date.slice(5,7)} ${pretty(keyOf(x.label))} ${m(-x.amount)}`).join(' ; '));
  const other=S.tx.filter(x=>!isCardBuy(x)&&x.cat!=='carte'&&daysBetween(x.date,t)<=31).slice(0,60);
  if(other.length)L.push('Autres opérations (31 j) : '+other.map(x=>`${x.date.slice(8)}/${x.date.slice(5,7)} ${pretty(keyOf(x.label))} ${x.amount>0?'+':''}${m(x.amount)}`).join(' ; '));
  return L.join('\n')}
/* Rentrées / dépenses ponctuelles prévues (ex. remboursement d'un proche, achat déjà fait qui passera le 18).
   Ignorées dès que l'opération réelle de même montant apparaît sur le compte. */
function oneoffsAhead(ref,end){return(S.oneoffs||[]).filter(o=>o.date>ref&&o.date<=end&&!S.tx.some(t=>Math.abs(t.amount-o.amount)<0.01&&t.date>=(o.from||o.date.slice(0,8)+'01')))}
/* Reste à rembourser d'un crédit : capital restant dû indiqué sur le relevé, moins les échéances passées depuis
   (part de capital estimée avec le taux) ; sinon mensualité × échéances restantes. */
function debtLeft(c,t=todayISO()){
  if(c.left==null)return c.amount*creditLeft(c,t);
  let b=c.left,d=nextDue(c.day,c.leftDate||t);const r=(c.rate||0)/100/12;
  while(d<=t&&b>0){b-=Math.max(0,c.amount-(c.ins||0)-b*r);d=nextDue(c.day,d)}
  return Math.max(0,Math.round(b*100)/100)}
function debtsSummary(t=todayISO()){
  const act=S.credits.filter(c=>creditLeft(c,t)>0&&debtLeft(c,t)>0.5).map(c=>({c,left:debtLeft(c,t)})).sort((a,b)=>b.left-a.left);
  return{act,total:act.reduce((a,x)=>a+x.left,0),monthly:act.reduce((a,x)=>a+x.c.amount,0),free:act.reduce((m,x)=>x.c.end>m?x.c.end:m,'')}}
const savingsTotal=()=>(S.savings||[]).reduce((a,x)=>a+(+x.balance||0),0);
/* Mise à jour envoyée par Claude (dépôt privé mon-budget-sync → notification) : crédits lus sur les relevés, etc. */
function applyConfig(p){
  if(p.id&&(S.cfgDone||[]).includes(p.id))return false;
  if(p.credits)S.credits=p.credits.map(c=>({id:uid(),name:c.name,amount:+c.amount,day:+c.day,end:c.end,kw:c.kw||'',left:c.left??null,leftDate:c.leftDate||null,rate:c.rate||0,ins:c.ins||0,lender:c.lender||'',n0:c.n0||0}));
  if(p.oneoffs)S.oneoffs=p.oneoffs.map(o=>({id:o.id||uid(),date:o.date,amount:+o.amount,name:o.name,from:o.from||todayISO()}));
  if(p.savings)S.savings=p.savings.map(x=>({name:x.name,balance:+x.balance,date:x.date||todayISO()}));
  if(p.subs)S.subs=p.subs.map(x=>({name:x.name,amount:+x.amount,day:+x.day||1,via:x.via||'',kw:x.kw||''}));
  if(p.incomes)S.incomes=p.incomes.map(i=>({id:uid(),name:i.name,amount:+i.amount,day:+i.day,kw:i.kw||''}));
  if(p.id)S.cfgDone=[...(S.cfgDone||[]),p.id].slice(-50);
  return true}
function creditsSummary(){
  const t=todayISO(),act=S.credits.filter(c=>creditLeft(c,t)>0);
  const monthly=act.reduce((a,c)=>a+c.amount,0),owed=act.reduce((a,c)=>a+debtLeft(c,t),0);
  const last=act.reduce((m,c)=>c.end>m?c.end:m,'');
  const startYm=t.slice(0,7),months=[];
  for(let i=0;i<12;i++){const ym=ymAdd(startYm,i);months.push({ym,v:act.filter(c=>ym<=c.end&&ym>=nextDue(c.day,t).slice(0,7)).reduce((a,c)=>a+c.amount,0)})}
  return{act,monthly,owed,last,months}}
function budgetAlerts(ym){const s=monthStats(ym);const out=[];
  for(const c of SPEND_CATS){const b=S.budgets[c.id];if(!b)continue;const sp=s.by[c.id]||0;if(sp>=b*.8)out.push({c,sp,b,over:sp>b})}
  return out.sort((a,b)=>b.sp/b.b-a.sp/a.b)}

