// Composition locale des observations explicitement choisies par l'enseignant.
// Pas d'appel réseau ; aucune observation déduite des seules notes.
export const observations=[
  ["Travail sérieux","Un travail sérieux est à souligner."],
  ["Travail irrégulier","Le travail gagnerait à être plus régulier."],
  ["Participation active","La participation active est appréciée."],
  ["Autonomie","Une bonne autonomie est à souligner."],
  ["Concentration à renforcer","Une meilleure concentration aiderait à progresser."],
  ["Bavardages","Il faut limiter les bavardages en classe."],
  ["Comportement à revoir","Le comportement en classe doit être amélioré."],
  ["Progrès observés","Les progrès constatés sont encourageants."],
  ["Félicitations","Félicitations !"]
];
const order=observations.map(([label])=>label);
function observationParts(base,tags,compact=false){
  const selected=new Set(tags),positives=[],needs=[];
  const normalized=String(base||"").toLowerCase();
  if(selected.has("Travail sérieux")&&selected.has("Travail irrégulier"))needs.push("Le travail est sérieux, mais gagnerait à être plus régulier.");
  else if(selected.has("Travail sérieux"))positives.push("un travail sérieux");
  else if(selected.has("Travail irrégulier"))needs.push("Le travail gagnerait à être plus régulier.");
  if(selected.has("Participation active"))positives.push("une participation active");
  if(selected.has("Autonomie"))positives.push("une bonne autonomie");
  const cap=s=>s[0].toUpperCase()+s.slice(1);
  const positive=positives.length===1?cap(positives[0])+(positives[0]==="une participation active"?" est appréciée.":" est à souligner."):positives.length>1?cap(positives.slice(0,-1).join(", "))+" et "+positives[positives.length-1]+" sont à souligner.":"";
  if(selected.has("Concentration à renforcer"))needs.push(needs.length?"Une meilleure concentration contribuerait également aux progrès.":"Une meilleure concentration aiderait à progresser.");
  const talking=selected.has("Bavardages"),behavior=selected.has("Comportement à revoir");
  if(talking&&behavior)needs.push("Il faut limiter les bavardages et adopter une attitude plus adaptée en classe.");
  else if(talking)needs.push("Il faut limiter les bavardages en classe.");
  else if(behavior)needs.push("Le comportement en classe doit être amélioré.");
  if(positive&&needs.length)needs[0]="Toutefois, "+needs[0][0].toLowerCase()+needs[0].slice(1);
  const progress=selected.has("Progrès observés")&&!/progrès encourageants|progrès constatés|progrès sont encourageants|en progression/.test(normalized)?"Les progrès constatés sont encourageants.":"";
  const closing=selected.has("Félicitations")&&!/félicitations/.test(normalized)?"Félicitations !":"";
  let body=[positive,...needs,progress].filter(Boolean).join(" ");
  if(compact){
    const qualities=[];
    if(selected.has("Travail sérieux")&&!selected.has("Travail irrégulier"))qualities.push("le travail est sérieux");
    if(selected.has("Participation active"))qualities.push("la participation est active");
    if(selected.has("Autonomie"))qualities.push("l'autonomie est bonne");
    const positiveShort=qualities.length?cap(qualities.join(", ").replace(/, ([^,]+)$/," et $1"))+".":"";
    const difficulties=[];
    if(selected.has("Travail sérieux")&&selected.has("Travail irrégulier"))difficulties.push("Le travail est sérieux mais doit être régulier.");
    else if(selected.has("Travail irrégulier")&&selected.has("Concentration à renforcer"))difficulties.push("Il faut gagner en régularité et en concentration.");
    else if(selected.has("Travail irrégulier"))difficulties.push("Le travail doit être plus régulier.");
    if(selected.has("Concentration à renforcer")&&(!selected.has("Travail irrégulier")||selected.has("Travail sérieux")))difficulties.push("Il faut se concentrer davantage.");
    if(talking&&behavior)difficulties.push("Il faut limiter les bavardages et revoir le comportement.");
    else if(talking)difficulties.push("Il faut limiter les bavardages.");
    else if(behavior)difficulties.push("Le comportement doit être amélioré.");
    body=[positiveShort,...difficulties,progress?"Les progrès sont encourageants.":""].filter(Boolean).join(" ");
  }
  return {body,closing};
}
// On ne découpe que les conseils et conclusions clairement identifiés.
// Une formulation libre ou atypique est conservée intégralement.
const adviceStart=/^(?:Il faut poursuivre |Pour progresser davantage, |Une reprise |Une reprise régulière |Il est nécessaire de |Reprendre |La reprise |Poursuivre |Pour progresser, |Il convient de |Il faut |Il est souhaitable |Ces résultats méritent|Ces résultats sont à saluer|Une dynamique à poursuivre|Félicitations)/;
function buildObservationPlan(base,tags,compact=false){
  const original=String(base||"");
  if(!tags.length)return {base:original,text:original,spans:[]};
  const {body,closing}=observationParts(original,tags,compact);
  let text=original,spans=[];
  if(body){
    // Chercher une phrase finale autonome, y compris les variantes locales et IA reconnues.
    const boundary=[...original.matchAll(/[.!?] +/g)].map(m=>m.index+m[0].length).find(i=>adviceStart.test(original.slice(i)));
    if(boundary!==undefined){
      const insert=body+" ";
      text=original.slice(0,boundary)+insert+original.slice(boundary);
      spans.push(insert);
    }else{
      const insert=(text.trim()?" ":"")+body;
      text+=insert;spans.push(insert);
    }
  }
  if(closing){
    const insert=(text.trim()?" ":"")+closing;
    text+=insert;spans.push(insert);
  }
  return {base:original,text,spans};
}
// Compacter exclusivement des formulations connues de SOPHIE, jamais un texte libre ou IA.
function compactGeneratedBase(base){
  return base.replace(/Une reprise des notions étudiées et des activités réalisées permettra de progresser\./g,"Il faut reprendre les notions et les activités.")
    .replace(/Une reprise des notions étudiées permettra de progresser\./g,"Il faut reprendre les notions étudiées.")
    .replace(/Pour progresser, il faut reprendre les activités réalisées et revenir sur les difficultés rencontrées\./g,"Il faut reprendre les activités réalisées.")
    .replace(/Il est nécessaire de reprendre les notions étudiées pour progresser\./g,"Il faut reprendre les notions étudiées.")
    .replace(/ en progression par rapport à la période précédente/g," en progression")
    .replace(/ en baisse par rapport à la période précédente/g," en baisse")
    .replace(/les absences aux évaluations invitent à nuancer ce bilan/g,"les absences aux évaluations nuancent le bilan")
    .replace(/Les absences aux évaluations nuancent le bilan\./g,"Les absences aux évaluations nuancent ce bilan.")
    .replace(/Les résultats dans les activités/g,"Les résultats en activités")
    .replace(/les résultats dans les activités/g,"les résultats en activités")
    .replace(/Les résultats sont (excellents|très bons|bons|satisfaisants) et sont en progression/g,"Les résultats progressent et sont $1")
    .replace(/Les résultats restent (fragiles|insuffisants|très insuffisants), mais les progrès sont encourageants/g,"Les résultats progressent mais restent $1")
    .replace(/Les résultats sont (excellents|très bons|bons|satisfaisants) mais sont en baisse/g,"Les résultats baissent mais restent $1")
    .replace(/Les résultats restent (fragiles|insuffisants|très insuffisants) mais sont en baisse/g,"Les résultats baissent et restent $1")
    .replace(/Les résultats en évaluation sont (excellents|très bons|bons|satisfaisants), mais ceux des activités restent (fragiles|insuffisants|très insuffisants)/g,"Les résultats en évaluation sont $1, mais ceux en activités restent $2")
    .replace(/Les résultats en activités sont (excellents|très bons|bons|satisfaisants), mais ceux des évaluations restent (fragiles|insuffisants|très insuffisants)/g,"Les résultats en activités sont $1, mais ceux en évaluation restent $2")
    .replace(/Il faut reprendre les notions étudiées pour progresser\./g,"Il faut reprendre les notions étudiées.")
    .replace(/Pour progresser, il faut reprendre les activités réalisées\./g,"Il faut reprendre les activités réalisées.")
    .replace(/Il faut reprendre les notions et les activités réalisées pour progresser\./g,"Il faut reprendre les notions et les activités.")
    .replace(/Il faut reprendre les notions étudiées pour consolider les acquis\./g,"Il faut consolider les notions étudiées.")
    .replace(/La reprise des activités aidera à consolider les acquis\./g,"Il faut consolider les acquis en activités.")
    .replace(/Il convient de poursuivre dans cette voie\./g,"Il faut poursuivre ainsi.")
    .replace(/La reprise des notions étudiées aidera à progresser\./g,"Il faut reprendre les notions étudiées.")
    .replace(/La reprise des activités réalisées aidera à progresser\./g,"Il faut reprendre les activités réalisées.")
    .replace(/La reprise des notions et des activités aidera à progresser\./g,"Il faut reprendre les notions et les activités.")
    .replace(/La reprise des notions étudiées aidera à consolider les acquis\./g,"Il faut consolider les notions étudiées.")
    .replace(/Il faut reprendre les activités réalisées pour progresser\./g,"Il faut reprendre les activités réalisées.")
    .replace(/ en progression depuis la période précédente/g," en progression")
    .replace(/ en baisse depuis la période précédente/g," en baisse");
}
export function composeObservationPlan(base,tags,allowBaseCompaction=false){
  const normal=buildObservationPlan(base,tags);
  // 300 est une cible rédactionnelle, 500 la limite individuelle.
  if(normal.text.length<=300)return normal;
  const compact=buildObservationPlan(base,tags,true);
  if(compact.text.length<=300)return compact;
  if(normal.text.length<=500)return normal;
  if(compact.text.length<=500||!allowBaseCompaction)return compact;
  const short=compactGeneratedBase(base);
  if(short===base)return compact;
  const shortened=buildObservationPlan(short,tags,true);
  return {...shortened,base,compacted:true};
}
export function composeObservations(base,tags){return composeObservationPlan(base,tags).text;}
export function restoreObservationBase(text,plan){
  if(!plan)return {base:text,intact:true};
  if(text===plan.text)return {base:plan.base,intact:true};
  if(plan.compacted)return {base:text,intact:false};
  if(!plan.spans.length)return {base:text,intact:true};
  // Une retouche du bilan est préservée. Une retouche d'une observation
  // rend sa suppression automatique risquée : conserver alors tout le texte.
  let base=text;
  for(const span of [...plan.spans].reverse()){
    const at=base.indexOf(span);
    if(at<0||base.indexOf(span,at+span.length)>=0)return {base:text,intact:false};
    base=base.slice(0,at)+base.slice(at+span.length);
  }
  return {base,intact:true};
}
export function sortObservations(tags){return order.filter(label=>tags.includes(label));}
