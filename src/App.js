import React, { useState } from "react";
import { parseDelimited, inferConfig, buildRows, applyColumnDetection } from "./engine";
import ColumnConfiguration, { numericRoles } from "./ColumnConfiguration";
import Humanizer from "./Humanizer";
import "./glass.css";

const tabs=[["import","Importation"],["config","Configuration"],["humanizer","Appréciations"]];
export default function App(){
  const [tab,setTab]=useState("import");
  const [raw,setRaw]=useState([]),[config,setConfig]=useState([]),[startLine,setStartLine]=useState(1);
  const [paste,setPaste]=useState(""),[rows,setRows]=useState([]),[revision,setRevision]=useState(0),[error,setError]=useState("");
  const [filename,setFilename]=useState(""),[dirty,setDirty]=useState(false);
  const go=t=>{setTab(t);window.scrollTo({top:0,behavior:"auto"});};
  function importText(text,label){
    try{
      const data=parseDelimited(text);
      if(data.length){const width=data.reduce((max,row)=>Math.max(max,row.length),0);data[0]=Array.from({length:width},(_,i)=>data[0][i]??"");}
      if(data.length<2)throw Error("Le tableau doit contenir au moins une ligne d’en-tête et une ligne de données.");
      if(rows.length&&!window.confirm("Remplacer la classe en cours ? Les appréciations et le suivi des copies seront effacés."))return;
      const initialConfig=inferConfig(data[0]).map((c,i)=>i===0?{...c,role:"name"}:c.role==="name"?{...c,role:"ignore"}:c);
      const nameCol=initialConfig.findIndex(c=>c.role==="name");
      let first=1;
      if(/^\d+\s+élèves?$/i.test(String(data[1]?.[nameCol]??"").trim())){first=2;while(first<data.length-1&&!String(data[first]?.[nameCol]??"").trim())first++;}
      setRaw(data);setConfig(initialConfig.map((c,i)=>applyColumnDetection(c,data,i,first)));setStartLine(first);setRows([]);setRevision(x=>x+1);setFilename(label);setError("");setDirty(false);setPaste("");go("config");
    }catch(e){setError(e.message);}
  }
  async function handleFile(e){
    const file=e.target.files?.[0];e.target.value="";
    if(!file)return;
    try{const buffer=await file.arrayBuffer();let value=new TextDecoder("utf-8").decode(buffer);if(value.includes("\uFFFD"))value=new TextDecoder("windows-1252").decode(buffer);importText(value,file.name);}
    catch{setError("Impossible de lire ce fichier.");}
  }
  function generate(){
    try{
      if(config.some(c=>numericRoles.has(c.role)&&(!Number.isFinite(Number(c.scale))||Number(c.scale)<=0||!Number.isFinite(Number(c.weight))||Number(c.weight)<=0)))throw Error("Chaque barème et coefficient doit être strictement positif.");
      const next=buildRows(raw,config,startLine);
      if(rows.length&&!window.confirm("Regénérer les appréciations ? Les modifications et le suivi des copies seront réinitialisés."))return;
      setRows(next);setRevision(x=>x+1);setDirty(false);setError("");go("humanizer");
    }catch(e){setError(e.message);}
  }
  function clear(){
    if(!window.confirm("Effacer définitivement les données de cette session ?"))return;
    setRaw([]);setConfig([]);setRows([]);setPaste("");setFilename("");setError("");setDirty(false);setRevision(x=>x+1);go("import");
  }
  return <div className={"sophie-shell"+(tab==="config"?" config-shell":"")}>
    <aside className="sophie-sidebar glass-panel"><div className="brand"><img className="brand-logo" src={process.env.PUBLIC_URL+"/sophie-logo.svg"} alt="SOPHIE"/></div><div className="brand-subtitle">ASSISTANT PÉDAGOGIQUE · V2.2</div>
      {tabs.map(([key,label])=><button key={key} aria-current={tab===key?"page":undefined} disabled={(key==="config"&&!raw.length)||(key==="humanizer"&&!rows.length)} onClick={()=>go(key)}>{label}</button>)}
      <div className="privacy-chip">Données de classe en mémoire locale</div>
      <button onClick={clear}>Effacer la session</button>
    </aside>
    <main className="sophie-main">
      <header className={"sophie-top"+(tab==="humanizer"?" workspace-header":"")}><div><h1>Assistant d’appréciations</h1><p>Système Optimisé Pour Harmoniser les Interactions Éducatives</p></div><span className="privacy-chip">SOPHIE 2.2 Glass</span></header>
      {error&&<p role="alert" className="over-limit">{error}</p>}
      {dirty&&rows.length>0&&<p role="status">La configuration a changé. Regénérez les appréciations pour appliquer les nouveaux paramètres.</p>}
      {tab==="import"&&<section className="glass-panel"><h2>Importer une classe</h2><p>Importez un fichier CSV ou collez directement les notes récupérées depuis Pronote. Le fichier est lu dans votre navigateur.</p>
        <div className="import-actions"><label>Fichier CSV / TSV <input type="file" accept=".csv,.tsv,.txt,text/csv,text/tab-separated-values" onChange={handleFile}/></label></div>
        <label>Coller le tableau Pronote<textarea rows={7} value={paste} onChange={e=>setPaste(e.target.value)} placeholder="Collez ici les données du presse-papier…"/></label>
        <div className="import-actions"><button className="primary" disabled={!paste.trim()} onClick={()=>importText(paste,"Presse-papier Pronote")}>Importer le tableau</button>{raw.length>0&&<button onClick={()=>go("config")}>Reprendre la classe en cours</button>}</div>
        <details><summary>Guide d’utilisation</summary><ol><li>Dans Pronote, ouvrez Notes, sélectionnez la classe et récupérez les notes dans le presse-papier.</li><li>Collez directement le tableau ici ou importez un fichier CSV.</li><li>Identifiez les colonnes Nom, Prénom, périodes, Évaluation et Activité. Ajustez les barèmes, coefficients et première ligne.</li><li>Générez les appréciations pour ouvrir directement l’atelier de rédaction.</li><li>Relisez, précisez et copiez chaque appréciation dans Pronote.</li></ol><p>Pour les compétences seules, créez un devoir noté dans Pronote si nécessaire.</p><p><a href="https://etreprof.fr/ressources/4327/rediger-des-appreciations-efficaces-et-constructives-en-secondaire-mode-d-emploi" target="_blank" rel="noreferrer">Conseils de rédaction pédagogique</a></p></details>
      </section>}
      {tab==="config"&&raw.length>0&&<ColumnConfiguration key={filename+revision} raw={raw} config={config} setConfig={setConfig} startLine={startLine} setStartLine={setStartLine} onDirty={()=>setDirty(true)} filename={filename}/>}
      {tab==="config"&&raw.length>0&&<div className="fixed-action"><button className="primary" onClick={generate}>Générer les appréciations →</button></div>}
      {rows.length>0&&<div hidden={tab!=="humanizer"}><Humanizer key={revision} rows={rows}/></div>}
    </main>
  </div>;
}
