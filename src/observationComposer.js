// Composition locale des observations explicitement choisies par l'enseignant.
// Pas d'appel réseau ; aucune observation déduite des seules notes.
export const observations=[
  ["Travail sérieux","Le sérieux dans le travail est à souligner."],
  ["Travail irrégulier","Le travail gagnerait à être plus régulier."],
  ["Participation active","La participation en classe est appréciée."],
  ["Autonomie","Une bonne autonomie est à souligner."],
  ["Concentration à renforcer","Il faut être plus attentif en classe."],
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
  if(selected.has("Concentration à renforcer"))needs.push(needs.length?"Il faut également être plus attentif en classe.":"Une meilleure concentration est nécessaire.");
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
    .replace(/les absences aux évaluations ne permettent pas un bilan complet/g,"les absences aux évaluations nuancent le bilan")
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
// Réécriture uniquement des modèles locaux connus, jamais du texte libre ou IA.
function integrateLocal(base,tags){
  const match=base.match(/^([^.!?]+)\. ([^.!?]+)[.!?]$/);
  if(!match||!tags.length)return null;
  let [,first,advice]=match;
  const has=x=>tags.includes(x);
  const list=parts=>parts.length<2?(parts[0]||""):parts.slice(0,-1).join(", ")+" et "+parts[parts.length-1];
  const positives=[];
  if(has("Travail sérieux"))positives.push("le travail est sérieux");
  if(has("Participation active"))positives.push("la participation en classe est appréciée");
  if(has("Autonomie"))positives.push("l'autonomie est bonne");
  const needs=[],actions=[];
  if(has("Travail irrégulier")){
    needs.push(has("Travail sérieux")?"le travail doit être plus régulier":"le travail manque de régularité");
    actions.push(["gagner en régularité","gagnant en régularité"]);
  }
  if(has("Concentration à renforcer")){
    needs.push("une meilleure attention en classe est nécessaire");
    actions.push(["être plus attentif","étant plus attentif"]);
  }
  if(has("Bavardages")&&has("Comportement à revoir")){
    needs.push("le comportement doit être amélioré, notamment en limitant les bavardages");
    actions.push(["améliorer son comportement en limitant les bavardages","améliorant son comportement et en limitant les bavardages"]);
  }else if(has("Bavardages")){
    needs.push("les bavardages doivent être limités");
    actions.push(["limiter les bavardages","limitant les bavardages"]);
  }else if(has("Comportement à revoir")){
    needs.push("le comportement doit être amélioré");
    actions.push(["améliorer son comportement","améliorant son comportement"]);
  }
  const praise=/^(?:Félicitations|Ces résultats méritent des félicitations)/i.test(advice);
  const continuing=/^(?:Il convient de poursuivre|Il faut poursuivre|Il est souhaitable de poursuivre)/.test(advice);
  const recover=/^Il faut (?:chercher à )?retrouver le niveau/.test(advice);
  const resume=/^(?:Une reprise |La reprise )/.test(advice);
  const imperative=/^(?:Pour progresser, il faut reprendre |Il faut reprendre |Il est nécessaire de reprendre )/.test(advice);
  const success=/^Il faut s'appuyer sur (?:ces|les) réussites pour progresser$/.test(advice);
  if(!praise&&!continuing&&!recover&&!resume&&!imperative&&!success)return null;
  // Le conseil de reprise exprime déjà la marge de progression. En présence
  // d'observations, éviter de rattacher celles-ci à la subordonnée « même si ».
  if(positives.length||needs.length)first=first.replace(", même si une marge de progression demeure","");
  const add=parts=>{if(parts.length)first+=" et "+list(parts);};
  add(positives);
  if(has("Progrès observés")&&!/progrès sont encourageants|en progression|progrès constatés|évolution encourageante/.test(first))add(["les progrès observés sont encourageants"]);
  const explicitPraise=has("Félicitations")&&!praise;
  if(needs.length&&(praise||continuing)){
    // Conserver l'encouragement scolaire sans donner à penser que le comportement est satisfaisant.
    advice=(praise||explicitPraise?"Félicitations pour ces résultats, mais il faut poursuivre ainsi":"Il faut poursuivre ainsi")+" tout en "+actions.map(a=>a[1]).join(" et en ");
  }else{
    if(needs.length)first+=(positives.length&&!first.includes(", mais ")?", mais ":" et ")+list(needs);
    if(explicitPraise)advice="Félicitations, "+advice[0].toLowerCase()+advice.slice(1);
  }
  const text=first+". "+advice+(praise&&!needs.length?"!":".");
  return {base,text,spans:[],compacted:true};
}
// Les sélections ambiguës sont conservées dans l'interface, mais les félicitations
// non motivées ne sont pas ajoutées au bulletin avant précision de l'enseignant.
export function composeObservationPlan(base,tags,allowBaseCompaction=false,period){
  const original=String(base||"");
  let selected=tags;
  const warnings=[];
  const low=/résultats (?:sont très insuffisants|restent (?:insuffisants|fragiles))|bilan reste (?:insuffisant|fragile)|difficultés (?:restent|importantes)|manque de résultats|aucune évaluation|année (?:fragile|insuffisante|très insuffisante)|résultats (?:fragiles|insuffisants|très insuffisants)/i.test(original);
  const down=/en baisse|baisse des résultats|baisse d’ensemble|recul au dernier trimestre/i.test(original);
  if(tags.includes("Félicitations")&&(low||down)&&!/félicitations/i.test(original)){
    selected=selected.filter(t=>t!=="Félicitations");
    warnings.push("Précisez le motif des félicitations dans le texte : les résultats sont fragiles, insuffisants, en baisse ou le bilan est incomplet. Le bouton reste sélectionné.");
  }
  if(tags.includes("Progrès observés")&&down)warnings.push("Les notes sont en baisse : précisez la nature des progrès observés si nécessaire.");
  if(period?.final){
    const has=t=>selected.includes(t);
    const list=parts=>parts.length<2?(parts[0]||""):parts.slice(0,-1).join(", ")+" et "+parts[parts.length-1];
    const qualities=[],issues=[];
    if(has("Travail sérieux")&&has("Travail irrégulier"))issues.push("un travail sérieux mais irrégulier");
    else if(has("Travail sérieux"))qualities.push("le sérieux du travail");
    else if(has("Travail irrégulier"))issues.push("un travail irrégulier");
    if(has("Participation active"))qualities.push("la participation active");
    if(has("Autonomie"))qualities.push("la bonne autonomie");
    if(has("Concentration à renforcer"))issues.push("un manque d’attention en classe");
    if(has("Bavardages")&&has("Comportement à revoir"))issues.push("des bavardages et un comportement parfois inadapté");
    else if(has("Bavardages"))issues.push("des bavardages en classe");
    else if(has("Comportement à revoir"))issues.push("un comportement parfois inadapté");
    const cap=s=>s[0].toUpperCase()+s.slice(1);
    const parts=[];
    if(qualities.length)parts.push(cap(list(qualities))+(qualities.length===1?" est à souligner.":" sont à souligner."));
    if(issues.length)parts.push((qualities.length?"Toutefois, le":"Le")+" bilan est nuancé par "+list(issues)+".");
    if(has("Progrès observés")&&!/progrès|progressé|progression/i.test(original))parts.push("Les progrès observés sont encourageants.");
    if(has("Félicitations")&&!/félicitations/i.test(original))parts.push("Félicitations !");
    if(!parts.length)return {base:original,text:original,spans:[],warning:warnings.join(" ")};
    const sentences=[...original.matchAll(/[^.!?]+[.!?]+(?:\s+|$)/g)];
    const boundary=sentences.find(s=>/^(?:Il faudra|Félicitations)/i.test(s[0].trim()))?.index;
    const at=boundary===undefined?original.length:boundary;
    const insert=(at===original.length&&original?" ":"")+parts.join(" ")+(at<original.length?" ":"");
    const text=original.slice(0,at)+insert+original.slice(at);
    if(text.length<=500)return {base:original,text,spans:[insert],warning:warnings.join(" ")};
    // Conserver toutes les observations, sans tronquer le bilan ou le conseil.
    const shortQualities=[];
    if(has("Travail sérieux")&&!has("Travail irrégulier"))shortQualities.push("travail sérieux");
    if(has("Participation active"))shortQualities.push("participation active");
    if(has("Autonomie"))shortQualities.push("autonomie");
    const shortIssues=[];
    if(has("Travail irrégulier"))shortIssues.push(has("Travail sérieux")?"travail sérieux mais irrégulier":"travail irrégulier");
    if(has("Concentration à renforcer"))shortIssues.push("attention inégale");
    if(has("Bavardages"))shortIssues.push("bavardages");
    if(has("Comportement à revoir"))shortIssues.push("attitude parfois inadaptée");
    const compact=[];
    if(shortQualities.length)compact.push(cap(list(shortQualities))+".");
    if(shortIssues.length)compact.push(cap(list(shortIssues))+".");
    if(has("Progrès observés")&&!/progrès|progressé|progression/i.test(original))compact.push("Progrès à saluer.");
    if(has("Félicitations")&&!/félicitations/i.test(original))compact.push("Félicitations !");
    const addition=(at===original.length&&original?" ":"")+compact.join(" ")+(at<original.length?" ":"");
    const compactText=original.slice(0,at)+addition+original.slice(at);
    if(compactText.length<=500)return {base:original,text:compactText,spans:[addition],warning:warnings.join(" ")};
    // Dernier niveau : uniquement des raccourcis rédactionnels connus.
    const short=compactText.replace(/marquée par une progression encourageante qui aboutit à/g,"avec une progression vers")
      .replace(/marquée par une progression qui aboutit à/g,"avec une progression vers")
      .replace(/en cette fin d’année/g,"en fin d’année")
      .replace(/Les absences aux évaluations nuancent le bilan\./g,"Bilan nuancé par les absences.")
      .replace(/Il sera nécessaire de reprendre/g,"Il faudra reprendre")
      .replace(/Des difficultés subsistent dans les évaluations et les activités\./g,"Évaluations et activités restent en retrait.");
    return {base:original,text:short,spans:[],compacted:true,warning:warnings.join(" ")};
  }
  const finish=plan=>({...plan,warning:warnings.join(" ")});
  const integrated=allowBaseCompaction?integrateLocal(original,selected):null;
  if(integrated&&integrated.text.length<=500)return finish(integrated);
  const normal=buildObservationPlan(original,selected);
  if(normal.text.length<=300)return finish(normal);
  const compact=buildObservationPlan(original,selected,true);
  if(compact.text.length<=300)return finish(compact);
  if(normal.text.length<=500)return finish(normal);
  if(compact.text.length<=500||!allowBaseCompaction)return finish(compact);
  const short=compactGeneratedBase(original);
  if(short===original)return finish(compact);
  const shortened=buildObservationPlan(short,selected,true);
  return finish({...shortened,base:original,compacted:true});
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
