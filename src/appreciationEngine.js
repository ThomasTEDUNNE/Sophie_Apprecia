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
const lower=s=>s[0].toLowerCase()+s.slice(1);
const cap=s=>s[0].toUpperCase()+s.slice(1);
function selectWritingPlan(p){
  if(p.incomplete)return {opening:p.absent?"Aucune évaluation réalisée parmi celles dont le statut est renseigné. Le bilan reste incomplet.":"Trop peu de résultats disponibles pour établir un bilan.",finding:null,advice:null,qualifier:null};
  let opening=band(p.overall).label;
  const singleEqual=p.single&&Math.abs(p.overall-(p.single==="evaluation"?p.e:p.a))<.01;
  if(singleEqual)opening+=p.single==="evaluation"?" dans les évaluations":" dans les activités";
  if(p.trend==="up")opening=p.overall<12?"Des progrès encourageants malgré "+lower(opening):opening+", en progression par rapport à la période précédente";
  else if(p.trend==="down")opening+=", en baisse par rapport à la période précédente";
  let finding=null,advice=null;
  const a=band(p.a),e=band(p.e);
  // Un domaine en retrait doit rester explicite, même si la moyenne officielle est élevée.
  if(p.weaker==="both"){
    finding={kind:"clause",text:"les évaluations et les activités sont en retrait",relation:p.overall>=14?"contrast":"separate"};
    advice="both";
  }else if(p.focus==="evaluation"){
    if(p.a>=14)finding={kind:"pair",first:a.fragment+" dans les activités",second:"les résultats dans les évaluations "+e.predicate,relation:p.overall<12?"despite":"with"};
    else finding={kind:"clause",text:"les résultats dans les activités "+a.predicate+" et ceux des évaluations sont encore plus faibles",relation:"separate"};
    advice="notions";
  }else if(p.focus==="activity"){
    finding=p.e>=14?{kind:"pair",first:e.fragment+" dans les évaluations",second:"les résultats dans les activités "+a.predicate,relation:p.overall<12?"despite":"with"}:{kind:"clause",text:"les résultats dans les activités "+a.predicate+" et sont en retrait par rapport aux évaluations",relation:"separate"};
    advice="activity";
  }else if(p.weaker){
    const domain=p.weaker==="evaluation"?"évaluations":"activités";
    finding={kind:"clause",text:"les résultats dans les "+domain+" "+(p.weaker==="evaluation"?e:a).predicate,relation:p.overall>=14?"contrast":"separate"};
    advice=p.weaker==="activity"?"activity":"notions";
  }else if(p.stronger){
    const domain=p.stronger==="both"?"les évaluations et les activités":p.stronger==="evaluation"?"les évaluations":"les activités";
    finding=p.stronger==="both"?{kind:"clause",text:"les évaluations et les activités renseignées sont mieux réussies",relation:"separate"}:{kind:"nominal",text:(p.stronger==="activity"?a:e).fragment+" dans "+domain,relation:p.overall<12?"despite":"with"};
    advice="consolidate";
  }else if(p.overall>=16&&p.trend!=="down"&&!p.absent&&!p.limited){
    advice="congratulate";
  }else if(p.overall>=14&&p.trend!=="down"){
    advice="continue";
  }else if(p.a!==null&&p.a<14&&p.e!==null){
    if(p.a<10&&p.overall>=10)finding={kind:"clause",text:"les résultats dans les activités "+a.predicate,relation:"contrast"};
    advice="both";
  }else if(p.single==="activity")advice="activityConsolidate";
  else advice="notionsConsolidate";
  // Quand les deux domaines sont du même niveau, une formulation commune
  // rend les activités visibles sans répéter la moyenne générale.
  if(!finding&&a&&e&&a.min===e.min&&a.min===band(p.overall).min&&!p.trend){
    opening+=", aussi bien dans les évaluations que dans les activités";
  }else if(!finding&&a&&e&&p.overall>=14&&p.a>=14&&p.e>=14&&Math.abs(p.a-p.e)>=3){
    finding={kind:"nominal",text:(p.a>p.e?a.fragment+" dans les activités":e.fragment+" dans les évaluations"),relation:"with"};
  }
  return {opening:opening+".",finding,advice,qualifier:p.absent?"Bilan à nuancer : des évaluations signalées comme absentes.":p.limited?"Bilan à confirmer avec davantage de résultats.":null,trend:p.trend};
}
const ADVICE={
  notions:"Reprendre les notions étudiées pour progresser.",
  activity:"Reprendre les activités réalisées pour progresser.",
  both:"Reprendre les notions étudiées et les activités réalisées pour progresser.",
  consolidate:"Poursuivre la consolidation des acquis.",
  congratulate:"Félicitations pour ces résultats, à poursuivre !",
  continue:"Il convient de poursuivre dans cette voie.",
  activityConsolidate:"La reprise des activités réalisées permettra de consolider les acquis.",
  notionsConsolidate:"Reprendre les notions étudiées pour consolider les acquis."
};
function renderFinding(opening,finding,trend){
  if(!finding)return opening;
  const head=opening.replace(/\.$/,"");
  // Un bilan nominal évite de répéter « résultats » dans la même proposition.
  const shortHead=head.replace(/^Excellents résultats$/,"Un excellent bilan").replace(/^De très bons résultats$/,"Un très bon bilan").replace(/^De bons résultats$/,"Un bon bilan").replace(/^Des résultats satisfaisants$/,"Un bilan satisfaisant").replace(/^Des résultats encore fragiles$/,"Un bilan fragile").replace(/^Des résultats insuffisants$/,"Un bilan insuffisant");
  const nominalSentence=s=>cap(s.replace(/^d'excellents/,"Excellents"));
  if(finding.kind==="pair"){
    if(!trend&&finding.relation==="with")return shortHead+" : "+finding.first+", mais "+finding.second+".";
    if(!trend&&finding.relation==="despite")return shortHead+", malgré "+finding.first+". "+cap(finding.second)+".";
    return opening+" "+nominalSentence(finding.first)+", mais "+finding.second+".";
  }
  // Une ouverture déjà enrichie d'une évolution ne reçoit pas une seconde proposition longue.
  if(finding.kind==="nominal"){
    if(!trend&&finding.relation==="with")return shortHead+", avec "+finding.text+".";
    if(!trend&&finding.relation==="despite")return shortHead+", malgré "+finding.text+".";
    return opening+" "+cap(finding.text.replace(/^d'excellents/,"Excellents"))+".";
  }
  if(!trend&&finding.relation==="contrast")return shortHead+", mais "+finding.text+".";
  return opening+" "+cap(finding.text)+".";
}
function writeAppreciation(p){
  const plan=selectWritingPlan(p);
  const statement=renderFinding(plan.opening,plan.finding,plan.trend);
  const advice=ADVICE[plan.advice]||"";
  const parts=[statement,plan.qualifier,advice].filter(Boolean);
  let text=parts.join(" ");
  if(text.length>300){
    // Le constat et le conseil ne sont jamais tronqués ; raccourcir seulement les formules de liaison.
    text=text.replace(/ par rapport à la période précédente/g,"").replace(/Bilan à nuancer : des évaluations signalées comme absentes\./g,"Bilan à nuancer : évaluations non réalisées.").replace(/Reprendre les notions étudiées et les activités réalisées pour progresser\./g,"Reprendre les notions et les activités pour progresser.");
  }
  return text;
}
export function generateAppreciation(moyenne,activity,evaluation,attendance,periods=[],context={}){
  return writeAppreciation(analyzeAppreciation(moyenne,activity,evaluation,attendance,periods,context));
}
export {analyzeAppreciation,writeAppreciation,selectWritingPlan};
