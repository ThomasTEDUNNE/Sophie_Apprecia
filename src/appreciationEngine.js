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
// La première formulation de chaque liste est la référence ; les suivantes évitent
// de répéter le même texte pour des élèves de même profil.
const LEVELS={
 excellent:["excellent","excellents","D'excellents résultats ont été obtenus"],
 veryGood:["très bon","très bons","De très bons résultats ont été obtenus"],
 good:["bon","bons","De bons résultats ont été obtenus"],
 satisfactory:["satisfaisant","satisfaisants","Des résultats satisfaisants ont été obtenus"],
 fragile:["fragile","fragiles","Les acquis restent fragiles"],
 insufficient:["insuffisant","insuffisants","Les acquis restent insuffisants"],
 difficult:["très insuffisant","très insuffisants","Les acquis sont très insuffisants"]
};
const LOW=new Set(["fragile","insufficient","difficult"]);
const verb=(level,plural)=>LOW.has(level)&&level!=="difficult"?(plural?"restent":"reste"):(plural?"sont":"est");
function openings(level){
 const [one,many,third]=LEVELS[level];
 return ["Les résultats "+verb(level,true)+" "+many+(level==="satisfactory"?" dans l'ensemble":""),"Le niveau d'ensemble "+verb(level)+" "+one,third];
}
// Bilan suivi d'un constat : l'évolution est placée en apposition, avant le constat.
function bilans(level,trend){
 const [one,many]=LEVELS[level],aside=trend==="up"?", en progression, ":trend==="down"?", en baisse, ":" ";
 return [level==="difficult"&&!trend?"Les difficultés restent importantes":"Le bilan"+aside+(LOW.has(level)?"reste":"est")+" "+one,"Le niveau d'ensemble"+aside+verb(level)+" "+one,"Les résultats"+aside+verb(level,true)+" "+many];
}
const ADVICE={
 notions:["Une reprise des notions étudiées permettra de progresser.","Revoir les notions après chaque cours aidera à progresser.","Il faut anticiper les révisions avant chaque évaluation pour progresser."],
 activity:["Pour progresser, il faut reprendre les activités réalisées et revenir sur les difficultés rencontrées.","Il faut revenir sur chaque activité pour en retenir l'essentiel et progresser.","Reprendre les activités après chaque séance aidera à progresser."],
 both:["Une reprise des notions étudiées et des activités réalisées permettra de progresser.","Revoir les notions et les activités après chaque cours aidera à progresser.","Il faut revenir sur les activités réalisées et anticiper les révisions pour progresser."],
 consolidate:["Il faut s'appuyer sur ces réussites pour progresser.","Ces réussites sont un point d'appui pour progresser."],
 congratulate:["Félicitations, il faut poursuivre ainsi !","Félicitations pour cette réussite !","Cette réussite mérite des félicitations."],
 recover:["Il faut retrouver le niveau précédent.","Il faut réagir pour retrouver le niveau précédent.","L'objectif est de retrouver le niveau précédent."],
 continue:["Il convient de poursuivre dans cette voie.","Il faut continuer ainsi pour aller encore plus loin.","Ce niveau est à maintenir."],
 continueHigh:["Il faut poursuivre dans cette dynamique.","Il faut maintenir ce très bon niveau.","Continuer ainsi permettra de viser l'excellence."],
 activityConsolidate:["La reprise des activités réalisées permettra de progresser.","Il faut revenir sur chaque activité pour en retenir l'essentiel et progresser.","Reprendre les activités après chaque séance aidera à progresser."]
};
ADVICE.notionsConsolidate=ADVICE.notions;
const DOMAINS={notions:["les notions étudiées","des notions étudiées","les notions"],activity:["les activités réalisées","des activités réalisées","les activités"],both:["les notions étudiées et les activités réalisées","des notions étudiées et des activités réalisées","les notions et les activités"]};
DOMAINS.notionsConsolidate=DOMAINS.notions;DOMAINS.activityConsolidate=DOMAINS.activity;
function adviceChoices(plan,p){
 const domain=DOMAINS[plan.advice];
 if(!domain||p.overall>=12)return ADVICE[plan.advice==="continue"&&p.overall>=16?"continueHigh":plan.advice];
 const [full,of,short]=domain,and=plan.advice==="both"?", et ":" et ",goal=p.trend==="up"?"confirmer ces progrès":"progresser";
 if(p.overall<8)return ["Une reprise approfondie "+of+" est nécessaire pour "+goal+".","Il est nécessaire de reprendre "+full+and+"de demander de l'aide pour "+goal+".","Il faut revoir "+short+" après chaque cours et demander de l'aide dès qu'une difficulté apparaît."];
 if(p.overall<10)return ["Il est nécessaire de reprendre "+full+" pour "+goal+".","Il faut revoir "+short+" après chaque cours et demander de l'aide en cas de difficulté.","Il est nécessaire de revoir "+short+" après chaque cours pour "+goal+"."];
 return ["Il faut reprendre "+full+" pour "+goal+".","Il faut revoir "+short+" après chaque cours pour "+goal+".","Il faut reprendre "+full+and+"demander de l'aide en cas de difficulté."];
}
function selectWritingPlan(p){
 if(p.incomplete)return {opening:p.absent?"Aucune évaluation n'a été réalisée sur la période en raison des absences. Il faut attendre de nouveaux résultats pour se prononcer.":"Le manque de résultats ne permet pas d'établir un bilan complet. Il faut attendre de nouveaux résultats pour se prononcer.",advice:null,qualifier:null};
 let finding=null,advice=null;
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
 const v=p.variant,pick=list=>list[(v+Math.floor(v/3))%list.length];
 let opening;
 if(finding){
   const low=p.overall<12,link=low?"malgré ":"avec ";
   opening=pick(bilans(p.level,p.trend))+({
     activity:low?", en particulier dans les activités":", mais il ne faut pas négliger les activités",
     notions:", mais des progrès restent possibles",
     both:low?", dans les évaluations comme dans les activités":", mais des progrès restent nécessaires dans l'ensemble",
     activityStrong:", "+link+"de bons résultats dans les activités",
     evaluationStrong:", "+link+"de bons résultats dans les évaluations",
     bothStrong:", "+link+"des réussites dans les évaluations et les activités"
   })[finding];
   if(opening.startsWith("Le niveau d'ensemble"))opening=opening.replace(" dans l'ensemble","");
 }else{
   opening=pick(openings(p.level));
   if(p.trend==="up")opening+=p.overall<12?", mais les progrès sont encourageants":", en progression par rapport à la période précédente";
   else if(p.trend==="down")opening+=", en baisse par rapport à la période précédente";
   else if(p.level==="satisfactory")opening+=", même si une marge de progression demeure";
   else if(p.level==="fragile")opening+=opening.startsWith("Le niveau")?" et doit être amélioré":" et doivent être améliorés";
 }
 const qualifier=p.absent?"Les absences aux évaluations ne permettent toutefois pas un bilan complet":p.limited?"Ce bilan, fondé sur un seul résultat, reste à confirmer":null;
 return {opening,advice,qualifier,finding};
}
function writeAppreciation(p){
 const plan=selectWritingPlan(p);
 if(!plan.advice)return plan.opening;
 const choices=adviceChoices(plan,p);
 return [plan.opening+".",plan.qualifier&&plan.qualifier+".",choices[p.variant%choices.length]].filter(Boolean).join(" ");
}
export function generateAppreciation(moyenne,activity,evaluation,attendance,periods=[],context={}){
  return writeAppreciation({...analyzeAppreciation(moyenne,activity,evaluation,attendance,periods,context),variant:context.variant||0});
}
export {analyzeAppreciation};
