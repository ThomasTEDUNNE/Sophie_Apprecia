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
  if(!period.continues)return !/\b(?:poursuiv\w*|persévér\w*|continuer?\w*|il faudra|il (?:ne )?faut|devra|doit|à améliorer|à renforcer|à revoir|à consolider|pour progresser|prochain\w*|suivant\w*|rentrée|désormais|permettra|attendre de nouveaux|à maintenir|à poursuivre)\b/i.test(text);
  // Une proposition de fin d'année avec conseil doit conserver l'horizon temporel.
  return !/année prochaine/i.test(original)||/année prochaine|année suivante|rentrée/i.test(text);
}
