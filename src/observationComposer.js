// Composition locale des observations explicitement choisies par l'enseignant.
// Pas d'appel réseau ; aucune observation déduite des seules notes.
export const observations=[
  ["Travail sérieux","Un travail sérieux est à souligner."],
  ["Travail irrégulier","Le travail gagnerait à être plus régulier."],
  ["Participation active","La participation active est appréciée."],
  ["Autonomie","Une bonne autonomie est à souligner."],
  ["Concentration à renforcer","Une meilleure concentration aiderait à progresser."],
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
  if(positive&&needs.length)needs[0]="Toutefois, "+needs[0][0].toLowerCase()+needs[0].slice(1);
  const progress=selected.has("Progrès observés")&&!/progrès encourageants|progrès constatés|en progression/.test(normalized)?"Les progrès constatés sont encourageants.":"";
  const closing=selected.has("Félicitations")&&!/félicitations/.test(normalized)?"Félicitations !":"";
  let body=[positive,...needs,progress].filter(Boolean).join(" ");
  if(compact){
    body=body.replace(/ est à souligner\.| sont à souligner\.| est appréciée\./g," à souligner.")
      .replace(/Un travail sérieux/g,"Travail sérieux").replace(/Une participation active/g,"Participation active").replace(/Une bonne autonomie/g,"Bonne autonomie")
      .replace(/, une participation active/g,", participation active").replace(/ et une participation active/g," et participation active")
      .replace(/, une bonne autonomie/g,", bonne autonomie").replace(/ et une bonne autonomie/g," et bonne autonomie")
      .replace(/Toutefois, le travail est sérieux, mais gagnerait à être plus régulier\./g,"Travail sérieux, mais à régulariser.")
      .replace(/Le travail est sérieux, mais gagnerait à être plus régulier\./g,"Travail sérieux, mais à régulariser.")
      .replace(/(?:Toutefois, le|Le) travail gagnerait à être plus régulier\./g,"Davantage de régularité est nécessaire.")
      .replace(/(?:Toutefois, une|Une) meilleure concentration (?:aiderait à progresser|contribuerait également aux progrès)\./g,"Concentration à renforcer.")
      .replace(/Les progrès constatés sont encourageants\./g,"Progrès encourageants.");
  }
  return {body,closing};
}
// On ne découpe que les conseils et conclusions clairement identifiés.
// Une formulation libre ou atypique est conservée intégralement.
const adviceStart=/^(?:Reprendre |La reprise |Poursuivre |Il convient de |Il faut |Une dynamique à poursuivre|Félicitations)/;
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
  return base.replace(/ en (progression|baisse) depuis la période précédente/g," en $1")
    .replace(/Bilan à nuancer : des absences aux évaluations\./g,"Bilan à nuancer : absences aux évaluations.")
    .replace(/Des résultats encore fragiles/g,"Résultats fragiles")
    .replace(/Des résultats insuffisants/g,"Résultats insuffisants")
    .replace(/Des résultats satisfaisants/g,"Résultats satisfaisants")
    .replace(/De très bons résultats/g,"Très bons résultats")
    .replace(/De bons résultats/g,"Bons résultats")
    .replace(/Un bilan (satisfaisant|fragile|insuffisant)/g,"Bilan $1")
    .replace(/Un (excellent|très bon|bon) bilan/g,"Bilan $1")
    .replace(/Reprendre les notions étudiées pour progresser\./g,"Reprendre les notions étudiées.")
    .replace(/Reprendre les activités réalisées pour progresser\./g,"Reprendre les activités réalisées.")
    .replace(/Reprendre les notions et les activités réalisées pour progresser\./g,"Reprendre les notions et les activités.")
    .replace(/La reprise des notions et des activités aidera à progresser\./g,"Reprendre les notions et les activités.")
    .replace(/Il faut reprendre les notions et les activités réalisées\./g,"Reprendre les notions et les activités.")
    .replace(/Il faut reprendre les notions étudiées pour progresser\./g,"Reprendre les notions étudiées.")
    .replace(/Il faut reprendre les activités réalisées pour progresser\./g,"Reprendre les activités réalisées.")
    .replace(/Félicitations pour ces résultats, à poursuivre !/g,"Félicitations, à poursuivre !");
}
export function composeObservationPlan(base,tags,allowBaseCompaction=false){
  const normal=buildObservationPlan(base,tags);
  if(normal.text.length<=300)return normal;
  const compact=buildObservationPlan(base,tags,true);
  if(compact.text.length<=300||!allowBaseCompaction)return compact;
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
