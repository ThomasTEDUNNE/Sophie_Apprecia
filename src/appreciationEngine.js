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
// Les notes déterminent le bilan et le conseil, pas un inventaire des moyennes.
const OPENINGS={
 excellent:"Les résultats sont excellents sur cette période",
 veryGood:"Les résultats sont très bons dans l'ensemble",
 good:"Les résultats sont bons dans l'ensemble",
 satisfactory:"Les résultats sont satisfaisants dans l'ensemble",
 fragile:"Les résultats restent fragiles",
 insufficient:"Les résultats restent insuffisants sur cette période",
 difficult:"Les résultats témoignent de difficultés importantes"
};
const BILANS={excellent:"Le bilan est excellent",veryGood:"Le bilan est très bon",good:"Le bilan est bon",satisfactory:"Le bilan est satisfaisant",fragile:"Le bilan reste fragile",insufficient:"Le bilan reste insuffisant",difficult:"Les difficultés restent importantes"};
const ADVICE={
 notions:"Une reprise des notions étudiées permettra de consolider les acquis et d'améliorer les résultats.",
 activity:"Pour progresser, il faut reprendre les activités réalisées et revenir sur les difficultés rencontrées.",
 both:"Une reprise des notions étudiées et des activités réalisées permettra de consolider les acquis et de progresser.",
 consolidate:"Il faut s'appuyer sur les réussites constatées pour consolider les acquis et progresser.",
 congratulate:"Ces résultats méritent des félicitations et il faut poursuivre dans cette voie.",
 continue:"Il convient de poursuivre dans cette voie et de consolider les acquis.",
 activityConsolidate:"La reprise des activités réalisées permettra de consolider les acquis et de progresser.",
 notionsConsolidate:"Une reprise des notions étudiées permettra de consolider les acquis et d'améliorer les résultats."
};
const SHORT={notions:"Il faut reprendre les notions étudiées pour progresser.",activity:"Pour progresser, il faut reprendre les activités réalisées.",both:"Il faut reprendre les notions étudiées et les activités réalisées.",consolidate:"Il faut s'appuyer sur les réussites pour progresser.",congratulate:"Ces résultats méritent des félicitations !",continue:"Il convient de poursuivre dans cette voie.",activityConsolidate:"La reprise des activités aidera à progresser.",notionsConsolidate:"Il faut reprendre les notions étudiées pour consolider les acquis."};
function selectWritingPlan(p){
 if(p.incomplete)return {opening:p.absent?"Aucune évaluation n'a été réalisée parmi celles dont le statut est renseigné. Le bilan ne pourra être complété qu'avec de nouveaux résultats.":"Trop peu de résultats sont disponibles pour apprécier les acquis. Le bilan devra être confirmé avec davantage de résultats.",advice:null,qualifier:null};
 let opening=OPENINGS[p.level],finding=null,advice=null;
 if(p.weaker==="both"){finding="both";advice="both";}
 else if(p.focus==="evaluation"){finding=p.a>=14?"activityStrong":p.a<12?"both":"notions";advice=p.a<12?"both":"notions";}
 else if(p.focus==="activity"){finding=p.e<12?"both":"activity";advice=p.e<12?"both":"activity";}
 else if(p.weaker){finding=p.weaker==="activity"?"activity":"notions";advice=p.weaker==="activity"?"activity":"notions";}
 else if(p.stronger){finding=p.stronger==="activity"?"activityStrong":p.stronger==="evaluation"?"evaluationStrong":"bothStrong";advice="consolidate";}
 else if(p.overall>=16&&p.trend!=="down"&&!p.absent&&!p.limited)advice="congratulate";
 else if(p.overall>=14&&p.trend!=="down")advice="continue";
 else if(p.a!==null&&p.a<14&&p.e!==null){if(p.a<10&&p.overall>=10)finding="activity";advice="both";}
 else if(p.single==="activity")advice="activityConsolidate";
 else advice="notionsConsolidate";
 if(!finding&&p.a!==null&&p.e!==null&&p.overall>=14&&p.a>=14&&p.e>=14&&Math.abs(p.a-p.e)>=3)finding=p.a>p.e?"activityStrong":"evaluationStrong";
 if(finding){
   opening=BILANS[p.level];
   const wording={
     activity:"mais il ne faut pas négliger les activités",
     notions:"mais certains acquis restent à consolider",
     both:p.overall<12?"et concernent l'ensemble des acquis":"mais les acquis restent à consolider dans l'ensemble",
     activityStrong:p.overall<12?"malgré de meilleures réussites dans les activités":"avec de belles réussites dans les activités",
     evaluationStrong:p.overall<12?"malgré de meilleures réussites dans les évaluations":"avec de belles réussites dans les évaluations",
     bothStrong:p.overall<12?"malgré des réussites dans les évaluations et les activités":"avec des réussites dans les évaluations et les activités"
   };
   if(finding==="both"&&p.overall<12)opening=OPENINGS[p.level];
   else opening+=", "+wording[finding];
 }else if(!p.trend&&p.level==="satisfactory")opening+=", même si une marge de progression demeure";
 else if(!p.trend&&p.level==="fragile")opening+=", mais une amélioration reste possible";
 if(p.trend==="up")opening+=finding?" ; les progrès sont encourageants":p.overall<12?", mais les progrès sont encourageants":", en progression par rapport à la période précédente";
 else if(p.trend==="down")opening+=finding?" ; les résultats sont en baisse":", en baisse par rapport à la période précédente";
 const qualifier=p.absent?"les absences aux évaluations invitent à nuancer ce bilan":p.limited?"ce bilan reste à confirmer":null;
 return {opening,advice,qualifier,finding};
}
function writeAppreciation(p){
 const plan=selectWritingPlan(p);
 if(!plan.advice)return plan.opening;
 let first=plan.opening;
 let second=ADVICE[plan.advice];
 if(plan.advice==="notionsConsolidate"&&p.overall<10)second="Il est nécessaire de reprendre les notions étudiées afin de consolider les acquis et de progresser.";
 if(plan.qualifier)first+=" ; "+plan.qualifier;
 // Garder les constats et préférer un conseil court uniquement en cas de cumul.
 if(first.length+second.length+2>260)second=SHORT[plan.advice];
 if(first.length+second.length+2>260)first=first.replace(" par rapport à la période précédente","").replace("les absences aux évaluations invitent à nuancer ce bilan","les absences aux évaluations nuancent le bilan");
 return first+". "+second;
}
export function generateAppreciation(moyenne,activity,evaluation,attendance,periods=[],context={}){
  return writeAppreciation(analyzeAppreciation(moyenne,activity,evaluation,attendance,periods,context));
}
export {analyzeAppreciation,writeAppreciation,selectWritingPlan};
