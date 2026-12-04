import React, { useRef, useState } from "react";
import { applyColumnDetection, buildRows, detectColumnSettings, inferConfig } from "./engine";

export const roles=[["ignore","Ignorer"],["name","Nom et prénom"],["firstname","Prénom"],["t1","Moyenne T1 / S1"],["t2","Moyenne T2 / S2"],["t3","Moyenne T3"],["eval","Évaluation"],["activity","Activité"]];
export const uniqueRoles=new Set(["name","firstname","t1","t2","t3"]);
export const numericRoles=new Set(["t1","t2","t3","eval","activity"]);
const graded=r=>["eval","activity"].includes(r);
export default function ColumnConfiguration({raw,config,setConfig,startLine,setStartLine,onDirty,filename}){
  const [selected,setSelected]=useState([]),[batchRole,setBatchRole]=useState("activity"),[batchScale,setBatchScale]=useState(""),[batchWeight,setBatchWeight]=useState("");
  const [active,setActive]=useState(0),[showPreview,setShowPreview]=useState(true),[hideIgnored,setHideIgnored]=useState(false),[search,setSearch]=useState("");
  const headerRefs=useRef(new Map()),rowRefs=useRef(new Map()),lastSelected=useRef(null),previewRef=useRef(null);
  const title=i=>raw[0][i]||"Colonne "+(i+1);
  const visible=config.map((c,i)=>i).filter(i=>(!hideIgnored||config[i].role!=="ignore")&&(!search.trim()||[title(i),...raw.slice(0,startLine).map(r=>r[i]||"")].join(" ").toLowerCase().includes(search.toLowerCase())));
  const selectedVisible=visible.filter(i=>selected.includes(i));
  const allSelected=visible.length>0&&selectedVisible.length===visible.length;
  const counts={eval:config.filter(c=>c.role==="eval").length,activity:config.filter(c=>c.role==="activity").length,ignore:config.filter(c=>c.role==="ignore").length};
  const patch=(i,p)=>{setConfig(prev=>prev.map((c,j)=>{
    if(j===i){let next={...c,...p};if(p.role&&numericRoles.has(p.role))next=applyColumnDetection(next,raw,j,startLine);return next;}
    return p.role&&uniqueRoles.has(p.role)&&c.role===p.role?{...c,role:"ignore"}:c;
  }));onDirty();};
  function setFirst(value){const n=Math.max(1,Math.min(raw.length-1,Number(value)||1));setStartLine(n);setConfig(prev=>prev.map((c,i)=>applyColumnDetection(c,raw,i,n)));onDirty();}
  function resetDetection(){setConfig(inferConfig(raw[0]).map((c,i)=>applyColumnDetection(i===0?{...c,role:"name"}:c.role==="name"?{...c,role:"ignore"}:c,raw,i,startLine)));onDirty();}
  function toggle(i,shift){setSelected(prev=>{
    if(shift&&lastSelected.current!==null){const low=Math.min(i,lastSelected.current),high=Math.max(i,lastSelected.current);return [...new Set([...prev,...visible.filter(j=>j>=low&&j<=high)])];}
    return prev.includes(i)?prev.filter(j=>j!==i):[...prev,i];
  });lastSelected.current=i;}
  function applyBatch(){
    if(!selected.length)return;
    const valid=s=>s===""||(Number.isFinite(Number(s))&&Number(s)>0);
    if(!valid(batchScale)||!valid(batchWeight))return;
    setConfig(prev=>prev.map((c,i)=>{
      if(!selected.includes(i))return c;
      let next=applyColumnDetection({...c,role:batchRole},raw,i,startLine);
      if(graded(batchRole)){if(batchScale!=="")next={...next,scale:batchScale,manualScale:true};if(batchWeight!=="")next={...next,weight:batchWeight,manualWeight:true};}
      return next;
    }));setSelected([]);onDirty();
  }
  function focusColumn(i,fromPreview){
    setActive(i);
    if(fromPreview){setHideIgnored(false);setSearch("");requestAnimationFrame(()=>rowRefs.current.get(i)?.scrollIntoView({block:"nearest",behavior:"smooth"}));}
    else if(showPreview){const el=headerRefs.current.get(i),area=previewRef.current;if(el&&area){const nameWidth=headerRefs.current.get(0)?.getBoundingClientRect().width||126;const pinnedWidth=55+nameWidth;const dx=el.getBoundingClientRect().left-area.getBoundingClientRect().left-pinnedWidth-8;area.scrollTo({left:i===0?0:Math.max(0,area.scrollLeft+dx),behavior:"smooth"});}}
  }
  let example=[];try{example=buildRows(raw,config,startLine).slice(0,3);}catch{}
  return <section className="glass-panel config-panel">
    <div className="config-title"><div><h2>Configuration des colonnes</h2><p>{filename} · {config.length} colonnes</p></div></div>
    <div className="config-start"><label>Première ligne élève <input type="number" min="1" max={raw.length-1} value={startLine} onChange={e=>setFirst(e.target.value)}/></label><button onClick={resetDetection}>Redétecter les colonnes</button><small>Les lignes précédentes servent à détecter les barèmes et coefficients.</small></div>
    <div className="config-split"><div className="config-left">
    <div className="config-summary"><span><strong>{counts.eval}</strong> évaluations</span><span><strong>{counts.activity}</strong> activités</span><span><strong>{counts.ignore}</strong> ignorées</span><span className="config-hint">Par défaut : /20 · coef. 1</span></div>
    <div className="batch-toolbar">
      <label><input type="checkbox" checked={allSelected} onChange={e=>setSelected(prev=>e.target.checked?[...new Set([...prev,...visible])]:prev.filter(i=>!visible.includes(i)))}/> Sélectionner les colonnes visibles ({selectedVisible.length}/{visible.length})</label>
      <div className="batch-actions"><select aria-label="Type groupé" value={batchRole} onChange={e=>setBatchRole(e.target.value)}>{roles.filter(([r])=>["ignore","eval","activity"].includes(r)).map(([r,l])=><option key={r} value={r}>{l}</option>)}</select>{graded(batchRole)&&<><input aria-label="Barème groupé facultatif" placeholder="Sur : auto" type="number" min=".01" step="any" value={batchScale} onChange={e=>setBatchScale(e.target.value)}/><input aria-label="Coefficient groupé facultatif" placeholder="Coef. : auto" type="number" min=".01" step="any" value={batchWeight} onChange={e=>setBatchWeight(e.target.value)}/></>}<button disabled={!selected.length||[batchScale,batchWeight].some(s=>s!==""&&(!Number.isFinite(Number(s))||Number(s)<=0))} onClick={applyBatch}>Appliquer à {selected.length}</button></div>
    </div>
    <div className="config-filters"><input aria-label="Rechercher une colonne" placeholder="Rechercher une colonne…" value={search} onChange={e=>setSearch(e.target.value)}/><label><input type="checkbox" checked={hideIgnored} onChange={e=>setHideIgnored(e.target.checked)}/> Masquer les ignorées</label>{selected.length>0&&<button onClick={()=>setSelected([])}>Désélectionner</button>}</div>
    <div className="vertical-config"><table><thead><tr><th scope="col">Choix</th><th scope="col">Colonne</th><th scope="col">Type</th><th scope="col">Sur</th><th scope="col">Coef.</th></tr></thead><tbody>{visible.map(i=>{
      const c=config[i],d=detectColumnSettings(raw,i,startLine),meta=raw.slice(1,startLine).map(r=>r[i]).filter(Boolean);
      return <tr key={i} ref={el=>{if(el)rowRefs.current.set(i,el);else rowRefs.current.delete(i);}} className={active===i?"active-config":""} onClick={()=>focusColumn(i,false)}><td><input aria-label={"Sélectionner colonne "+(i+1)} type="checkbox" checked={selected.includes(i)} onClick={e=>toggle(i,e.shiftKey)} onChange={()=>{}}/></td><td><button className="config-column-name" onClick={()=>focusColumn(i,false)}><strong>Colonne {i+1}</strong>{raw[0][i]&&<small>{raw[0][i]}</small>}</button>{meta.length>0&&<small className="column-meta">{meta.join(" · ")}</small>}</td><td><select aria-label={"Type colonne "+(i+1)} value={c.role} onFocus={()=>focusColumn(i,false)} onChange={e=>patch(i,{role:e.target.value})}>{roles.map(([r,l])=><option key={r} value={r}>{l}</option>)}</select></td><td>{numericRoles.has(c.role)?<><input aria-label={"Barème colonne "+(i+1)} type="number" min=".01" step="any" value={c.scale} onChange={e=>patch(i,{scale:e.target.value,manualScale:true})}/><small>{c.manualScale?"Manuel":d.detectedScale?"Détecté":"Défaut"}</small></>:"—"}</td><td>{graded(c.role)?<><input aria-label={"Coefficient colonne "+(i+1)} type="number" min=".01" step="any" value={c.weight} onChange={e=>patch(i,{weight:e.target.value,manualWeight:true})}/><small>{c.manualWeight?"Manuel":d.detectedWeight?"Détecté":"Défaut"}</small></>:"—"}</td></tr>;
    })}</tbody></table>{!visible.length&&<p>Aucune colonne dans ce filtre.</p>}</div>
    </div><div className="config-right">
    <div className="preview-panel">
      <div className="section-heading"><div><strong>Tableau Pronote importé</strong><small> · Colonne sélectionnée : {active<0?"—":active+1}</small></div><button aria-expanded={showPreview} onClick={()=>setShowPreview(v=>!v)}>{showPreview?"Masquer":"Afficher"}</button></div>
      {showPreview&&<div className="table-scroll raw-preview" ref={previewRef}><table><thead><tr><th>Ligne</th>{config.map((c,i)=><th key={i} ref={el=>{if(el)headerRefs.current.set(i,el);else headerRefs.current.delete(i);}} className={active===i?"column-active":""}><button className="column-heading" onClick={()=>focusColumn(i,true)}><small>#{i+1}</small> {title(i)}</button></th>)}</tr></thead><tbody>{raw.slice(1).map((r,j)=><tr key={j} className={j+1<startLine?"metadata-row":j+1===startLine?"first-student":""}><td><button className="row-index" title="Définir comme première ligne élève" aria-label={"Commencer à la ligne "+(j+1)} onClick={()=>setFirst(j+1)}>{j+1}{j+1===startLine?" ✓":""}</button></td>{config.map((_,i)=><td key={i} className={active===i?"column-active":""}>{r[i]??""}</td>)}</tr>)}</tbody></table></div>}
    </div>
    </div></div>
    {example.length>0&&<details className="calculation-preview"><summary>Aperçu des moyennes calculées (3 premiers élèves)</summary><div className="table-scroll"><table><thead><tr><th>Élève</th><th>Moyenne</th><th>Évaluations</th><th>Activités</th></tr></thead><tbody>{example.map((r,i)=><tr key={i}><td>{r.Nom}</td><td>{r.Moyenne}</td><td>{r["Moy Evaluation"]}</td><td>{r["Moy Activités"]}</td></tr>)}</tbody></table></div></details>}
    <div className="config-bottom"><small>Les cellules vides, X et N.Not ne sont pas des zéros. Les réglages détectés restent modifiables.</small></div>
  </section>;
}
