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
export function composeObservationPlan(base,tags){
  const normal=buildObservationPlan(base,tags);
  return normal.text.length<=300?normal:buildObservationPlan(base,tags,true);
}
export function composeObservations(base,tags){return composeObservationPlan(base,tags).text;}
export function restoreObservationBase(text,plan){
  if(!plan||!plan.spans.length)return {base:text,intact:true};
  if(text===plan.text)return {base:plan.base,intact:true};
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
