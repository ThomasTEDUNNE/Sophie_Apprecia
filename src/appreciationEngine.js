// Moteur rédactionnel déterministe : analyse, règles de priorité, concaténation.
function analyzeAppreciation(moyenne,activity,evaluation,attendance,periods=[],context={}){
  const valid=x=>typeof x==="number"&&Number.isFinite(x)&&x>=0&&x<=20;
  const known=periods.filter(valid);
  const overall=known.length?known[known.length-1]:valid(moyenne)?moyenne:null;
  const e=valid(evaluation)?evaluation:null,a=valid(activity)?activity:null;
  const last=periods.reduce((index,value,i)=>valid(value)?i:index,-1);
  const delta=last>0&&valid(periods[last-1])?periods[last]-periods[last-1]:null;
  const trend=delta!==null&&Math.abs(delta)>=2?(delta>0?"up":"down"):null;
  const level=overall===null?"unknown":overall>=18?"excellent":overall>=16?"veryGood":overall>=14?"good":overall>=12?"satisfactory":overall>=10?"fragile":overall>=8?"insufficient":"difficult";
  const absent=typeof attendance==="number"&&Number.isFinite(attendance)&&attendance<55;
  const incomplete=overall===null||(attendance===0&&e===null&&a===null);
  const gap=e!==null&&a!==null?Math.abs(e-a):null;
  const focus=gap!==null&&gap>=3&&Math.min(e,a)<14?(e<a?"evaluation":"activity"):null;
  // La moyenne officielle et les catégories renseignées peuvent couvrir des périmètres différents.
  const behind=x=>x!==null&&overall!==null&&x<14&&overall-x>=3;
  const ahead=x=>x!==null&&overall!==null&&x>=14&&x-overall>=3;
  const weaker=behind(e)&&behind(a)?"both":behind(e)?"evaluation":behind(a)?"activity":null;
  const stronger=ahead(e)&&ahead(a)?"both":ahead(e)?"evaluation":ahead(a)?"activity":null;
  const single=e!==null&&a===null?"evaluation":a!==null&&e===null?"activity":null;
  const limited=known.length===0&&context.noted===1;
  return {overall,e,a,trend,level,absent,incomplete,focus,single,limited,weaker,stronger};
}
function writeAppreciation(p){
  const labels={excellent:"Excellents résultats",veryGood:"De très bons résultats",good:"De bons résultats",satisfactory:"Des résultats satisfaisants",fragile:"Des résultats encore fragiles",insufficient:"Des résultats insuffisants",difficult:"Des difficultés importantes"};
  if(p.incomplete)return p.absent?"Aucune évaluation réalisée parmi celles dont le statut est renseigné. Le bilan reste incomplet.":"Trop peu de résultats disponibles pour établir un bilan.";
  let opening=labels[p.level]||"Trop peu de résultats disponibles";
  const parts=[];
  // Qualifier les activités à partir de leur niveau réel, sans supposer la nature du travail.
  const activityFinding=p.a===null?null:p.a>=18?"Excellents résultats dans les activités":p.a>=16?"Très bons résultats dans les activités":p.a>=14?"De bons résultats dans les activités":p.a>=12?"Des résultats satisfaisants dans les activités":p.a>=10?"Des résultats fragiles dans les activités":p.a>=8?"Des résultats insuffisants dans les activités":"Des difficultés importantes dans les activités";
  if(p.trend==="up"){
    opening=p.overall<12?"Des progrès encourageants malgré "+opening.charAt(0).toLowerCase()+opening.slice(1):opening+", en progression par rapport à la période précédente";
  }else if(p.trend==="down")opening+=", en baisse par rapport à la période précédente";
  else if(p.single&&p.overall!==null&&Math.abs(p.overall-(p.single==="evaluation"?p.e:p.a))<.01&&p.level!=="difficult")opening+=p.single==="evaluation"?" dans les évaluations":" dans les activités";
  parts.push(opening+".");
  if(p.focus==="evaluation"){
    parts.push(p.a>=14?activityFinding+".":"Les activités sont mieux réussies, mais les acquis restent à consolider.");
    parts.push("Reprendre les notions étudiées pour progresser.");
  }else if(p.focus==="activity"){
    parts.push(p.a<12?activityFinding+".": "Les activités restent en retrait.");
    parts.push("Reprendre les activités réalisées pour consolider les acquis.");
  }else if(p.weaker){
    const domain=p.weaker==="both"?"Les évaluations et les activités":p.weaker==="evaluation"?"Les évaluations":"Les activités";
    parts.push(domain+" sont en retrait.");
    parts.push(p.weaker==="activity"?"Reprendre les activités réalisées pour progresser.":p.weaker==="both"?"Reprendre les notions étudiées et les activités réalisées.":"Reprendre les notions étudiées pour progresser.");
  }else if(p.stronger){
    const domain=p.stronger==="both"?"Les évaluations et les activités renseignées":p.stronger==="evaluation"?"Les évaluations renseignées":"Les activités renseignées";
    parts.push(p.stronger==="activity"?activityFinding+".":domain+" sont mieux réussies.");
    parts.push("Poursuivre la consolidation des acquis.");
  }else if(p.overall>=16&&p.trend!=="down"&&!p.absent&&!p.limited){
    parts.push("Félicitations pour ces résultats, à poursuivre !");
  }else if(p.overall>=14&&p.trend!=="down"){
    parts.push("Il convient de poursuivre dans cette voie.");
  }else if(p.a!==null&&p.a<14&&p.e!==null){
    // Même sans écart significatif, ne pas effacer le constat sur les activités.
    if(p.a<10&&p.overall>=10)parts.push(activityFinding+".");
    parts.push("Reprendre les notions étudiées et les activités réalisées pour progresser.");
  }else if(p.single==="activity"){
    parts.push("La reprise des activités réalisées permettra de consolider les acquis.");
  }else{
    parts.push("Reprendre les notions étudiées pour consolider les acquis.");
  }
  if(p.absent)parts.push("Bilan à nuancer : des évaluations signalées comme absentes.");
  else if(p.limited)parts.push("Bilan à confirmer avec davantage de résultats.");
  // Priorité au bilan et au conseil ; une précision facultative peut être omise si nécessaire.
  if(parts.join(" ").length>300&&parts.length>=4)parts.splice(1,1);
  return parts.join(" ");
}
export function generateAppreciation(moyenne,activity,evaluation,attendance,periods=[],context={}){
  return writeAppreciation(analyzeAppreciation(moyenne,activity,evaluation,attendance,periods,context));
}
export {analyzeAppreciation,writeAppreciation};
