// Préparation locale : la vérification humaine reste indispensable.
export function redactNames(text,rows){
  const tokens=new Set();
  for(const row of rows){
    for(const name of String(row.Nom||"").split(/[\s,;]+/)){
      if(name.length>=2)tokens.add(name);
    }
  }
  let output=String(text||"");
  for(const name of [...tokens].sort((a,b)=>b.length-a.length)){
    const escaped=name.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");
    output=output.replace(new RegExp("(^|[^\\p{L}\\p{N}])"+escaped+"(?=$|[^\\p{L}\\p{N}])","giu"),"$1[l’élève]");
  }
  return output;
}
export function classSource(items,rows){
  return items.map(item=>redactNames(item.text,rows).replace(/\s+/g," ").trim()).filter(Boolean).join("\n");
}
export function geminiReady(ai){return ai?.provider==="gemini"&&Boolean(ai.key?.trim()&&ai.model);}

// Statistiques agrégées localement, jamais de notes individuelles dans la requête.
export function classProfile(rows){
  const number=value=>{
    if(value===null||value===undefined||String(value).trim()==="")return null;
    const s=String(value).trim().replace(",",".");
    if(!/^\d+(?:\.\d+)?$/.test(s))return null;
    const n=Number(s);return n>=0&&n<=20?n:null;
  };
  const means=rows.map(r=>number(r.Moyenne)).filter(n=>n!==null);
  const mean=values=>values.length?Math.round(values.reduce((a,b)=>a+b,0)/values.length*100)/100:null;
  const average=mean(means);
  const level=average===null?null:average>=18?"excellent":average>=16?"très bon":average>=14?"bon":average>=12?"satisfaisant":average>=10?"fragile":average>=8?"insuffisant":"très insuffisant";
  const distribution={moinsDe10:means.filter(n=>n<10).length,de10a14:means.filter(n=>n>=10&&n<14).length,de14a16:means.filter(n=>n>=14&&n<16).length,"16EtPlus":means.filter(n=>n>=16).length};
  const contrasted=means.length>=4&&distribution.moinsDe10/means.length>=.2&&(distribution.de14a16+distribution["16EtPlus"])/means.length>=.2;
  const activities=rows.map(r=>number(r["Moy Activités"])).filter(n=>n!==null);
  const evaluations=rows.map(r=>number(r["Moy Evaluation"])).filter(n=>n!==null);
  const trends={progression:0,baisse:0,stable:0,comparables:0};
  const annualMeans=[],annualTrends={progression:0,baisse:0,stable:0,comparables:0};
  for(const row of rows){
    const periods=[1,2,3].map(i=>number(row["Moy. T"+i]));
    const i=row.schoolPeriod?.current?row.schoolPeriod.current-1:periods.reduce((last,n,index)=>n===null?last:index,-1);
    const current=row.schoolPeriod?.current?number(row.Moyenne):periods[i];
    if(i>0&&current!==null&&periods[i-1]!==null){const delta=current-periods[i-1];trends.comparables++;trends[delta>=2?"progression":delta<=-2?"baisse":"stable"]++;}
    if(row.schoolPeriod?.final){const history=periods.slice(0,i+1);if(history.length===i+1&&history.every(n=>n!==null)){annualMeans.push(mean(history));const delta=history[i]-history[0];annualTrends.comparables++;annualTrends[delta>=2?"progression":delta<=-2?"baisse":"stable"]++;}}
  }
  const reliable=means.length>=Math.ceil(rows.length/2)&&means.length>0;
  const opening=reliable?"Le niveau de la classe est "+level+(contrasted?", avec des résultats contrastés.":"."):"Le niveau de la classe reste difficile à apprécier faute de résultats suffisants.";
  const period=rows[0]?.schoolPeriod;
  const annualReliable=annualMeans.length>0&&annualMeans.length>=Math.ceil(rows.length/2);
  const annualAverage=mean(annualMeans);
  const annualBand=annualAverage===null?null:annualAverage>=18?"excellent":annualAverage>=16?"très bon":annualAverage>=14?"bon":annualAverage>=12?"satisfaisant":annualAverage>=10?"fragile":annualAverage>=8?"insuffisant":"très insuffisant";
  const annualContrasted=annualMeans.length>=4&&annualMeans.filter(n=>n<10).length/annualMeans.length>=.2&&annualMeans.filter(n=>n>=14).length/annualMeans.length>=.2;
  const annualOpening=annualReliable?"Le bilan annuel de la classe est "+annualBand+(annualContrasted?", avec des résultats contrastés.":"."):opening;
  return {...(period?{periode:period.label,finAnnee:period.final,...(period.final?{bilanAnnuel:{effectif:annualMeans.length,repereMoyen:annualReliable?annualAverage:null,niveau:annualReliable?annualBand:null,evolution:annualTrends}}:{})}:{}),effectif:rows.length,resultatsDisponibles:means.length,moyenne:average,niveau:reliable?level:null,resultatsContrastes:contrasted,repartition:distribution,activites:{moyenne:mean(activities),effectif:activities.length},evaluations:{moyenne:mean(evaluations),effectif:evaluations.length},evolution:trends,opening:period?.final?annualOpening:opening};
}
