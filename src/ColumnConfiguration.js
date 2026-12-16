import React, { useRef, useState } from "react";
import { applyColumnDetection, buildRows, detectColumnSettings, inferConfig, incompatibleLevels, scaleSymbols, scaleError, observedLevels } from "./engine";

export const roles=[["ignore","Ignorer"],["name","Nom et prénom"],["firstname","Prénom"],["t1","Moyenne T1 / S1"],["t2","Moyenne T2 / S2"],["t3","Moyenne T3"],["eval","Évaluation"],["activity","Activité"]];
export const uniqueRoles=new Set(["name","firstname","t1","t2","t3"]);
export const numericRoles=new Set(["t1","t2","t3","eval","activity"]);
const graded=r=>["eval","activity"].includes(r);
export default function ColumnConfiguration({raw,config,setConfig,startLine,setStartLine,onDirty,filename,onGenerate,inputMode="notes",activeLevels=4,onChangeLevels,onChangeMode}){
  const competenceMode=inputMode==="competencies";
  const invalid=competenceMode?incompatibleLevels(raw,config,startLine):[];
  const symbols=scaleSymbols(activeLevels),custom=Array.isArray(activeLevels),invalidScale=competenceMode?scaleError(activeLevels):"";
  const observed=competenceMode?observedLevels(raw,config,startLine):[];
  const [confirmed,setConfirmed]=useState(false);
  function updateScale(next){setConfirmed(false);onChangeLevels?.(next);}
  function editSymbol(i,value){updateScale(symbols.map((v,j)=>i===j?value:v));}
  function moveSymbol(i,delta){const next=[...symbols];[next[i],next[i+delta]]=[next[i+delta],next[i]];updateScale(next);}
  function chooseScale(value){if(value==="custom"){const next=[...symbols,...observed.filter(v=>!symbols.includes(v))];updateScale(next.slice(0,12));}else updateScale(Number(value));}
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
    <div className="config-title"><div><h2>Configuration des colonnes</h2><p>{filename} · {competenceMode?`${raw.slice(startLine).filter(r=>r[0]).length} élèves · ${config.filter(c=>c.domain).length} évaluations · ${new Set(config.map(c=>c.domain).filter(Boolean)).size} domaines`:config.length+" colonnes"}</p></div><div className={"generate-glass"+(generationReady?" generation-ready generation-cue-"+(generationCue%2):"")}><button className="primary" disabled={invalid.length>0||Boolean(invalidScale)||(competenceMode&&custom&&!confirmed)} onClick={onGenerate}>Générer les appréciations <span aria-hidden="true">→</span></button></div></div>
    {onChangeMode&&<div className="config-mode-switch"><label>Type de résultats <select aria-label="Type de résultats importés" value={inputMode} onChange={e=>{setConfirmed(false);onChangeMode(e.target.value);}}><option value="notes">Notes</option><option value="competencies">Compétences</option></select></label><small>Corrigez la détection si nécessaire.</small></div>}
    {competenceMode&&<section className="competency-scale-panel" aria-label="Échelle de maîtrise">
      <div className="scale-heading"><div><h3>Échelle de maîtrise</h3><p>Vérifiez l’échelle de votre établissement. Les symboles seuls ne permettent pas toujours de la déterminer.</p></div><select aria-label="Échelle des compétences importées" value={custom?"custom":activeLevels} onChange={e=>chooseScale(e.target.value)}><option value={4}>4 niveaux</option><option value={5}>5 niveaux</option><option value={6}>6 niveaux</option><option value="custom">Personnalisée</option></select></div>
      <div className="scale-symbols">{symbols.map((v,i)=><div key={i} className="scale-symbol" style={{"--level-hue":Math.round(i*125/Math.max(1,symbols.length-1))}}>{custom?<input aria-label={"Symbole niveau "+(i+1)} value={v} maxLength={24} onChange={e=>editSymbol(i,e.target.value)}/>:<strong>{v}</strong>}<small>{i+1}/{symbols.length}</small>{custom&&<div className="scale-order"><button type="button" aria-label={"Descendre le niveau "+(i+1)} disabled={i===0} onClick={()=>moveSymbol(i,-1)}>←</button><button type="button" aria-label={"Monter le niveau "+(i+1)} disabled={i===symbols.length-1} onClick={()=>moveSymbol(i,1)}>→</button><button type="button" aria-label={"Supprimer le niveau "+(i+1)} disabled={symbols.length<=2} onClick={()=>updateScale(symbols.filter((_,j)=>i!==j))}>×</button></div>}</div>)}</div>
      <div className="scale-footer"><small>Du niveau le plus faible au plus élevé · Symboles observés : {observed.join(" · ")||"aucun"}</small>{custom&&<button type="button" disabled={symbols.length>=12} onClick={()=>updateScale([...symbols,""])}>+ Ajouter un niveau</button>}</div>
      {custom&&<label className="scale-confirm"><input type="checkbox" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/> Je confirme l’ordre des niveaux, du plus faible au plus élevé.</label>}
      {invalidScale&&<p role="alert">{invalidScale}</p>}
      {invalid.length>0&&<p role="alert">Symboles non reconnus : {invalid.join(", ")}. Modifiez l’échelle ou choisissez Personnalisée.</p>}
      <small>Les résultats sont recalculés automatiquement. Pos. est ignoré par défaut ; les domaines répétés sont regroupés.</small>
    </section>}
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
    {example.length>0&&<details className="calculation-preview" open={competenceMode?true:undefined}><summary>Aperçu des {competenceMode?"résultats calculés":"moyennes calculées"} (3 premiers élèves)</summary><div className="table-scroll"><table><thead><tr><th>Élève</th><th>Moyenne</th><th>Évaluations</th><th>Activités</th></tr></thead><tbody>{example.map((r,i)=><tr key={i}><td>{r.Nom}</td><td>{r.Moyenne}</td><td>{r["Moy Evaluation"]}</td><td>{r["Moy Activités"]}</td></tr>)}</tbody></table></div></details>}
    <div className="config-bottom"><small>Les cellules vides, X et N.Not ne sont pas des zéros. Les réglages détectés restent modifiables.</small></div>
  </section>;
}
