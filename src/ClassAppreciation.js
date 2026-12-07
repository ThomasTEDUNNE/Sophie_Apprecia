
import React,{useEffect,useRef,useState} from "react";
import {CLASS_LENGTHS,generateClassAppreciation} from "./personalAI";
import {classSource,geminiReady,classProfile} from "./classAppreciationSource";

export default function ClassAppreciation({items,rows,ai,onConfigure}){
  const source=classSource(items,rows);
  const profile=classProfile(rows);
  const fingerprint=source+"\n"+JSON.stringify(profile);
  const [length,setLength]=useState("short"),[results,setResults]=useState({short:"",long:""}),[resultSource,setResultSource]=useState(null);
  const result=results[length];
  const setResult=text=>setResults(old=>({...old,[length]:text}));
  const [busy,setBusy]=useState(false),[status,setStatus]=useState("");
  const controller=useRef(null),mounted=useRef(true);
  useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;controller.current?.abort();};},[]);
  const ready=geminiReady(ai),limit=CLASS_LENGTHS[length];
  const count=items.filter(i=>i.text?.trim()).length;
  async function generate(){
    if(!ready){onConfigure();return;}
    if(controller.current||!source.trim())return;
    // Les textes libres peuvent contenir des informations que le masquage des noms ne détecte pas.
    const manual=classSource(items.filter(i=>(i.edited||i.tags?.length)&&i.text?.trim()),rows);
    if(manual&&!window.confirm("Des appréciations ont été saisies ou modifiées manuellement. Vérifiez que ces textes ne contiennent aucune information personnelle ou confidentielle avant de les transmettre à Gemini, avec l’autorisation de votre établissement.\n\n"+manual+"\n\nContinuer ?"))return;
    const comments=source.split("\n").map(t=>t.trim()).filter(Boolean);
    const abort=new AbortController();controller.current=abort;setBusy(true);setStatus("Génération avec Gemini…");
    try{
      const variants=await generateClassAppreciation(ai,comments,abort.signal,profile);
      if(mounted.current&&!abort.signal.aborted){setResults(variants);setResultSource(fingerprint);setStatus("");}
    }catch(e){if(mounted.current&&!abort.signal.aborted)setStatus(e.message||"Génération impossible.");}
    finally{controller.current=null;if(mounted.current)setBusy(false);}
  }
  async function copy(){
    if(!result.trim()||result.length>limit)return;
    try{await navigator.clipboard.writeText(result);setStatus("Appréciation générale copiée.");}
    catch{setStatus("Copie impossible : sélectionnez le texte et utilisez Ctrl+C.");}
  }
  return <section className="glass-panel class-appreciation" aria-label="Appréciation générale">
    <div className="class-appreciation-heading"><h2>Appréciation générale de la classe</h2><small>{count} / {rows.length} appréciations disponibles</small></div>
    {!ready?<div className="ai-route"><strong>Gemini doit être configuré</strong><button className="primary" onClick={onConfigure}>Configurer Gemini</button></div>:<div className="class-appreciation-tools"><span className="ai-active-label">✓ Google Gemini connecté</span><div className="filter-group" role="group" aria-label="Longueur de l’appréciation">{[["short","Courte"],["long","Longue"]].map(([key,label])=><button type="button" key={key} className={length===key?"selected":""} aria-pressed={length===key} disabled={busy} onClick={()=>setLength(key)}>{label}</button>)}</div><button className="primary" disabled={busy||!source.trim()} onClick={generate}>{busy?"Génération en cours…":"Générer l’appréciation générale"}</button></div>}
    <div className="class-appreciation-result"><textarea aria-label="Appréciation générale" rows={2} value={result} disabled={busy} onChange={e=>setResult(e.target.value)} placeholder="La synthèse de la classe apparaîtra ici…"/><button className="primary" disabled={busy||!result.trim()||result.length>limit} onClick={copy}>Copier vers Pronote</button></div>
    <div className="class-appreciation-footer"><small className={result.length>limit?"over-limit":""}>{result.length}/{limit} caractères{result.length>limit?" · Raccourcissez le texte ou choisissez le format long.":""}</small>{resultSource!==null&&resultSource!==fingerprint&&<small>Les appréciations ont changé. Une nouvelle génération utilisera les textes actuels.</small>}</div>
    {status&&<p role="status">{status}</p>}
    <small className="class-privacy-note">Noms connus masqués automatiquement. Utilisation de Gemini sous réserve d’autorisation de l’établissement.</small>
  </section>;
}
