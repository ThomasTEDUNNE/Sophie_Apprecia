import {generateAppreciation} from "./appreciationEngine";
export {generateAppreciation} from "./appreciationEngine";

export function parseDelimited(input) {
  let clean=String(input??"").replace(/^\uFEFF/,"");
  // Certains presse-papiers transforment chaque tabulation en quatre espaces.
  if(/^\s*"?\d+\s+élèves?"? {4,}"?Pos\./i.test(clean)){
    let quoted=false;
    clean=clean.replace(/"| {4,}/g,token=>{
      if(token==='"'){quoted=!quoted;return token;}
      return quoted?token:"\t".repeat(Math.max(1,Math.floor(token.length/4)));
    });
  }
  const first=clean.split(/\r?\n/).find(l=>l.trim())||"";
  const delimiter=first.includes("\t")?"\t":first.includes(";")?";":",";
  const rows=[];let row=[],cell="",quoted=false;
  for(let i=0;i<clean.length;i++){
    const c=clean[i];
    if(c==='"'){if(quoted&&clean[i+1]==='"'){cell+='"';i++;}else if(quoted||cell==="")quoted=!quoted;else cell+=c;}
    else if(c===delimiter&&!quoted){row.push(cell.trim());cell="";}
    else if((c==="\n"||c==="\r")&&!quoted){if(c==="\r"&&clean[i+1]==="\n")i++;row.push(cell.trim());rows.push(row);row=[];cell="";}
    else cell+=c;
  }
  if(quoted)throw Error("Guillemets non fermés dans le fichier.");
  if(cell!==""||row.length){row.push(cell.trim());rows.push(row);}
  return rows.filter(r=>r.some(c=>c!==""));
}
// Une seule échelle interne pour le moteur rédactionnel : 0 à 20.
export const COMPETENCY_SCALES={4:["E","C","A","A+"],5:["E","D","C","B","A"],6:["E","D","C","B","A","A+"]};
const levelKey=value=>String(value??"").trim().toUpperCase().replace(/\s+/g,"");
const nonEvaluated=value=>/^(?:|ABS(?:ENT|ENTE)?\.?|X|N\.?NOT(?:É|E)?\.?|NE|N\.E\.?|DISP\.?|—|-)$/i.test(levelKey(value));
export const scaleSymbols=levels=>Array.isArray(levels)?levels:(COMPETENCY_SCALES[levels]||COMPETENCY_SCALES[4]);
export function scaleError(levels){
  const keys=scaleSymbols(levels).map(levelKey);
  if(keys.length<2||keys.length>12)return "Choisissez entre 2 et 12 niveaux.";
  if(keys.some(nonEvaluated))return "Chaque niveau doit avoir un symbole non vide, distinct des statuts d’absence ou de non-évaluation.";
  if(new Set(keys).size!==keys.length)return "Les symboles de l’échelle doivent être distincts.";
  return "";
}
export function competencyLevel(value,levels=4){
  if(nonEvaluated(value))return null;
  const index=scaleSymbols(levels).map(levelKey).indexOf(levelKey(value));
  return index<0?null:index+1;
}
export function observedLevels(raw,config,first){
  const observed=new Set();
  for(const row of raw.slice(first)){
    if(!String(row[config.findIndex(c=>c.role==="name")]??"").trim())continue;
    config.forEach((c,i)=>{
      if(!c.competency||!["eval","activity","t1","t2","t3"].includes(c.role))return;
      const key=levelKey(row[i]);
      if(!nonEvaluated(key))observed.add(key);
    });
  }
  return [...observed].sort();
}
export function competencyScale(data,first,selection="auto"){
  if(Array.isArray(selection))return selection;
  if([4,5,6].includes(Number(selection)))return Number(selection);
  const observed=observedLevels(data,inferConfig(data[0]||[],"competencies"),first);
  if(observed.some(v=>["B","D"].includes(v)))return observed.includes("A+")?6:5;
  return 4;
}
export function incompatibleLevels(raw,config,first){
  const invalid=new Set();
  for(const row of raw.slice(first)){
    if(!String(row[config.findIndex(c=>c.role==="name")]??"").trim())continue;
    config.forEach((c,i)=>{
      if(!c.competency||!["eval","activity","t1","t2","t3"].includes(c.role))return;
      const key=levelKey(row[i]);
      if(!nonEvaluated(key)&&competencyLevel(key,c.competencyLevels||4)===null)invalid.add(key);
    });
  }
  return [...invalid].sort();
}
const domainOf=value=>String(value??"").trim().match(/^(D[1-5](?:[.,]\d+)?)(?=\s|[-–—:]|$)/i)?.[1]?.toUpperCase().replace(",",".")??null;
const positionHeader=value=>/^(?:pos\.?|positionnement(?: global)?)$/i.test(String(value??"").trim());
export function prepareImport(input,preferredMode="auto"){
  const data=parseDelimited(input);
  if(!data.length)return {data,first:1,mode:"notes"};
  const width=data.reduce((max,row)=>Math.max(max,row.length),0);
  data[0]=Array.from({length:width},(_,i)=>data[0][i]??"");
  let first=1;
  while(first<data.length-1&&(!String(data[first]?.[0]??"").trim()||/^\d+\s+élèves?$/i.test(String(data[first]?.[0]??"").trim())))first++;
  const header=data[0],studentRows=data.slice(first);
  const domainHeader=header.some(h=>domainOf(h));
  const explicitCompetencies=header.some(h=>/comp[ée]tences?|ma[îi]trise/i.test(h));
  const hasLevels=studentRows.some(row=>header.some((h,i)=>domainOf(h)&&!nonEvaluated(row[i])&&normalizeNumber(row[i])===null));
  const mode=preferredMode==="competencies"||preferredMode==="notes"?preferredMode:(domainHeader&&(hasLevels||header.some(positionHeader))||explicitCompetencies&&studentRows.some(row=>row.slice(1).some(v=>!nonEvaluated(v)&&normalizeNumber(v)===null)))?"competencies":"notes";
  if(mode==="competencies"){
    let previous="";
    for(let i=1;i<width;i++){
      if(domainOf(header[i]))previous=header[i];
      else if(header[i])previous="";
      else if(previous&&(data.slice(1,first).some(r=>r[i])||studentRows.some(r=>!nonEvaluated(r[i]))))header[i]=previous;
    }
  }
  return {data,first,mode};
}
// Lire uniquement les cellules du tableau, jamais injecter le HTML dans l'interface.
export function clipboardCompetencies(html){
  if(!html)return "";
  const doc=new DOMParser().parseFromString(html,"text/html");
  for(const table of doc.querySelectorAll("table")){
    const grid=[];
    Array.from(table.rows).forEach((tr,i)=>{
      const row=grid[i]||(grid[i]=[]);let col=0;
      for(const td of tr.cells){
        while(row[col]!==undefined)col++;
        const value=(td.textContent||"").replace(/\s+/g," ").trim();
        for(let y=0;y<Math.min(td.rowSpan||1,100);y++){
          const dest=grid[i+y]||(grid[i+y]=[]);
          for(let x=0;x<Math.min(td.colSpan||1,100);x++)dest[col+x]=y===0&&x===0?value:"";
        }
        col+=Math.min(td.colSpan||1,100);
      }
    });
    const text=grid.map(row=>Array.from(row,v=>'"'+String(v??"").replace(/"/g,'""')+'"').join("\t")).join("\n");
    try{if(prepareImport(text).mode==="competencies")return text;}catch{}
  }
  return "";
}
export function normalizeNumber(value){
  const s=String(value??"").trim().replace(/\u00a0/g,"").replace(",",".");
  return /^\d+(?:\.\d+)?$/.test(s)?Number(s):null;
}
export function score(value,scale=20){
  const raw=String(value??"").trim();
  const match=raw.match(/^(\d+(?:[.,]\d+)?)\s*\/\s*(\d+(?:[.,]\d+)?)$/);
  const n=normalizeNumber(match?match[1]:raw),den=match?normalizeNumber(match[2]):Number(scale);
  return n!==null&&Number.isFinite(den)&&den>0&&n<=den?20*n/den:null;
}
export function weightedAverage(values){
  const valid=values.filter(x=>x.value!==null&&Number.isFinite(x.value)&&Number.isFinite(x.weight)&&x.weight>0);
  const weight=valid.reduce((sum,x)=>sum+x.weight,0);
  return weight?valid.reduce((sum,x)=>sum+x.value*x.weight,0)/weight:null;
}
export function inferConfig(headers,mode="notes",levels=4){
  const symbols=scaleSymbols(levels);
  return headers.map((header,i)=>{
    const h=header.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"");
    let role="ignore";
    if(/^(nom|eleve|nom et prenom|nom prenom|nom, prenom|nom de l.eleve)$/.test(h))role="name";
    else if(/^prenom(s)?$/.test(h))role="firstname";
    else if(/\b(t1|trimestre\s*1|semestre\s*1|s1)\b/.test(h))role="t1";
    else if(/\b(t2|trimestre\s*2|semestre\s*2|s2)\b/.test(h))role="t2";
    else if(/\b(t3|trimestre\s*3)\b/.test(h))role="t3";
    else if(/\b(activite|activites|tp)\b/.test(h))role="activity";
    else if(/\b(evaluation|evaluations|devoir|ds)\b/.test(h))role="eval";
    const domain=mode==="competencies"?domainOf(header):null;
    const competency=mode==="competencies"&&i>0&&role!=="name"&&role!=="firstname"&&(Boolean(domain)||Boolean(header)||positionHeader(header));
    if(competency&&!positionHeader(header)&&!/^t[123]$/.test(role)&&role!=="activity")role="eval";
    return {role,scale:competency?symbols.length:20,weight:1,...(competency?{competency:true,competencyLevels:levels}:{}),...(domain?{domain}:{})};
  }).map((c,i,all)=>i===0&&!all.some(x=>x.role==="name")?{...c,role:"name"}:c);
}

/** Recherche exclusivement dans les lignes d'en-tête (jamais dans les notes des élèves). */
export function detectColumnSettings(raw,index,firstDataIndex=1) {
  let scale=null,weight=null;
  const count=Math.max(1,Math.min(firstDataIndex,raw.length));
  for(let row=count-1;row>=0;row--){
    const cell=String(raw[row]?.[index]??"").trim();
    if(!cell)continue;
    // Un coefficient doit être explicite : 2-/30, coef 2 /30, coef 2.
    // Les dates 12/20, 12/12/2026, 12-12-2026 et nombres isolés sont ignorés.
    const explicit=cell.match(/^(\d+(?:[.,]\d+)?)\s*[-–—]\s*\/\s*(\d+(?:[.,]\d+)?)\s*$/);
    const labelled=cell.match(/\bcoef(?:ficient)?\.?\s*[:=]?\s*(\d+(?:[.,]\d+)?)\s*(?:[-–—]\s*)?(?:\/\s*(\d+(?:[.,]\d+)?))?\s*$/i);
    if(explicit||labelled){
      const m=explicit||labelled,w=normalizeNumber(m[1]),n=normalizeNumber(m[2]);
      if(weight===null&&w!==null&&w>0)weight=w;
      if(scale===null&&n!==null&&n>0)scale=n;
      continue;
    }
    if(/\d\s*\/\s*\d/.test(cell))continue;
    const slash=cell.match(/(?:^|\s)\/\s*(\d+(?:[.,]\d+)?)\s*(?:pts?\.?|points?)?\s*$/i);
    if(slash){const n=normalizeNumber(slash[1]);if(scale===null&&n!==null&&n>0)scale=n;}
  }
  return {scale:scale??20,weight:weight??1,detectedScale:scale!==null,detectedWeight:weight!==null};
}
export function applyColumnDetection(config, raw, index, firstDataIndex) {
  const d=detectColumnSettings(raw,index,firstDataIndex);
  return {...config,scale:config.competency?scaleSymbols(config.competencyLevels||4).length:config.manualScale?config.scale:d.scale,weight:config.manualWeight?config.weight:d.weight,detectedScale:d.detectedScale,detectedWeight:d.detectedWeight};
}

export function buildRows(rawRows, config, firstDataIndex=1) {
  const nameIndex=config.findIndex(c=>c.role==="name"), firstIndex=config.findIndex(c=>c.role==="firstname");
  if(nameIndex<0)throw Error("Sélectionnez une colonne Nom.");
  for(const c of config)if(c.competency&&["eval","activity","t1","t2","t3"].includes(c.role)&&scaleError(c.competencyLevels||4))throw Error(scaleError(c.competencyLevels||4));
  const invalid=incompatibleLevels(rawRows,config,firstDataIndex);
  if(invalid.length)throw Error("Niveaux incompatibles avec l’échelle choisie : "+invalid.join(", ")+". Modifiez l’échelle de compétences.");
  const output=[],profiles=new Map();
  for(const row of rawRows.slice(firstDataIndex)){
    const name=String(row[nameIndex]??"").trim();
    if(!name||/^(moyenne(?: de (?:la )?classe)?|minimum|maximum|médiane|effectif|classe)$/i.test(name))continue;
    const firstname=firstIndex<0?"":String(row[firstIndex]??"").trim();
    const periods=[null,null,null], evaluations=[], activities=[];
    let abs=0,noted=0;
    config.forEach((c,i)=>{
      const level=c.competency?competencyLevel(row[i],c.competencyLevels||4):null;
      const value=c.competency?(level===null?null:score(level,scaleSymbols(c.competencyLevels||4).length)):score(row[i],c.scale),weight=Number(c.weight);
      if(/^t[123]$/.test(c.role))periods[Number(c.role[1])-1]=value;
      else if(c.role==="eval"||c.role==="activity"){
        const target=c.role==="eval"?evaluations:activities;
        target.push({value,weight,...(c.domain?{domain:c.domain}:{})});
        if(/^abs(?:ent|ente)?\.?$/i.test(String(row[i]??"").trim()))abs++;
        else if(value!==null)noted++;
      }
    });
    const grouped=values=>{
      const domains=new Map(),plain=[];
      for(const entry of values){
        if(!entry.domain){plain.push(entry);continue;}
        if(!domains.has(entry.domain))domains.set(entry.domain,[]);
        domains.get(entry.domain).push(entry);
      }
      return [...plain,...Array.from(domains.values(),entries=>({value:weightedAverage(entries),weight:1}))];
    };
    const e=weightedAverage(grouped(evaluations)),a=weightedAverage(grouped(activities)),overall=weightedAverage(grouped([...evaluations,...activities]));
    const known=periods.filter(x=>x!==null),latest=known.length?known[known.length-1]:overall;
    const attendance=noted+abs?100*noted/(noted+abs):null;
    const display=x=>x===null?"—":x.toFixed(2).replace(".",",");
    // À profil égal dans la classe, chaque élève reçoit la formulation suivante.
    const write=variant=>generateAppreciation(latest,a,e,attendance,periods,{noted,variant});
    const profile=write(0),rank=profiles.get(profile)||0;profiles.set(profile,rank+1);
    const alternatives=[...new Set([0,1,2].map(i=>write(rank+i)))],appreciation=alternatives[0];
    output.push({Nom:[name,firstname].filter(Boolean).join(" "),"Moy. T1":display(periods[0]),"Moy. T2":display(periods[1]),"Moy. T3":display(periods[2]),"Moy Evaluation":display(e),"Moy Activités":display(a),"% Présence":attendance===null?"—":Math.round(attendance)+" %","Moyenne":display(latest),"Appréciation":appreciation,alternatives});
  }
  if(!output.length)throw Error("Aucun élève trouvé. Vérifiez le nom et la première ligne.");
  return output;
}
