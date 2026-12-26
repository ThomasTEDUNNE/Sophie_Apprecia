// Composition locale des observations explicitement choisies par l'enseignant.
// Pas d'appel réseau ; aucune observation déduite des seules notes.
export const observations=[
  ["Travail sérieux",/sérieu(?:x|se)\b/i],
  ["Travail irrégulier",/régul/i],
  ["Travail personnel insuffisant",/travail personnel/i],
  ["Participation active",/particip/i],
  ["Participation à développer",/particip/i],
  ["Autonomie",/autonom/i],
  ["Concentration à renforcer",/concentr|attenti/i],
  ["Bavardages",/bavard/i],
  ["Comportement à revoir",/comportement|attitude/i],
  ["Progrès observés",/progrès|en progression/i],
  ["Félicitations",/félicit/i]
];
const order=observations.map(([label])=>label);
// Deux précisions contradictoires ne peuvent pas être cochées ensemble.
export const EXCLUSIVE={
  "Travail sérieux":["Travail personnel insuffisant"],"Travail personnel insuffisant":["Travail sérieux"],
  "Participation active":["Participation à développer"],"Participation à développer":["Participation active"]
};
export function sortObservations(tags){return order.filter(label=>tags.includes(label));}
// Précisions réellement présentes dans un texte de l'IA ; les autres seront ajoutées localement.
export function mentionedTags(text,tags){return observations.filter(([label,pattern])=>tags.includes(label)&&pattern.test(text)).map(([label])=>label);}

const LOW=/(?:résultats|bilan|niveau|acquis)[^.!?]*(?:fragile|insuffisant)|difficultés (?:restent|importantes)|manque de résultats|aucune évaluation/i;
const DOWN=/en baisse|baisse des résultats/i;
const PROGRESS=/progrès encourageants|progrès constatés|progrès sont encourageants|en progression/i;
const unmotivated=(base,tags)=>tags.includes("Félicitations")&&(LOW.test(base)||DOWN.test(base))&&!/félicit/i.test(base);
// Les félicitations non motivées restent cochées, mais ne sont ni écrites ni transmises.
export function effectiveTags(base,tags){return unmotivated(base,tags)?tags.filter(t=>t!=="Félicitations"):tags;}

const cap=s=>s[0].toUpperCase()+s.slice(1);
const lower=s=>s[0].toLowerCase()+s.slice(1);
const list=parts=>parts.length<2?(parts[0]||""):parts.slice(0,-1).join(", ")+" et "+parts[parts.length-1];

/** Qualités, points à améliorer (travail puis attitude) sous forme de constat et de conseil. */
function analyzeTags(tags){
  const has=t=>tags.includes(t);
  const serious=has("Travail sérieux"),irregular=has("Travail irrégulier"),lacking=has("Travail personnel insuffisant"),focus=has("Concentration à renforcer");
  const nouns=[serious&&"un travail sérieux",has("Participation active")&&"une participation active",has("Autonomie")&&"une bonne autonomie"].filter(Boolean);
  // « Le travail est sérieux, la participation active et l'autonomie bonne »
  const qualities=[serious&&["le travail","sérieux"],has("Participation active")&&["la participation","active"],has("Autonomie")&&["l'autonomie","bonne"]].filter(Boolean)
    .map(([subject,quality],i)=>subject+(i?" ":" est ")+quality);
  let work="";
  if(serious&&irregular)work=focus?"la régularité et la concentration doivent être renforcées":"la régularité doit être renforcée";
  else if(lacking)work="le travail personnel est insuffisant"+(irregular?" et irrégulier":"")+(focus?(irregular?", et":" et")+" la concentration doit être renforcée":"");
  else if(irregular)work="le travail manque de régularité"+(focus?" et de concentration":"");
  else if(focus)work="la concentration en classe doit être renforcée";
  const workActions=[];
  if(lacking)workActions.push(irregular?"fournissant un travail personnel plus important et plus régulier":"renforçant le travail personnel");
  else if(irregular)workActions.push(focus?"gagnant en régularité et en concentration":"gagnant en régularité");
  if(focus&&(lacking||!irregular))workActions.push("renforçant la concentration");
  const attitudes=[
    has("Participation à développer")&&["la participation","doit","développée","participant davantage"],
    has("Bavardages")&&["les bavardages","doivent","limités","limitant les bavardages"],
    has("Comportement à revoir")&&["le comportement en classe","doit","amélioré","améliorant le comportement en classe"]
  ].filter(Boolean);
  const attitude=also=>list(attitudes.map(([subject,verb,result],i)=>subject+(i?" ":" "+verb+(also?" également":"")+" être ")+result));
  return {nouns,qualities,work,workActions,attitude,attitudeActions:attitudes.map(a=>a[3]),hasAttitude:attitudes.length>0};
}
/** Phrases autonomes décrivant les observations, sans les accrocher au bilan par « et ». */
function describe(tags,base,{skipWork=false,skipAttitude=false}={}){
  const a=analyzeTags(tags),low=LOW.test(base),down=DOWN.test(base);
  const needs=[];
  if(a.work&&!skipWork)needs.push(a.work);
  if(a.hasAttitude&&!skipAttitude)needs.push(a.attitude(needs.length>0));
  const sentences=[];
  if(a.qualities.length&&needs.length){
    // Éviter deux « mais » ou deux « toutefois » à la suite dans le même bulletin.
    const link=!/, mais /.test(base)?", mais ":!/toutefois/i.test(base)?". Toutefois, ":". Cependant, ";
    sentences.push(cap(list(a.qualities))+link+needs.shift()+".");
  }
  else if(a.nouns.length){
    const contrast=PROGRESS.test(base)?" également":(low||down)&&!/toutefois/i.test(base)?" toutefois":"";
    sentences.push(a.nouns.length===1&&a.nouns[0]==="une participation active"?"La participation active en classe est"+contrast+" appréciée.":cap(list(a.nouns))+(a.nouns.length>1?" sont":" est")+contrast+" à souligner.");
  }
  sentences.push(...needs.map(n=>cap(n)+"."));
  if(tags.includes("Progrès observés")&&!PROGRESS.test(base))
    sentences.push("Des progrès encourageants sont "+(sentences.length&&!needs.length&&!a.work&&!a.hasAttitude?"également ":(low||down||sentences.length)&&!/toutefois/i.test(base+sentences.join(" "))?"toutefois ":"")+"à noter.");
  return sentences.join(" ");
}
// Modèle local connu : bilan, observations, puis conseil adapté aux points à améliorer.
function composeLocal(base,tags){
  const sentences=base.match(/[^.!?]+[.!?]/g)?.map(s=>s.trim());
  if(!sentences||sentences.length<2||sentences.join(" ")!==base)return null;
  let advice=sentences.pop(),opening=sentences.join(" ");
  const a=analyzeTags(tags),needs=Boolean(a.work)||a.hasAttitude;
  const praise=/félicitations/i.test(advice),recover=/niveau précédent/.test(advice);
  const continuing=/poursuivre|continuer|maintenir/i.test(advice)&&!praise;
  const congratulate=tags.includes("Félicitations")&&!/félicit/i.test(base);
  opening=opening.replace(", même si une marge de progression demeure","");
  if(needs)opening=opening.replace(/ et doi(?:ven)?t être améliorée?s?(?=\.)/,"");
  let options={};
  const motive="Félicitations pour "+(/résultats/.test(opening)?"ce bilan":"ces résultats")+".";
  if(needs&&(praise||continuing||recover)){
    const actions=a.work?a.workActions:a.attitudeActions;
    options=a.work?{skipWork:true}:{skipAttitude:true};
    // « Poursuivre ainsi » ne doit pas sembler approuver le comportement ou le manque de travail.
    const keep=(a.work&&a.hasAttitude)||tags.includes("Comportement à revoir")||tags.includes("Travail personnel insuffisant");
    advice=(recover?"Il faut retrouver le niveau précédent en ":keep?"Il faut maintenir ce niveau tout en ":"Il faut poursuivre ainsi tout en ")+actions.join(" et en ")+".";
    if(praise||congratulate)opening+=" "+motive;
  }else if(congratulate){
    if(continuing)advice="Félicitations, "+lower(advice);
    else opening+=" "+motive;
  }
  let text=[opening,describe(tags,base,options),advice].filter(Boolean).join(" ");
  // En cas de cumul exceptionnel, alléger le modèle local sans perdre d'observation.
  if(text.length>500)text=text.replace(" par rapport à la période précédente","").replace(" et revenir sur les difficultés rencontrées","").replace("de surmonter les difficultés et de progresser","de progresser").replace("Les absences aux évaluations ne permettent toutefois pas un bilan complet","Les absences aux évaluations nuancent ce bilan");
  if(text.length>500)text=text.replace("Des progrès encourageants sont","Des progrès sont");
  if(text.length>500&&!praise&&!continuing&&!recover){
    const notions=/notions|révisions/.test(advice),activities=/activité/.test(advice);
    if(notions||activities)text=text.replace(advice,"Il faut reprendre "+[notions&&"les notions",activities&&"les activités"].filter(Boolean).join(" et ")+".");
  }
  return {base,text,spans:[],compacted:true};
}
// Texte libre ou IA : conserver chaque mot et insérer les observations avant la phrase finale.
function insertObservations(base,tags){
  let text=base;const spans=[];
  const body=describe(tags,base);
  if(body){
    const starts=[...base.matchAll(/[.!?] +(?=\S)/g)].map(m=>m.index+m[0].length);
    const at=starts.length?starts[starts.length-1]:null;
    const insert=at===null?(text.trim()?" ":"")+body:body+" ";
    text=at===null?text+insert:base.slice(0,at)+insert+base.slice(at);
    spans.push(insert);
  }
  if(tags.includes("Félicitations")&&!/félicit/i.test(base)){
    const insert=(text.trim()?" ":"")+"Félicitations !";
    text+=insert;spans.push(insert);
  }
  return {base,text,spans};
}
/** reference : bilan du moteur de règles, pour juger le niveau même si le texte vient de l'IA. */
export function composeObservationPlan(base,tags,local=false,reference=base){
  const original=String(base||""),warnings=[];
  let selected=sortObservations(tags);
  if(unmotivated(original,selected)||(unmotivated(reference,selected)&&!/félicit/i.test(original))){
    selected=selected.filter(t=>t!=="Félicitations");
    warnings.push("Précisez le motif des félicitations dans le texte : les résultats sont fragiles, insuffisants, en baisse ou le bilan est incomplet. Le bouton reste sélectionné.");
  }
  if(tags.includes("Progrès observés")&&(DOWN.test(original)||DOWN.test(reference)))warnings.push("Les notes sont en baisse : précisez la nature des progrès observés si nécessaire.");
  const plan=!selected.length?{base:original,text:original,spans:[]}:(local&&composeLocal(original,selected))||insertObservations(original,selected);
  return {...plan,warning:warnings.join(" ")};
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
