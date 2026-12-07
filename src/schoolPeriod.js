// Les colonnes définissent la période de toute la classe, jamais les notes d'un élève.
export function inferSchoolMode(headers,config){
  const active=headers.filter((_,i)=>/^t[123]$/.test(config[i]?.role||"")).join(" ").toLowerCase();
  return /\b(?:semestre\s*[12]|s[12])\b/.test(active)&&!/\b(?:trimestre\s*[123]|t[123])\b/.test(active)?"semester":"trimester";
}
export function schoolPeriod(config,settings={}){
  const mode=settings.mode==="semester"?"semester":"trimester",max=mode==="semester"?2:3;
  const slots=config.filter(c=>/^t[123]$/.test(c.role)).map(c=>Number(c.role[1]));
  const detected=Math.max(0,...slots);
  const override=Number(settings.override)||0;
  const current=override||Math.min(detected,max)||null;
  const label=current?(mode==="semester"?"Semestre ":"Trimestre ")+current:"Période non détectée";
  return {mode,current,label,final:current===max,continues:settings.continues===true,
    missingHistory:current>1&&Array.from({length:current-1},(_,i)=>i+1).some(i=>!slots.includes(i)),
    conflict:detected>max||Boolean(override&&detected>override)};
}
export function periodName(period){
  if(!period?.current)return "la période";
  const n=["","premier","deuxième","troisième"][period.current];
  return "ce "+n+" "+(period.mode==="semester"?"semestre":"trimestre");
}
// Les variantes IA ne peuvent réintroduire un conseil de poursuite dans une matière arrêtée.
export function safePeriodVariant(text,period,original){
  if(!period?.final)return true;
  const norm=s=>String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/’/g,"'");
  const t=norm(text),o=norm(original);
  const future=/\b(?:annee prochaine|annee suivante|rentree|prochain\w*|suivant\w*|il faudra|il (?:ne )?faut|devra|doit|poursuiv\w*|persever\w*|continuer\w*|pour progresser|a ameliorer|a renforcer|a revoir|a consolider|a maintenir|attendre de nouveaux|permettra)\b/;
  if(!period.continues&&future.test(t))return false;
  const projected=/annee prochaine|annee suivante|rentree/;
  if(projected.test(o)!==projected.test(t))return false;
  const annual=/\b(?:annee|annuel\w*)\b/;
  const facts=s=>s.split(/(?:il faudra|l'annee prochaine|pour progresser)/)[0].replace(/annee prochaine|annee suivante/g,"");
  const a=facts(o),b=facts(t);
  if(annual.test(a)!==annual.test(b))return false;
  const up=/progress\w*|rebond|regain|amelioration/;
  const down=/baisse|recul|regress\w*/;
  const stable=/regulier\w*|stabl\w*|constant\w*/;
  const irregular=/irregulier\w*|fluctu\w*|contrast\w*/;
  for(const re of [up,down])if(re.test(a)!==re.test(b))return false;
  if(irregular.test(a)&&!irregular.test(b))return false;
  if(stable.test(a)&&!irregular.test(a)&&!stable.test(b))return false;
  // Validation lexicale conservatrice : une variante douteuse revient au moteur local.
  const levels=[/\bexcellent\w*/,/\btres bon\w*/,/\bbon\w*/,/\bsatisfais\w*/,/\bfragil\w*/,/\btres insuffis\w*/,/\binsuffis\w*/];
  for(const re of levels)if(re.test(a)!==re.test(b))return false;
  return true;
}
