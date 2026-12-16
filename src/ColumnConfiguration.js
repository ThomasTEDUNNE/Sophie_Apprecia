import React, { useRef, useState } from "react";
import { applyColumnDetection, buildRows, detectColumnSettings, inferConfig, incompatibleLevels, COMPETENCY_SCALES } from "./engine";

export const roles=[["ignore","Ignorer"],["name","Nom et prénom"],["firstname","Prénom"],["t1","Moyenne T1 / S1"],["t2","Moyenne T2 / S2"],["t3","Moyenne T3"],["eval","Évaluation"],["activity","Activité"]];
export const uniqueRoles=new Set(["name","firstname","t1","t2","t3"]);
export const numericRoles=new Set(["t1","t2","t3","eval","activity"]);
const graded=r=>["eval","activity"].includes(r);
export default function ColumnConfiguration({raw,config,setConfig,startLine,setStartLine,onDirty,filename,onGenerate,inputMode="notes",activeLevels=4,onChangeLevels}){
  const competenceMode=inputMode==="competencies";
  const invalid=competenceMode?incompatibleLevels(raw,config,startLine):[];
  const [showMetadata,setShowMetadata]=useState(false);
  const [active,setActive]=useState(0),[hideIgnored,setHideIgnored]=useState(false);
  const [generationCue,setGenerationCue]=useState(0);
  const headerRefs=useRef(new Map()),rowRefs=useRef(new Map()),previewRef=useRef(null);
  const title=i=>competenceMode?(i===0?"Élève":config[i].domain||raw[0][i]||"Colonne "+(i+1)):(raw[0][i]||"Colonne "+(i+1));
  const generationReady=config.filter(c=>c.role!=="ignore").length>=2&&config.some(c=>c.role==="name")&&config.some(c=>numericRoles.has(c.role));
  const visible=config.map((c,i)=>i).filter(i=>!hideIgnored||config[i].role!=="ignore");
  const patch=(i,p)=>{setGenerationCue(n=>n+1);setConfig(prev=>prev.map((c,j)=>{
    if(j===i){let next={...c,...p};if(p.role&&numericRoles.has(p.role))next=applyColumnDetection(next,raw,j,startLine);return next;}
    return p.role&&uniqueRoles.has(p.role)&&c.role===p.role?{...c,role:"ignore"}:c;
  }));onDirty();};
  function setFirst(value){setGenerationCue(v=>v+1);const n=Math.max(1,Math.min(raw.length-1,Number(value)||1));setStartLine(n);setConfig(prev=>prev.map((c,i)=>applyColumnDetection(c,raw,i,n)));onDirty();}
  function resetDetection(){setGenerationCue(n=>n+1);setConfig(inferConfig(raw[0],inputMode,activeLevels).map((c,i)=>applyColumnDetection(i===0?{...c,role:"name"}:c.role==="name"?{...c,role:"ignore"}:c,raw,i,startLine)));onDirty();}
  function focusColumn(i,fromPreview){
    setActive(i);
    if(fromPreview){setHideIgnored(false);requestAnimationFrame(()=>rowRefs.current.get(i)?.scrollIntoView({block:"nearest",behavior:"smooth"}));}
    else{const el=headerRefs.current.get(i),area=previewRef.current;if(el&&area){const nameWidth=headerRefs.current.get(0)?.getBoundingClientRect().width||126;const pinnedWidth=55+nameWidth;const dx=el.getBoundingClientRect().left-area.getBoundingClientRect().left-pinnedWidth-8;area.scrollTo({left:i===0?0:Math.max(0,area.scrollLeft+dx),behavior:"smooth"});}}
  }
  let example=[];try{example=buildRows(raw,config,startLine).slice(0,3);}catch{}
  return <section className="glass-panel config-panel">
    <div className="config-title"><div><h2>Configuration des colonnes</h2><p>{filename} · {competenceMode?`${raw.slice(startLine).filter(r=>r[0]).length} élèves · ${config.filter(c=>c.domain).length} évaluations · ${new Set(config.map(c=>c.domain).filter(Boolean)).size} domaines`:config.length+" colonnes"}</p></div><div className={"generate-glass"+(generationReady?" generation-ready generation-cue-"+(generationCue%2):"")}><button className="primary" disabled={invalid.length>0} onClick={onGenerate}>Générer les appréciations <span aria-hidden="true">→</span></button></div></div>
    {competenceMode&&<div className="import-actions"><label>Échelle des compétences <select aria-label="Échelle des compétences importées" value={activeLevels} onChange={e=>onChangeLevels?.(Number(e.target.value))}><option value={4}>4 niveaux</option><option value={6}>6 niveaux</option></select></label><small>{(COMPETENCY_SCALES[activeLevels]||COMPETENCY_SCALES[4]).join(" · ")} (du plus faible au plus élevé)</small></div>}
    {invalid.length>0&&<p role="alert">Niveaux {invalid.join(", ")} incompatibles avec cette échelle. Sélectionnez 6 niveaux avant de générer.</p>}
    {competenceMode&&<p role="status"><strong>Compétences détectées.</strong> Le tableau est prêt. Pos. est ignoré par défaut ; les domaines répétés sont regroupés. Vérifiez les colonnes avant de générer.</p>}
    <div className="config-split"><div className="config-left">
    <div className="config-pane-header"><div className="section-heading config-table-heading"><strong>Colonnes à configurer</strong><small>{visible.length} / {config.length}</small></div><div className="config-pane-tools"><label className="hide-ignored"><input type="checkbox" checked={hideIgnored} onChange={e=>setHideIgnored(e.target.checked)}/> Masquer les ignorées</label></div></div>
    <div className="vertical-config"><table><thead><tr><th scope="col">Colonne</th><th scope="col">Type</th><th scope="col">Sur</th><th scope="col">Coef.</th></tr></thead><tbody>{visible.map(i=>{
      const c=config[i],d=detectColumnSettings(raw,i,startLine),meta=raw.slice(1,startLine).map(r=>r[i]).filter(Boolean);
      return <tr key={i} ref={el=>{if(el)rowRefs.current.set(i,el);else rowRefs.current.delete(i);}} className={active===i?"active-config":""} onClick={()=>focusColumn(i,false)}><td><button className="config-column-name" onClick={()=>focusColumn(i,false)}><strong>{competenceMode?title(i):"Colonne "+(i+1)}</strong>{raw[0][i]&&<small>{raw[0][i]}</small>}</button>{meta.length>0&&(competenceMode?<details><summary>Évaluation · {meta[0]}</summary><small className="column-meta">{meta.slice(1).join(" · ")}</small></details>:<small className="column-meta">{meta.join(" · ")}</small>)}</td><td><select aria-label={"Type colonne "+(i+1)} value={c.role} onFocus={()=>focusColumn(i,false)} onChange={e=>patch(i,{role:e.target.value})}>{roles.map(([r,l])=><option key={r} value={r}>{competenceMode&&r==="eval"?"Compétence":l}</option>)}</select></td><td>{numericRoles.has(c.role)?c.competency?<span>/{c.scale}</span>:<><input aria-label={"Barème colonne "+(i+1)} type="number" min=".01" step="any" value={c.scale} onChange={e=>patch(i,{scale:e.target.value,manualScale:true})}/><small>{c.manualScale?"Manuel":d.detectedScale?"Détecté":"Défaut"}</small></>:"—"}</td><td>{graded(c.role)?<><input aria-label={"Coefficient colonne "+(i+1)} type="number" min=".01" step="any" value={c.weight} onChange={e=>patch(i,{weight:e.target.value,manualWeight:true})}/><small>{c.manualWeight?"Manuel":d.detectedWeight?"Détecté":"Défaut"}</small></>:"—"}</td></tr>;
    })}</tbody></table>{!visible.length&&<p>Aucune colonne dans ce filtre.</p>}</div>
    </div><div className="config-right">
    <div className="preview-panel">
      <div className="config-pane-header"><div className="section-heading"><strong>Tableau Pronote importé</strong><small>Colonne sélectionnée : {active<0?"—":active+1}</small></div><div className="config-pane-tools"><label className="first-student-control" title="Les lignes précédentes servent à détecter les barèmes et coefficients.">Première ligne élève <input type="number" min="1" max={raw.length-1} value={startLine} onChange={e=>setFirst(e.target.value)}/></label>{competenceMode&&<button type="button" onClick={()=>setShowMetadata(v=>!v)}>{showMetadata?"Masquer les en-têtes":"Afficher les en-têtes"}</button>}<button type="button" onClick={resetDetection}>Redétecter les colonnes</button></div></div>
      <div className="table-scroll raw-preview" ref={previewRef}><table><thead><tr><th>Ligne</th>{config.map((c,i)=><th key={i} ref={el=>{if(el)headerRefs.current.set(i,el);else headerRefs.current.delete(i);}} className={active===i?"column-active":""}><button className="column-heading" onClick={()=>focusColumn(i,true)}><small>#{i+1}</small> {title(i)}</button></th>)}</tr></thead><tbody>{raw.slice(1).map((r,j)=>competenceMode&&!showMetadata&&j+1<startLine?null:<tr key={j} className={j+1<startLine?"metadata-row":j+1===startLine?"first-student":""}><td><button className="row-index" title="Définir comme première ligne élève" aria-label={"Commencer à la ligne "+(j+1)} onClick={()=>setFirst(j+1)}>{j+1}{j+1===startLine?" ✓":""}</button></td>{config.map((_,i)=><td key={i} className={active===i?"column-active":""}>{r[i]??""}</td>)}</tr>)}</tbody></table></div>
    </div>
    </div></div>
    {example.length>0&&<details className="calculation-preview"><summary>Aperçu des {competenceMode?"résultats calculés":"moyennes calculées"} (3 premiers élèves)</summary><div className="table-scroll"><table><thead><tr><th>Élève</th><th>Moyenne</th><th>Évaluations</th><th>Activités</th></tr></thead><tbody>{example.map((r,i)=><tr key={i}><td>{r.Nom}</td><td>{r.Moyenne}</td><td>{r["Moy Evaluation"]}</td><td>{r["Moy Activités"]}</td></tr>)}</tbody></table></div></details>}
    <div className="config-bottom"><small>Les cellules vides, X et N.Not ne sont pas des zéros. Les réglages détectés restent modifiables.</small></div>
  </section>;
}
