import React, { useState } from "react";
import { prepareImport, clipboardCompetencies, competencyScale, scaleSymbols, inferConfig, buildRows, applyColumnDetection } from "./engine";
import ColumnConfiguration, { numericRoles } from "./ColumnConfiguration";
import Humanizer from "./Humanizer";
import AISettings from "./AISettings";
import ClassAppreciation from "./ClassAppreciation";
import {DEFAULT_AI} from "./personalAI";
import "./glass.css";

const tabs=[["import","Importation","import"],["ai","Configuration IA","sparkle"],["config","Configuration","settings"],["humanizer","Appréciations","clipboard"],["general","Appréciation générale","clipboard"]];
function NavIcon({name}){
  const paths={
    import:<><path d="M12 16V3m-5 5 5-5 5 5"/><path d="M4 16v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4"/></>,
    settings:<><path d="M4 6h16M4 12h16M4 18h16"/><circle cx="8" cy="6" r="2" fill="currentColor"/><circle cx="16" cy="12" r="2" fill="currentColor"/><circle cx="10" cy="18" r="2" fill="currentColor"/></>,
    clipboard:<><rect x="5" y="5" width="14" height="16" rx="2"/><rect x="9" y="3" width="6" height="4" rx="1"/><path d="M9 12h6m-6 4h6"/></>,
    collapse:<><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16m7-12-4 4 4 4"/></>,
    expand:<><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16m4-12 4 4-4 4"/></>,
    shield:<><path d="m12 3 8 3v6c0 4-3 7-8 9-5-2-8-5-8-9V6l8-3Z"/><path d="m9 12 2 2 4-4"/></>,
    sparkle:<path d="m12 2 2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5L12 2Z"/>,
    trash:<><path d="M4 7h16M9 7V4h6v3m3 0-1 14H7L6 7m4 4v6m4-6v6"/></>
  };
  return <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}
function readNavPreference(){try{return localStorage.getItem("sophie.nav.collapsed")==="1";}catch{return false;}}
export default function App(){
  const [tab,setTab]=useState("import");
  const [ai,setAI]=useState(()=>({...DEFAULT_AI}));
  const [collapsed,setCollapsed]=useState(readNavPreference);
  function toggleNav(){setCollapsed(prev=>{const next=!prev;try{localStorage.setItem("sophie.nav.collapsed",next?"1":"0");}catch{}return next;});}
  const [raw,setRaw]=useState([]),[config,setConfig]=useState([]),[startLine,setStartLine]=useState(1);
  const [paste,setPaste]=useState(""),[rows,setRows]=useState([]),[revision,setRevision]=useState(0),[error,setError]=useState("");
  const [appreciations,setAppreciations]=useState([]);
  const [inputMode,setInputMode]=useState("notes");
  const [activeLevels,setActiveLevels]=useState(4);
  const [filename,setFilename]=useState(""),[dirty,setDirty]=useState(false);
  const go=t=>{setTab(t);window.scrollTo({top:0,behavior:"auto"});};
  function importText(text,label,preferredMode="auto"){
    try{
      const {data,first,mode}=prepareImport(text,preferredMode);
      if(data.length<2)throw Error("Le tableau doit contenir au moins une ligne d’en-tête et une ligne de données.");
      if(rows.length&&!window.confirm("Remplacer la classe en cours ? Les appréciations et le suivi des copies seront effacés."))return;
      const levels=competencyScale(data,first);
      const initialConfig=inferConfig(data[0],mode,levels).map((c,i)=>i===0?{...c,role:"name"}:c.role==="name"?{...c,role:"ignore"}:c);
      setInputMode(mode);setActiveLevels(levels);setRaw(data);setConfig(initialConfig.map((c,i)=>applyColumnDetection(c,data,i,first)));setStartLine(first);setRows([]);setAppreciations([]);setRevision(x=>x+1);setFilename(label);setError("");setDirty(false);setPaste("");go("config");
    }catch(e){setError(e.message);}
  }
  function handlePaste(e){
    const text=e.clipboardData?.getData("text/plain")||"";
    const html=e.clipboardData?.getData("text/html")||"";
    let candidate="";
    try{
      const prepared=prepareImport(text);
      if(prepared.mode==="competencies"&&prepared.data.length>prepared.first)candidate=text;
      if(!candidate)candidate=clipboardCompetencies(html);
      if(!candidate&&prepared.data.length>prepared.first&&prepared.data[0]?.length>1&&inferConfig(prepared.data[0]).some(c=>numericRoles.has(c.role)))candidate=text;
    }catch{candidate=clipboardCompetencies(html);}
    if(candidate){e.preventDefault();setPaste(candidate);importText(candidate,"Presse-papier Pronote");}
  }
  async function handleFile(e,mode){
    const file=e.target.files?.[0];e.target.value="";
    if(!file)return;
    try{const buffer=await file.arrayBuffer();let value=new TextDecoder("utf-8").decode(buffer);if(value.includes("\uFFFD"))value=new TextDecoder("windows-1252").decode(buffer);importText(value,file.name,mode);}
    catch{setError("Impossible de lire ce fichier.");}
  }
  function changeLevels(levels){
    setActiveLevels(levels);setConfig(old=>old.map(c=>c.competency?{...c,competencyLevels:levels,scale:scaleSymbols(levels).length,manualScale:false}:c));setDirty(true);setError("");
  }
  function changeMode(mode){
    const text=raw.map(row=>row.map(v=>'"'+String(v??"").replace(/"/g,'""')+'"').join("\t")).join("\n");
    const {data,first}=prepareImport(text,mode);
    const levels=competencyScale(data,first);
    setInputMode(mode);setActiveLevels(levels);setRaw(data);setStartLine(first);
    setConfig(inferConfig(data[0],mode,levels).map((c,i)=>applyColumnDetection(i===0?{...c,role:"name"}:c.role==="name"?{...c,role:"ignore"}:c,data,i,first)));
    setDirty(true);setError("");
  }
  function generate(){
    try{
      if(config.some(c=>numericRoles.has(c.role)&&(!Number.isFinite(Number(c.scale))||Number(c.scale)<=0||!Number.isFinite(Number(c.weight))||Number(c.weight)<=0)))throw Error("Chaque barème et coefficient doit être strictement positif.");
      const next=buildRows(raw,config,startLine);
      if(rows.length&&!window.confirm("Regénérer les appréciations ? Les modifications et le suivi des copies seront réinitialisés."))return;
      setRows(next);setAppreciations([]);setRevision(x=>x+1);setDirty(false);setError("");go("humanizer");
    }catch(e){setError(e.message);}
  }
  function clear(){
    if(!window.confirm("Effacer définitivement les données de cette session ?"))return;
    setInputMode("notes");setRaw([]);setConfig([]);setRows([]);setAppreciations([]);setPaste("");setFilename("");setError("");setDirty(false);setRevision(x=>x+1);go("import");
  }
  return <div className={"sophie-shell"+(tab==="config"?" config-shell":"")+(collapsed?" nav-collapsed":"")}>
    <div className="sophie-brand-panel glass-panel">
      <div className="nav-brand"><div className="brand"><img className="brand-logo" src={process.env.PUBLIC_URL+"/sophie-logo.svg"} alt="SOPHIE"/></div><div className="brand-subtitle">V3.1.0</div></div>
      <button className="nav-toggle nav-edge-toggle" type="button" aria-label={collapsed?"Développer le menu":"Réduire le menu"} aria-expanded={!collapsed} title={collapsed?"Développer le menu":"Réduire le menu"} onClick={toggleNav}><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={collapsed?"m9 6 6 6-6 6":"m15 6-6 6 6 6"}/></svg></button>
    </div>
    <header className="sophie-top"><div><h1>Assistant d’appréciations</h1><p>Système Optimisé Pour Harmoniser les Interactions Éducatives</p></div></header>
    <aside className="sophie-sidebar glass-panel" aria-label="Navigation SOPHIE">
      <nav className="nav-links">{tabs.map(([key,label,icon])=><button key={key} className="nav-item" type="button" title={label} aria-label={label} aria-current={tab===key?"page":undefined} disabled={(key==="config"&&!raw.length)||((key==="humanizer"||key==="general")&&!rows.length)} onClick={()=>go(key)}><NavIcon name={icon}/><span className="nav-label">{label}</span></button>)}</nav>
      <div className="privacy-chip nav-privacy" title="Données de classe en mémoire locale" aria-label="Données de classe en mémoire locale"><NavIcon name="shield"/><span className="nav-label">Données de classe en mémoire locale</span></div>
      <button className="nav-item nav-clear" type="button" title="Effacer la session" aria-label="Effacer la session" onClick={clear}><NavIcon name="trash"/><span className="nav-label">Effacer la session</span></button>
    </aside>
    <main className="sophie-main">
      {error&&<p role="alert" className="over-limit">{error}</p>}
      {dirty&&rows.length>0&&<p role="status">La configuration a changé. Regénérez les appréciations pour appliquer les nouveaux paramètres.</p>}
      {tab==="import"&&<section className="glass-panel"><h2>Importer une classe</h2><p>Importez un fichier CSV ou collez directement les notes ou compétences récupérées depuis Pronote. Le fichier est lu dans votre navigateur.</p>
        <div className="import-choice-grid">
          {[["notes","Notes","Évaluations, activités et moyennes","12/20","15/20","18/20"],["competencies","Compétences","Domaines et niveaux de maîtrise","E","C","A","A+"]].map(([mode,title,description,...examples])=><article key={mode} className={"import-choice-card "+mode}>
            <div className="import-choice-heading"><span className="import-choice-icon"><NavIcon name={mode==="notes"?"clipboard":"settings"}/></span><div><h3>{title}</h3><p>{description}</p></div></div>
            <div className="import-choice-examples" aria-hidden="true">{examples.map((value,i)=><span key={value} data-level={mode==="competencies"?i:undefined}>{value}</span>)}</div>
            <label className="import-file-button"><NavIcon name="import"/> Importer un CSV<input aria-label={"Importer un CSV — "+title} type="file" accept=".csv,.tsv,.txt,text/csv,text/tab-separated-values" onChange={e=>handleFile(e,mode)}/></label>
            <small>Fichier exporté depuis Pronote</small>
          </article>)}
        </div>
        <div className="import-paste-panel"><div className="import-choice-heading"><span className="import-choice-icon"><NavIcon name="clipboard"/></span><div><h3>Coller un tableau Pronote</h3><p>Notes ou compétences · Reconnaissance automatique</p></div><kbd>Ctrl + V</kbd></div>
        <label><span className="import-paste-label">Tableau copié</span><textarea rows={3} onPaste={handlePaste} value={paste} onChange={e=>setPaste(e.target.value)} placeholder="Collez ici les données du presse-papier…"/></label></div>
        {(paste.trim()||raw.length>0)&&<div className="import-actions">{paste.trim()&&<button className="primary" onClick={()=>importText(paste,"Presse-papier Pronote")}>Importer le tableau</button>}{raw.length>0&&<button onClick={()=>go("config")}>Reprendre la classe en cours</button>}</div>}
        <details><summary>Guide d’utilisation</summary><ol><li>Dans Pronote, ouvrez Notes, sélectionnez la classe et récupérez les notes dans le presse-papier.</li><li>Collez directement le tableau ici ou importez un fichier CSV.</li><li>Identifiez les colonnes Nom, Prénom, périodes, Évaluation et Activité. Ajustez les barèmes, coefficients et première ligne.</li><li>Générez les appréciations pour ouvrir directement l’atelier de rédaction.</li><li>Relisez, précisez et copiez chaque appréciation dans Pronote.</li></ol><p>Le collage d’un tableau de compétences ouvre automatiquement sa configuration.</p><p><a href="https://etreprof.fr/ressources/4327/rediger-des-appreciations-efficaces-et-constructives-en-secondaire-mode-d-emploi" target="_blank" rel="noreferrer">Conseils de rédaction pédagogique</a></p></details>
      </section>}
      {tab==="config"&&raw.length>0&&<ColumnConfiguration key={filename+revision} raw={raw} config={config} setConfig={setConfig} startLine={startLine} setStartLine={setStartLine} onDirty={()=>setDirty(true)} filename={filename} onGenerate={generate} inputMode={inputMode} activeLevels={activeLevels} onChangeLevels={changeLevels} onChangeMode={changeMode}/>}
      <div hidden={tab!=="ai"}><AISettings config={ai} setConfig={setAI} onContinue={()=>go(rows.length?"humanizer":raw.length?"config":"import")} continueLabel={rows.length?"Accéder aux appréciations":raw.length?"Configurer la classe":"Importer une classe"}/></div>
      {rows.length>0&&<div hidden={tab!=="humanizer"}><Humanizer key={revision} rows={rows} ai={ai} onItems={setAppreciations} onConfigure={()=>go("ai")} onModel={(model,used)=>setAI(old=>old.provider===used.provider&&old.key===used.key?{...old,model}:old)}/></div>}
      {rows.length>0&&<div className="class-appreciation-workspace" hidden={tab!=="general"}><ClassAppreciation key={revision} items={appreciations} rows={rows} ai={ai} onConfigure={()=>go("ai")}/></div>}
    </main>
  </div>;
}
