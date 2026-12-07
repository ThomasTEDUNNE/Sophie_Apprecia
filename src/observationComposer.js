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
export function observationSuffix(base,tags){
  const selected=new Set(tags);
  const phrases=[];
  const normalized=String(base||"").toLowerCase();
  const positives=[];
  if(selected.has("Travail sérieux")&&selected.has("Travail irrégulier"))phrases.push("Le travail est sérieux, mais gagnerait à être plus régulier.");
  else if(selected.has("Travail sérieux"))positives.push("un travail sérieux");
  else if(selected.has("Travail irrégulier"))phrases.push("Le travail gagnerait à être plus régulier.");
  if(selected.has("Participation active"))positives.push("une participation active");
  if(selected.has("Autonomie"))positives.push("une bonne autonomie");
  if(positives.length===1)phrases.unshift(positives[0][0].toUpperCase()+positives[0].slice(1)+(positives[0]==="une participation active"?" est appréciée.":" est à souligner."));
  if(positives.length>1)phrases.unshift(positives.slice(0,-1).join(", ").replace(/^./,c=>c.toUpperCase())+" et "+positives[positives.length-1]+" sont à souligner.");
  if(selected.has("Concentration à renforcer"))phrases.push(selected.has("Travail irrégulier")?"Une meilleure concentration contribuerait également aux progrès.":"Une meilleure concentration aiderait à progresser.");
  if(selected.has("Progrès observés")&&!/progrès encourageants|progrès constatés|en progression/.test(normalized))phrases.push("Les progrès constatés sont encourageants.");
  if(selected.has("Félicitations")&&!/félicitations/.test(normalized))phrases.push("Félicitations !");
  return phrases.join(" ");
}
export function composeObservations(base,tags){
  const text=String(base||"").trim();
  const suffix=observationSuffix(text,tags);
  return [text,suffix].filter(Boolean).join(" ");
}
// Retirer uniquement le suffixe intact produit localement. Un texte retouché
// reste la propriété de l'enseignant : ne jamais le reconstituer à partir de zéro.
export function stripObservationSuffix(text,suffix){
  if(!suffix)return {base:text,intact:true};
  if(text===suffix)return {base:"",intact:true};
  if(text.endsWith(" "+suffix))return {base:text.slice(0,-suffix.length-1),intact:true};
  return {base:text,intact:false};
}
export function sortObservations(tags){return order.filter(label=>tags.includes(label));}
