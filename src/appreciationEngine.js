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
// Grammaire fermée : les fragments nominaux et les propositions sont distincts.
const LEVELS=[
  {min:18,label:"Excellents résultats",fragment:"d'excellents résultats",predicate:"sont excellents"},
  {min:16,label:"De très bons résultats",fragment:"de très bons résultats",predicate:"sont très bons"},
  {min:14,label:"De bons résultats",fragment:"de bons résultats",predicate:"sont bons"},
  {min:12,label:"Des résultats satisfaisants",fragment:"des résultats satisfaisants",predicate:"sont satisfaisants"},
  {min:10,label:"Des résultats encore fragiles",fragment:"des résultats fragiles",predicate:"restent fragiles"},
  {min:8,label:"Des résultats insuffisants",fragment:"des résultats insuffisants",predicate:"restent insuffisants"},
  {min:0,label:"Des difficultés importantes",fragment:"des difficultés importantes",predicate:"restent très insuffisants"}
];
const band=n=>n===null?null:LEVELS.find(x=>n>=x.min);
const cap=s=>s[0].toUpperCase()+s.slice(1);
function selectWritingPlan(p){
  if(p.incomplete)return {opening:p.absent?"Aucune évaluation n'a été réalisée parmi celles dont le statut est renseigné. Le bilan ne pourra être complété qu'avec de nouveaux résultats.":"Trop peu de résultats sont disponibles pour apprécier les acquis. Le bilan devra être confirmé avec davantage de résultats.",finding:null,advice:null,qualifier:null};
  const a=band(p.a),e=band(p.e),level=band(p.overall);
  const domain=p.single&&Math.abs(p.overall-(p.single==="evaluation"?p.e:p.a))<.01?(p.single==="evaluation"?" dans les évaluations":" dans les activités"):"";
  let opening="Les résultats"+domain+" "+level.predicate;
  if(p.trend==="up")opening=p.overall<12?opening+", mais les progrès sont encourageants":opening+" et sont en progression";
  else if(p.trend==="down")opening+=" mais sont en baisse";
  let finding=null,advice=null;
  const activity="les résultats dans les activités",evaluation="les résultats en évaluation";
  const clause=(subject,band)=>subject+" "+band.predicate;
  if(p.weaker==="both"){
    finding={text:"les évaluations et les activités sont en retrait",relation:p.overall>=14?"contrast":"separate"};
    advice="both";
  }else if(p.focus==="evaluation"){
    finding={text:clause(activity,a)+", mais "+clause("ceux des évaluations",e),relation:"separate"};
    advice=p.a<12?"both":"notions";
  }else if(p.focus==="activity"){
    finding={text:clause(evaluation,e)+", mais "+clause("ceux des activités",a),relation:"separate"};
    advice=p.e<12?"both":"activity";
  }else if(p.weaker){
    finding={text:p.weaker==="evaluation"?clause(evaluation,e):clause(activity,a),relation:p.overall>=14?"contrast":"separate"};
    advice=p.weaker==="activity"?"activity":"notions";
  }else if(p.stronger){
    finding={text:p.stronger==="both"?"les évaluations et les activités renseignées sont mieux réussies":p.stronger==="activity"?clause(activity,a):clause(evaluation,e),relation:p.overall<12?"contrast":"separate"};
    advice="consolidate";
  }else if(p.overall>=16&&p.trend!=="down"&&!p.absent&&!p.limited)advice="congratulate";
  else if(p.overall>=14&&p.trend!=="down")advice="continue";
  else if(p.a!==null&&p.a<14&&p.e!==null){
    if(p.a<10&&p.overall>=10)finding={text:clause(activity,a),relation:"separate"};
    advice="both";
  }else if(p.single==="activity")advice="activityConsolidate";
  else advice="notionsConsolidate";
  if(!finding&&a&&e&&a.min===e.min&&a.min===level.min&&!p.trend&&p.overall>=14)opening+=" aussi bien dans les évaluations que dans les activités";
  else if(!finding&&a&&e&&p.overall>=14&&p.a>=14&&p.e>=14&&Math.abs(p.a-p.e)>=3)finding={text:p.a>p.e?clause(activity,a):clause(evaluation,e),relation:"separate"};
  if(finding&&!domain&&!p.trend){
    opening="Le bilan "+(p.overall>=18?"est excellent":p.overall>=16?"est très bon":p.overall>=14?"est bon":p.overall>=12?"est satisfaisant":p.overall>=10?"reste fragile":p.overall>=8?"reste insuffisant":"reste très insuffisant");
  }
  return {opening:opening+".",finding,advice,qualifier:p.absent?"Les absences aux évaluations nuancent le bilan.":p.limited?"Le bilan reste à confirmer.":null,trend:p.trend};
}
const ADVICE={
 notions:"Pour progresser davantage, il faut reprendre régulièrement les notions étudiées afin de consolider les acquis.",
 activity:"Pour progresser, il faut reprendre les activités réalisées et revenir sur les difficultés rencontrées.",
 both:"Une reprise régulière des notions étudiées et des activités réalisées permettra de renforcer les acquis et de progresser.",
 consolidate:"Il convient de s'appuyer sur les réussites constatées pour consolider les acquis et améliorer les résultats.",
 congratulate:"Ces résultats méritent des félicitations et il faut poursuivre dans cette voie pour maintenir ce très bon niveau.",
 continue:"Il convient de poursuivre dans cette voie tout en consolidant les acquis afin de maintenir ce niveau de réussite.",
 activityConsolidate:"La reprise régulière des activités réalisées permettra de consolider les acquis et de progresser.",
 notionsConsolidate:"Une reprise régulière des notions étudiées permettra de consolider les acquis et d'améliorer les résultats."
};
const SHORT={
 notions:"Il faut reprendre les notions étudiées pour progresser.",
 activity:"Pour progresser, il faut reprendre les activités réalisées.",
 both:"Il faut reprendre les notions et les activités réalisées pour progresser.",
 consolidate:"Il convient de s'appuyer sur les réussites pour consolider les acquis.",
 congratulate:"Ces résultats méritent des félicitations !",
 continue:"Il convient de poursuivre dans cette voie et de consolider les acquis.",
 activityConsolidate:"La reprise des activités aidera à consolider les acquis.",
 notionsConsolidate:"Il faut reprendre les notions étudiées pour consolider les acquis."
};
function writeAppreciation(p){
 const plan=selectWritingPlan(p);
 if(!plan.advice)return plan.opening;
 let first=plan.opening.replace(/\.$/,"");
 if(plan.finding){
   // Relier le constat général et le domaine concerné dans la même phrase.
   first+=(plan.finding.relation==="contrast"&&!p.trend?", mais ":" ; ")+plan.finding.text;
 }else if(!p.trend&&p.overall>=12&&p.overall<14){
   first=first.replace(/^Les résultats sont satisfaisants$/,"Les résultats sont satisfaisants dans l'ensemble")+", mais certains acquis restent à consolider";
 }else if(!p.trend&&p.overall<12){
   if(p.overall>=10)first+=" et les acquis doivent être consolidés";
   else first+=" sur cette période";
 }else if(!p.trend&&p.overall>=14&&!first.includes("aussi bien")){
   first+=" sur cette période";
 }
 if(plan.qualifier)first+=" ; "+(p.absent?"les absences aux évaluations invitent toutefois à nuancer ce bilan":"ce bilan reste à confirmer avec davantage de résultats");
 let second=ADVICE[plan.advice];
 if(plan.advice==="notionsConsolidate"&&p.overall<10)second="Il est nécessaire de reprendre les notions étudiées de manière approfondie afin de consolider les acquis et de progresser.";
 if(plan.advice==="continue"&&p.overall>=16)second="Il convient de poursuivre dans cette voie afin de maintenir ce très bon niveau de réussite.";
 if(first.length+second.length+2>300)second=SHORT[plan.advice];
 if(first.length+second.length+2>300)first=first.replace("les absences aux évaluations invitent toutefois à nuancer ce bilan","les absences aux évaluations nuancent ce bilan").replace(" avec davantage de résultats","").replace(" sur cette période","");
 return first+". "+second;
}
export function generateAppreciation(moyenne,activity,evaluation,attendance,periods=[],context={}){
  return writeAppreciation(analyzeAppreciation(moyenne,activity,evaluation,attendance,periods,context));
}
export {analyzeAppreciation,writeAppreciation,selectWritingPlan};
