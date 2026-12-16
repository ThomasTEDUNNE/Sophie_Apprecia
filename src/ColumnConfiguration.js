import React, { useRef, useState } from "react";
import { applyColumnDetection, buildRows, detectColumnSettings, inferConfig } from "./engine";

import {schoolPeriod} from "./schoolPeriod";

export const roles=[["ignore","Ignorer"],["name","Nom et prénom"],["firstname","Prénom"],["t1","Moyenne T1 / S1"],["t2","Moyenne T2 / S2"],["t3","Moyenne T3"],["eval","Évaluation"],["activity","Activité"]];
export const uniqueRoles=new Set(["name","firstname","t1","t2","t3"]);
export const numericRoles=new Set(["t1","t2","t3","eval","activity"]);
const graded=r=>["eval","activity"].includes(r);
export default function ColumnConfiguration({raw,config,setConfig,startLine,setStartLine,onDirty,filename,onGenerate,periodSettings={mode:"trimester",override:0,continues:false},setPeriodSettings}){
  const competenceMode=periodSettings.inputMode==="competencies";
  const [active,setActive]=useState(0),[hideIgnored,setHideIgnored]=useState(false);
  const [generationCue,setGenerationCue]=useState(0);
  const headerRefs=useRef(new Map()),rowRefs=useRef(new Map()),previewRef=useRef(null);
  const title=i=>raw[0][i]||"Colonne "+(i+1);
  const generationReady=config.filter(c=>c.role!=="ignore").length>=2&&config.some(c=>c.role==="name")&&config.some(c=>numericRoles.has(c.role));
  const visible=config.map((c,i)=>i).filter(i=>!hideIgnored||config[i].role!=="ignore");
  const patch=(i,p)=>{setGenerationCue(n=>n+1);setConfig(prev=>prev.map((c,j)=>{
    if(j===i){let next={...c,...p};if(p.role&&numericRoles.has(p.role))next=applyColumnDetection(next,raw,j,startLine);return next;}
    return p.role&&uniqueRoles.has(p.role)&&c.role===p.role?{...c,role:"ignore"}:c;
  }));onDirty();};
  function setFirst(value){setGenerationCue(v=>v+1);const n=Math.max(1,Math.min(raw.length-1,Number(value)||1));setStartLine(n);setConfig(prev=>prev.map((c,i)=>applyColumnDetection(c,raw,i,n)));onDirty();}
  function resetDetection(){setGenerationCue(n=>n+1);setConfig(inferConfig(raw[0],competenceMode?"competencies":"notes").map((c,i)=>applyColumnDetection(i===0?{...c,role:"name"}:c.role==="name"?{...c,role:"ignore"}:c,raw,i,startLine)));onDirty();}
  function focusColumn(i,fromPreview){
    setActive(i);
    if(fromPreview){setHideIgnored(false);requestAnimationFrame(()=>rowRefs.current.get(i)?.scrollIntoView({block:"nearest",behavior:"smooth"}));}
    else{const el=headerRefs.current.get(i),area=previewRef.current;if(el&&area){const nameWidth=headerRefs.current.get(0)?.getBoundingClientRect().width||126;const pinnedWidth=55+nameWidth;const dx=el.getBoundingClientRect().left-area.getBoundingClientRect().left-pinnedWidth-8;area.scrollTo({left:i===0?0:Math.max(0,area.scrollLeft+dx),behavior:"smooth"});}}
  }
  const period=schoolPeriod(config,periodSettings);
  function updatePeriod(change){setPeriodSettings?.(old=>({...old,...change}));onDirty();}
  let example=[];try{example=buildRows(raw,config,startLine,periodSettings).slice(0,3);}catch{}
  return <section className="glass-panel config-panel">
    <div className="config-title"><div><h2>Configuration des colonnes</h2><p>{filename} · {config.length} colonnes · {competenceMode?"Compétences":"Notes"}</p></div><div className={"generate-glass"+(generationReady?" generation-ready generation-cue-"+(generationCue%2):"")}><button className="primary" onClick={onGenerate}>Générer les appréciations <span aria-hidden="true">→</span></button></div></div>
    <div className="school-period-bar">
      <div className="filter-group" role="group" aria-label="Organisation de l'année">{[["trimester","Trimestres"],["semester","Semestres"]].map(([value,label])=><button type="button" key={value} className={period.mode===value?"selected":""} aria-pressed={period.mode===value} onClick={()=>updatePeriod({mode:value,override:0,continues:false})}>{label}</button>)}</div>
      <label className="period-override">Période (facultatif) <select aria-label="Période du bulletin" value={periodSettings.override||0} onChange={e=>updatePeriod({override:Number(e.target.value)})}><option value={0}>Auto{period.current&&!periodSettings.override?" · "+period.label:""}</option>{Array.from({length:period.mode==="semester"?2:3},(_,i)=><option key={i+1} value={i+1}>{period.mode==="semester"?"Semestre ":"Trimestre "}{i+1}</option>)}</select></label>
      {period.final&&<label className="period-continues"><input type="checkbox" checked={periodSettings.continues===true} onChange={e=>updatePeriod({continues:e.target.checked})}/> Matière poursuivie l'année prochaine</label>}
      {period.conflict?<small role="alert">La période ne correspond pas aux colonnes configurées.</small>:period.missingHistory?<small>Historique incomplet : aucune évolution ne sera inventée.</small>:!period.current?<small>Sans moyenne de période, choisissez-la si nécessaire.</small>:null}
    </div>
    <div className="config-split"><div className="config-left">
    <div className="config-pane-header"><div className="section-heading config-table-heading"><strong>Colonnes à configurer</strong><small>{visible.length} / {config.length}</small></div><div className="config-pane-tools"><label className="hide-ignored"><input type="checkbox" checked={hideIgnored} onChange={e=>setHideIgnored(e.target.checked)}/> Masquer les ignorées</label></div></div>
    <div className="vertical-config"><table><thead><tr><th scope="col">Colonne</th><th scope="col">Type</th><th scope="col">Sur</th><th scope="col">Coef.</th></tr></thead><tbody>{visible.map(i=>{
      const c=config[i],d=detectColumnSettings(raw,i,startLine),meta=raw.slice(1,startLine).map(r=>r[i]).filter(Boolean);
      return <tr key={i} ref={el=>{if(el)rowRefs.current.set(i,el);else rowRefs.current.delete(i);}} className={active===i?"active-config":""} onClick={()=>focusColumn(i,false)}><td><button className="config-column-name" onClick={()=>focusColumn(i,false)}><strong>Colonne {i+1}</strong>{raw[0][i]&&<small>{raw[0][i]}</small>}</button>{meta.length>0&&<small className="column-meta">{meta.join(" · ")}</small>}</td><td><select aria-label={"Type colonne "+(i+1)} value={c.role} onFocus={()=>focusColumn(i,false)} onChange={e=>patch(i,{role:e.target.value})}>{roles.filter(([r])=>r!=="t3"||period.mode==="trimester"||c.role==="t3").map(([r,l])=><option key={r} value={r}>{/^t[123]$/.test(r)?(competenceMode?"Positionnement ":"Moyenne ")+(period.mode==="semester"?"S":"T")+r[1]:competenceMode&&r==="eval"?"Compétence":l}</option>)}</select></td><td>{numericRoles.has(c.role)?<><input aria-label={"Barème colonne "+(i+1)} type="number" min=".01" step="any" value={c.scale} onChange={e=>patch(i,{scale:e.target.value,manualScale:true})}/><small>{c.manualScale?"Manuel":d.detectedScale?"Détecté":"Défaut"}</small></>:"—"}</td><td>{graded(c.role)?<><input aria-label={"Coefficient colonne "+(i+1)} type="number" min=".01" step="any" value={c.weight} onChange={e=>patch(i,{weight:e.target.value,manualWeight:true})}/><small>{c.manualWeight?"Manuel":d.detectedWeight?"Détecté":"Défaut"}</small></>:"—"}</td></tr>;
    })}</tbody></table>{!visible.length&&<p>Aucune colonne dans ce filtre.</p>}</div>
    </div><div className="config-right">
    <div className="preview-panel">
      <div className="config-pane-header"><div className="section-heading"><strong>Tableau Pronote importé</strong><small>Colonne sélectionnée : {active<0?"—":active+1}</small></div><div className="config-pane-tools"><label className="first-student-control" title="Les lignes précédentes servent à détecter les barèmes et coefficients.">Première ligne élève <input type="number" min="1" max={raw.length-1} value={startLine} onChange={e=>setFirst(e.target.value)}/></label><button type="button" onClick={resetDetection}>Redétecter les colonnes</button></div></div>
      <div className="table-scroll raw-preview" ref={previewRef}><table><thead><tr><th>Ligne</th>{config.map((c,i)=><th key={i} ref={el=>{if(el)headerRefs.current.set(i,el);else headerRefs.current.delete(i);}} className={active===i?"column-active":""}><button className="column-heading" onClick={()=>focusColumn(i,true)}><small>#{i+1}</small> {title(i)}</button></th>)}</tr></thead><tbody>{raw.slice(1).map((r,j)=><tr key={j} className={j+1<startLine?"metadata-row":j+1===startLine?"first-student":""}><td><button className="row-index" title="Définir comme première ligne élève" aria-label={"Commencer à la ligne "+(j+1)} onClick={()=>setFirst(j+1)}>{j+1}{j+1===startLine?" ✓":""}</button></td>{config.map((_,i)=><td key={i} className={active===i?"column-active":""}>{r[i]??""}</td>)}</tr>)}</tbody></table></div>
    </div>
    </div></div>
    {example.length>0&&<details className="calculation-preview"><summary>Aperçu des {competenceMode?"résultats normalisés":"moyennes calculées"} (3 premiers élèves)</summary><div className="table-scroll"><table><thead><tr><th>Élève</th><th>Moyenne</th><th>Évaluations</th><th>Activités</th></tr></thead><tbody>{example.map((r,i)=><tr key={i}><td>{r.Nom}</td><td>{r.Moyenne}</td><td>{r["Moy Evaluation"]}</td><td>{r["Moy Activités"]}</td></tr>)}</tbody></table></div></details>}
    <div className="config-bottom"><small>Les cellules vides, X et N.Not ne sont pas des zéros. {competenceMode?"E = 1, C = 2, A = 3, A+ = 4 ; domaines répétés moyennés. Pos. ignoré par défaut. ":""}Les réglages détectés restent modifiables.</small></div>
  </section>;
}
