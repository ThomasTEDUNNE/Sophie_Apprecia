import React, { useState } from "react";
import { parseDelimited, inferConfig, buildRows } from "./engine";
import Humanizer from "./Humanizer";
import "./glass.css";

const roles=[["ignore","Ignorer"],["name","Nom / Nom et prénom"],["firstname","Prénom"],["t1","Moyenne T1 / S1"],["t2","Moyenne T2 / S2"],["t3","Moyenne T3"],["eval","Évaluation"],["activity","Activité"]];
const uniqueRoles=new Set(["name","firstname","t1","t2","t3"]);
const numericRoles=new Set(["t1","t2","t3","eval","activity"]);
const tabs=[["import","Importation"],["config","Configuration"],["original","Appréciations"],["humanizer","Humaniseur"]];
export default function App(){
  const [tab,setTab]=useState("import");
  const [raw,setRaw]=useState([]),[config,setConfig]=useState([]),[startLine,setStartLine]=useState(1);
  const [paste,setPaste]=useState(""),[rows,setRows]=useState([]),[revision,setRevision]=useState(0),[error,setError]=useState("");
  const [filename,setFilename]=useState(""),[dirty,setDirty]=useState(false);
  const go=t=>{setTab(t);window.scrollTo({top:0,behavior:"auto"});};
  function importText(text,label){
    try{
      const data=parseDelimited(text);
      if(data.length<2)throw Error("Le tableau doit contenir au moins une ligne d’en-tête et une ligne de données.");
      if(rows.length&&!window.confirm("Remplacer la classe en cours ? Les appréciations et le suivi des copies seront effacés."))return;
      setRaw(data);setConfig(inferConfig(data[0]));setStartLine(1);setRows([]);setRevision(x=>x+1);setFilename(label);setError("");setDirty(false);setPaste("");go("config");
    }catch(e){setError(e.message);}
  }
  async function handleFile(e){
    const file=e.target.files?.[0];e.target.value="";
    if(!file)return;
    try{const buffer=await file.arrayBuffer();let value=new TextDecoder("utf-8").decode(buffer);if(value.includes("\uFFFD"))value=new TextDecoder("windows-1252").decode(buffer);importText(value,file.name);}
    catch{setError("Impossible de lire ce fichier.");}
  }
  function changeConfig(index,patch){
    setConfig(prev=>prev.map((c,i)=>i===index?{...c,...patch}:patch.role&&uniqueRoles.has(patch.role)&&c.role===patch.role?{...c,role:"ignore"}:c));setDirty(true);
  }
  function generate(){
    try{
      if(config.some(c=>numericRoles.has(c.role)&&(!Number.isFinite(Number(c.scale))||Number(c.scale)<=0||!Number.isFinite(Number(c.weight))||Number(c.weight)<=0)))throw Error("Chaque barème et coefficient doit être strictement positif.");
      const next=buildRows(raw,config,startLine);
      if(rows.length&&!window.confirm("Regénérer les appréciations ? Les modifications et le suivi des copies seront réinitialisés."))return;
      setRows(next);setRevision(x=>x+1);setDirty(false);setError("");go("original");
    }catch(e){setError(e.message);}
  }
  function clear(){
    if(!window.confirm("Effacer définitivement les données de cette session ?"))return;
    setRaw([]);setConfig([]);setRows([]);setPaste("");setFilename("");setError("");setDirty(false);setRevision(x=>x+1);go("import");
  }
  return <div className="sophie-shell">
    <aside className="sophie-sidebar glass-panel"><div className="brand">SOPHIE<span style={{color:"#4c9a7e"}}>.</span></div><div className="brand-subtitle">ASSISTANT PÉDAGOGIQUE · V2</div>
      {tabs.map(([key,label])=><button key={key} aria-current={tab===key?"page":undefined} disabled={key==="config"&&!raw.length||["original","humanizer"].includes(key)&&!rows.length} onClick={()=>go(key)}>{label}</button>)}
      <div className="privacy-chip">Données de classe en mémoire locale</div>
      <button onClick={clear}>Effacer la session</button>
    </aside>
    <main className="sophie-main">
      <header className="sophie-top"><div><h1>Assistant d’appréciations</h1><p>Système Optimisé Pour Harmoniser les Interactions Éducatives</p></div><span className="privacy-chip">SOPHIE 2.0 Glass</span></header>
      {error&&<p role="alert" className="over-limit">{error}</p>}
      {dirty&&rows.length>0&&<p role="status">La configuration a changé. Regénérez les appréciations pour appliquer les nouveaux paramètres.</p>}
      {tab==="import"&&<section className="glass-panel"><h2>Importer une classe</h2><p>Importez un fichier CSV ou collez directement les notes récupérées depuis Pronote. Le fichier est lu dans votre navigateur.</p>
        <div className="import-actions"><label>Fichier CSV / TSV <input type="file" accept=".csv,.tsv,.txt,text/csv,text/tab-separated-values" onChange={handleFile}/></label></div>
        <label>Coller le tableau Pronote<textarea rows={7} value={paste} onChange={e=>setPaste(e.target.value)} placeholder="Collez ici les données du presse-papier…"/></label>
        <div className="import-actions"><button className="primary" disabled={!paste.trim()} onClick={()=>importText(paste,"Presse-papier Pronote")}>Importer le tableau</button>{raw.length>0&&<button onClick={()=>go("config")}>Reprendre la classe en cours</button>}</div>
        <details><summary>Guide d’utilisation</summary><ol><li>Dans Pronote, ouvrez Notes, sélectionnez la classe et récupérez les notes dans le presse-papier.</li><li>Collez directement le tableau ici ou importez un fichier CSV.</li><li>Identifiez les colonnes Nom, Prénom, périodes, Évaluation et Activité. Ajustez les barèmes, coefficients et première ligne.</li><li>Générez les appréciations initiales, puis ouvrez Humaniseur.</li><li>Relisez, précisez et copiez chaque appréciation dans Pronote.</li></ol><p>Pour les compétences seules, créez un devoir noté dans Pronote si nécessaire.</p><p><a href="https://etreprof.fr/ressources/4327/rediger-des-appreciations-efficaces-et-constructives-en-secondaire-mode-d-emploi" target="_blank" rel="noreferrer">Conseils de rédaction pédagogique</a></p></details>
      </section>}
      {tab==="config"&&raw.length>0&&<section className="glass-panel"><h2>Configuration des colonnes</h2><p>{filename} · {raw.length-1} lignes après l’en-tête. Les rôles suggérés sont entièrement modifiables.</p>
        <div className="import-actions"><label>Ignorer les lignes avant l’index <input type="number" min="1" max={raw.length-1} value={startLine} onChange={e=>{setStartLine(Math.max(1,Math.min(raw.length-1,Number(e.target.value)||1)));setDirty(true);}}/></label><button onClick={()=>{setConfig(inferConfig(raw[0]));setDirty(true);}}>Redétecter les colonnes</button><button className="primary" onClick={generate}>Générer les appréciations</button></div>
        <p><small>Les notes sont ramenées sur 20. Une cellule vide, X ou N.Not n’est jamais convertie en zéro. Seules les absences explicites sont comptabilisées comme telles. Une note 8/10 est interprétée selon son barème propre.</small></p>
        <div className="table-scroll"><table><thead><tr><th>Ligne</th>{raw[0].map((h,i)=><th key={i}>{h||"Colonne "+(i+1)}<select aria-label={"Type de colonne "+(i+1)} value={config[i].role} onChange={e=>changeConfig(i,{role:e.target.value})}>{roles.map(([key,label])=><option key={key} value={key}>{label}</option>)}</select>{numericRoles.has(config[i].role)&&<><label>Sur <input aria-label={"Barème colonne "+(i+1)} type="number" min="0.01" step="any" style={{width:75}} value={config[i].scale} onChange={e=>changeConfig(i,{scale:e.target.value})}/></label>{["eval","activity"].includes(config[i].role)&&<label> Coef. <input aria-label={"Coefficient colonne "+(i+1)} type="number" min="0.01" step="any" style={{width:75}} value={config[i].weight} onChange={e=>changeConfig(i,{weight:e.target.value})}/></label>}</>}</th>)}</tr></thead><tbody>{raw.slice(1).map((row,i)=><tr key={i} style={{opacity:i+1 < startLine ? .4 : 1}}><td>{i+1}</td>{raw[0].map((_,j)=><td key={j}>{row[j]??""}</td>)}</tr>)}</tbody></table></div>
        <button className="primary" onClick={generate}>Générer les appréciations</button>
      </section>}
      {tab==="original"&&rows.length>0&&<section className="glass-panel"><h2>Appréciations initiales</h2><p>{rows.length} élèves · moteur historique SOPHIE. Les textes originaux restent disponibles dans le panneau Précisions du Humaniseur.</p>
        <div className="import-actions"><button className="primary" onClick={()=>go("humanizer")}>Ouvrir le Humaniseur →</button><button onClick={()=>go("config")}>Modifier la configuration</button></div>
        <div className="table-scroll"><table><thead><tr>{["Élève","T1","T2","T3","Évaluations","Activités","Évaluations réalisées*","Appréciation"].map(h=><th key={h}>{h}</th>)}</tr></thead><tbody>{rows.map((r,i)=><tr key={i}>{["Nom","Moy. T1","Moy. T2","Moy. T3","Moy Evaluation","Moy Activités","% Présence","Appréciation"].map(k=><td key={k}>{r[k]}</td>)}</tr>)}</tbody></table></div>
        <p><small>* Proportion des évaluations notées parmi les notes et absences explicites ; ne correspond pas au taux global de présence en cours.</small></p>
      </section>}
      {rows.length>0&&<div hidden={tab!=="humanizer"}><Humanizer key={revision} rows={rows}/></div>}
    </main>
  </div>;
}
