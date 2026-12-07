import {periodName} from "./schoolPeriod";
// Moteur rédactionnel déterministe : analyse, règles de priorité, concaténation.
function analyzeAppreciation(moyenne,activity,evaluation,attendance,periods=[],context={}){
  const valid=x=>typeof x==="number"&&Number.isFinite(x)&&x>=0&&x<=20;
  const known=periods.filter(valid);
  const period=context.period;
  const overall=period?.current?(valid(periods[period.current-1])?periods[period.current-1]:valid(moyenne)?moyenne:null):known.length?known[known.length-1]:valid(moyenne)?moyenne:null;
  const e=valid(evaluation)?evaluation:null,a=valid(activity)?activity:null;
  const last=period?.current?period.current-1:periods.reduce((index,value,i)=>valid(value)?i:index,-1);
  const delta=last>0&&valid(periods[last-1])&&valid(overall)?overall-periods[last-1]:null;
  const trend=delta!==null&&Math.abs(delta)>=2?(delta>0?"up":"down"):null;
  const stable=Boolean(period?.current>1&&delta!==null&&Math.abs(delta)<2);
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
  const limited=(period?.current?!valid(periods[last]):known.length===0)&&context.noted===1;
  // Repère rédactionnel, non une moyenne annuelle officielle.
  const history=period?.final?[...periods.slice(0,last),overall]:[];
  const annual=period?.final&&!incomplete&&!limited&&!absent&&history.length===period.current&&history.every(valid)?{
    values:history,delta:overall-history[0],mean:history.reduce((s,n)=>s+n,0)/history.length
  }:null;
  return {overall,e,a,trend,level,absent,incomplete,focus,single,limited,weaker,stronger,period,annual,stable};
}
// Les notes déterminent le bilan et le conseil, pas un inventaire des moyennes.
const OPENINGS={
 excellent:"Les résultats sont excellents",
 veryGood:"Les résultats sont très bons",
 good:"Les résultats sont bons",
 satisfactory:"Les résultats sont satisfaisants dans l'ensemble",
 fragile:"Les résultats restent fragiles",
 insufficient:"Les résultats restent insuffisants",
 difficult:"Les résultats sont très insuffisants"
};
const BILANS={excellent:"Le bilan est excellent",veryGood:"Le bilan est très bon",good:"Le bilan est bon",satisfactory:"Le bilan est satisfaisant",fragile:"Le bilan reste fragile",insufficient:"Le bilan reste insuffisant",difficult:"Les difficultés restent importantes"};
const ADVICE={
 notions:"Une reprise des notions étudiées permettra de progresser.",
 activity:"Pour progresser, il faut reprendre les activités réalisées et revenir sur les difficultés rencontrées.",
 both:"Une reprise des notions étudiées et des activités réalisées permettra de progresser.",
 consolidate:"Il faut s'appuyer sur ces réussites pour progresser.",
 congratulate:"Félicitations, il faut poursuivre ainsi !",
 recover:"Il faut retrouver le niveau précédent.",
 continue:"Il convient de poursuivre dans cette voie.",
 activityConsolidate:"La reprise des activités réalisées permettra de progresser.",
 notionsConsolidate:"Une reprise des notions étudiées permettra de progresser."
};
const SHORT={notions:"Il faut reprendre les notions étudiées pour progresser.",activity:"Pour progresser, il faut reprendre les activités réalisées.",both:"Il faut reprendre les notions étudiées et les activités réalisées.",consolidate:"Il faut s'appuyer sur les réussites pour progresser.",congratulate:"Félicitations !",recover:"Il faut retrouver le niveau précédent.",continue:"Il convient de poursuivre dans cette voie.",activityConsolidate:"La reprise des activités aidera à progresser.",notionsConsolidate:"Il faut reprendre les notions étudiées pour progresser."};
function selectWritingPlan(p){
 if(p.incomplete)return {opening:p.absent?"Aucune évaluation n’a été réalisée parmi celles dont le statut est renseigné. Il faudra attendre de nouveaux résultats.":"Le manque de résultats ne permet pas d’établir un bilan complet. Il faudra attendre de nouveaux résultats.",advice:null,qualifier:null};
 let opening=OPENINGS[p.level],finding=null,advice=null;
 if(p.weaker==="both"){finding="both";advice="both";}
 else if(p.focus==="evaluation"){finding=p.a>=14?"activityStrong":p.a<12?"both":"notions";advice=p.a<12?"both":"notions";}
 else if(p.focus==="activity"){finding=p.e<12?"both":"activity";advice=p.e<12?"both":"activity";}
 else if(p.weaker){finding=p.weaker==="activity"?"activity":"notions";advice=p.weaker==="activity"?"activity":"notions";}
 else if(p.stronger){finding=p.stronger==="activity"?"activityStrong":p.stronger==="evaluation"?"evaluationStrong":"bothStrong";advice="consolidate";}
 else if(p.overall>=18&&p.trend!=="down"&&!p.absent&&!p.limited)advice="congratulate";
 else if(p.overall>=14)advice=p.trend==="down"?"recover":"continue";
 else if(p.a!==null&&p.a<14&&p.e!==null){if(p.a<10&&p.overall>=10)finding="activity";advice="both";}
 else if(p.single==="activity")advice="activityConsolidate";
 else advice="notionsConsolidate";
 if(!finding&&p.a!==null&&p.e!==null&&p.overall>=14&&p.a>=14&&p.e>=14&&Math.abs(p.a-p.e)>=3)finding=p.a>p.e?"activityStrong":"evaluationStrong";
 if(finding){
   opening=BILANS[p.level];
   const wording={
     activity:"mais il ne faut pas négliger les activités",
     notions:"mais des progrès restent possibles",
     both:p.overall<12?"et concernent l'ensemble des acquis":"mais des progrès restent nécessaires dans l'ensemble",
     activityStrong:p.overall<12?"malgré de bons résultats dans les activités":"avec de bons résultats dans les activités",
     evaluationStrong:p.overall<12?"malgré de bons résultats dans les évaluations":"avec de bons résultats dans les évaluations",
     bothStrong:p.overall<12?"malgré des réussites dans les évaluations et les activités":"avec des réussites dans les évaluations et les activités"
   };
   if(finding==="both"&&p.overall<12)opening=OPENINGS[p.level];
   else opening+=", "+wording[finding];
 }else if(!p.trend&&p.level==="satisfactory")opening+=", même si une marge de progression demeure";
 else if(!p.trend&&p.level==="fragile")opening+=" et doivent être améliorés";
 if(p.trend==="up")opening+=finding?", avec une évolution encourageante":p.overall<12?", mais les progrès sont encourageants":", en progression par rapport à la période précédente";
 else if(p.trend==="down")opening+=finding?", malgré une baisse des résultats":", en baisse par rapport à la période précédente";
 else if(p.stable&&!p.period?.final)opening+=finding?", avec des résultats globalement stables":", globalement stables par rapport à la période précédente";
 const qualifier=p.absent?"les absences aux évaluations ne permettent pas un bilan complet":p.limited?"ce bilan reste à confirmer":null;
 return {opening,advice,qualifier,finding};
}
function writeAppreciation(p){
 const plan=selectWritingPlan(p);
 if(!plan.advice)return plan.opening;
 let first=plan.opening;
 let second=ADVICE[plan.advice];
 const domain=({notions:"les notions étudiées",notionsConsolidate:"les notions étudiées",activity:"les activités réalisées",activityConsolidate:"les activités réalisées",both:"les notions étudiées et les activités réalisées"})[plan.advice];
 if(domain&&p.overall<8)second="Une reprise approfondie des "+domain.replace(/^les /,"").replace(" et les "," et des ")+" est nécessaire pour progresser.";
 else if(domain&&p.overall<10)second="Il est nécessaire de reprendre "+domain+" pour progresser.";
 else if(domain&&p.overall<12)second="Il faut reprendre "+domain+" pour améliorer les résultats.";
 else if(plan.advice==="continue"&&p.overall>=16)second="Il faut poursuivre dans cette dynamique.";
 if(plan.qualifier)first+=(first.includes(", mais ")?" et ":", mais ")+plan.qualifier;
 // Garder les constats et préférer un conseil court uniquement en cas de cumul.
 if(first.length+second.length+2>300)second=SHORT[plan.advice];
 if(first.length+second.length+2>300)first=first.replace(" par rapport à la période précédente","").replace("les absences aux évaluations ne permettent pas un bilan complet","les absences nuancent le bilan");
 return first+". "+second;
}
const annualLevel=n=>n>=18?"excellente":n>=16?"très bonne":n>=14?"bonne":n>=12?"satisfaisante":n>=10?"fragile":n>=8?"insuffisante":"très insuffisante";
const recentLevel={excellent:"excellents",veryGood:"très bons",good:"bons",satisfactory:"satisfaisants",fragile:"fragiles",insufficient:"insuffisants",difficult:"très insuffisants"};
const closingAdvice={
 notions:"Il faudra reprendre les notions étudiées l’année prochaine.",
 notionsConsolidate:"Il faudra reprendre les notions étudiées l’année prochaine.",
 activity:"Il faudra reprendre les activités réalisées l’année prochaine.",
 activityConsolidate:"Il faudra reprendre les activités réalisées l’année prochaine.",
 both:"Il faudra reprendre les notions étudiées et les activités réalisées l’année prochaine.",
 consolidate:"Il faudra s’appuyer sur ces réussites l’année prochaine.",
 congratulate:"Félicitations pour ces résultats ! Il faudra poursuivre ainsi l’année prochaine.",
 recover:"Il faudra retrouver une dynamique positive l’année prochaine.",
 continue:"Il faudra poursuivre dans cette voie l’année prochaine."
};
function writeFinal(p){
  if(p.incomplete)return p.absent?"Aucune évaluation n’a été réalisée parmi celles dont le statut est renseigné.":"Le manque de résultats ne permet pas d’établir un bilan complet.";
  const plan=selectWritingPlan(p), level=recentLevel[p.level];
  let first;
  if(p.annual){
    const {values,mean,delta}=p.annual;
    const desc=annualLevel(mean), firstValue=values[0], mid=values[1];
    const year=desc==="très bonne"?"Une très bonne année":desc==="bonne"?"Une bonne année":desc==="excellente"?"Une excellente année":"Une année "+desc;
    const up=delta>=2,down=delta<=-2;
    const rebound=values.length===3&&mid-firstValue<=-2&&p.overall-mid>=2;
    const reversal=values.length===3&&mid-firstValue>=2&&p.overall-mid<=-2;
    const regular=Math.max(...values)-Math.min(...values)<2;
    const annualContrast=annualLevel(p.overall)!==desc;
    if(reversal&&up)first=year+", marquée par une progression malgré un recul au dernier trimestre";
    else if(rebound&&down)first=year+", avec une baisse d’ensemble malgré un rebond au dernier trimestre";
    else if(reversal||rebound)first=year+" mais irrégulière, "+(reversal?"avec un recul au dernier trimestre":"avec un regain au dernier trimestre");
    else if(up)first=year+", marquée par une progression des résultats";
    else if(down)first=year+", marquée par une baisse des résultats";
    else if(regular)first=year+", avec des résultats réguliers";
    else first=year+", avec des résultats fluctuants";
    if(annualContrast)first=up&&!reversal?first.replace("progression des résultats","progression qui aboutit à de "+level+" résultats en fin d’année"):first+". Les résultats sont "+level+" en cette fin d’année";
  }else{
    first="Les résultats sont "+level+" pour "+periodName(p.period);
    if(p.trend==="up")first+=", en progression par rapport à la période précédente";
    else if(p.trend==="down")first+=", en baisse par rapport à la période précédente";
    else if(p.stable)first+=", globalement stables par rapport à la période précédente";
  }
  const findings={
    activity:"Les activités restent en retrait.",
    notions:"Des difficultés subsistent dans les évaluations.",
    both:"Des difficultés subsistent dans les évaluations et les activités.",
    activityStrong:"Les résultats dans les activités sont à souligner.",
    evaluationStrong:"Les résultats dans les évaluations sont à souligner.",
    bothStrong:"Des réussites dans les évaluations et les activités sont à souligner."
  };
  const details=[first+"."];
  if(plan.finding)details.push(findings[plan.finding]);
  if(p.absent)details.push("Les absences aux évaluations nuancent le bilan.");
  else if(p.limited)details.push("Le peu de résultats invite à nuancer ce bilan.");
  if(p.period.continues){
    let advice=closingAdvice[plan.advice];
    if(plan.advice==="congratulate"&&(p.annual&&p.annual.mean<16))advice="Il faudra poursuivre dans cette dynamique l’année prochaine.";
    if(advice)details.push(advice);
  }else if(plan.advice==="congratulate"&&(!p.annual||p.annual.mean>=16))details.push("Félicitations pour ces résultats !");
  return details.join(" ");
}
export function generateAppreciation(moyenne,activity,evaluation,attendance,periods=[],context={}){
  const p=analyzeAppreciation(moyenne,activity,evaluation,attendance,periods,context);
  return p.period?.final?writeFinal(p):writeAppreciation(p);
}
export {analyzeAppreciation,writeAppreciation,selectWritingPlan};
