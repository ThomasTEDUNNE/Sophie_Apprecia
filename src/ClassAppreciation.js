
import React,{useEffect,useRef,useState} from "react";
import {autoConnect,generateClassAppreciation} from "./personalAI";
import {classSource,geminiReady,redactNames} from "./classAppreciationSource";

export default function ClassAppreciation({items,rows,ai,onConfigure,onModel}){
  const source=classSource(items,rows);
  const [review,setReview]=useState(null),[draft,setDraft]=useState(""),[resultSource,setResultSource]=useState(null);
  const [busy,setBusy]=useState(false),[status,setStatus]=useState(""),[approved,setApproved]=useState(false);
  const controller=useRef(null),mounted=useRef(true);
  useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;controller.current?.abort();};},[]);
  const ready=geminiReady(ai),fresh=review!==null&&review===source;
  const count=items.filter(i=>i.text?.trim()).length;
  function prepare(){setReview(source);setDraft(source);setApproved(false);setStatus("");}
  const [result,setResult]=useState("");
  async function generate(){
    if(!ready){onConfigure();return;}
    if(controller.current||!fresh||!approved||!draft.trim())return;
    if(result.trim()&&!window.confirm("Remplacer l’appréciation générale actuelle ?"))return;
    const comments=redactNames(draft,rows).split("\n").map(t=>t.trim()).filter(Boolean);
    if(!comments.length)return;
    const abort=new AbortController();controller.current=abort;setBusy(true);setStatus("Génération avec Gemini…");
    try{
      const model=ai.model||await autoConnect(ai,abort.signal);
      if(!mounted.current||abort.signal.aborted)return;
      if(!ai.model)onModel?.(model,ai);
      const text=await generateClassAppreciation({...ai,model},comments,abort.signal);
      if(mounted.current&&!abort.signal.aborted){setResult(text);setResultSource(source);setStatus("Appréciation générée. Relisez-la avant de la copier.");}
    }catch(e){if(mounted.current)setStatus(e.message||"Génération impossible.");}
    finally{controller.current=null;if(mounted.current)setBusy(false);}
  }
  async function copy(){
    try{await navigator.clipboard.writeText(result);setStatus("Appréciation générale copiée.");}
    catch{setStatus("Copie impossible : sélectionnez le texte et utilisez Ctrl+C.");}
  }
  return <section className="glass-panel ai-settings" aria-label="Appréciation générale">
    <h2>Appréciation générale de la classe</h2>
    <p>Synthèse des appréciations individuelles actuelles, y compris les corrections manuelles. Aucun nouvel appel IA pour chaque élève.</p>
    <p><strong>{count} / {rows.length}</strong> appréciations disponibles.</p>
    {!ready?<div className="ai-route"><strong>Gemini doit être configuré</strong><small>Ce service nécessite une clé API Gemini personnelle.</small><button className="primary" onClick={onConfigure}>Configurer Gemini</button></div>:<p>Google Gemini · {ai.model||"Modèle détecté automatiquement"}</p>}
    <div className="ai-fields">
      <button disabled={busy||!source} onClick={prepare}>{review===null?"Préparer les appréciations":"Actualiser les appréciations"}</button>
      {review!==null&&<><label>Textes à transmettre à Gemini (à vérifier et anonymiser)<textarea rows={7} value={draft} disabled={busy} onChange={e=>{setDraft(e.target.value);setApproved(false);}}/></label>
      <p>Les noms connus sont masqués automatiquement, mais des informations personnelles peuvent subsister dans les textes libres. Supprimez tout élément identifiable ou confidentiel. N’utilisez Gemini que si votre établissement l’autorise.</p>
      {!fresh&&<p role="status">Les appréciations individuelles ont changé. Actualisez les textes avant de générer.</p>}
      <label><input type="checkbox" checked={approved} disabled={busy||!fresh} onChange={e=>setApproved(e.target.checked)}/> J’ai vérifié les textes et suis autorisé à les transmettre à Gemini.</label></>}
      <div className="ai-buttons"><button className="primary" disabled={!ready||busy||!fresh||!approved||!draft.trim()} onClick={generate}>{busy?"Génération en cours…":result?"Regénérer l’appréciation générale":"Générer l’appréciation générale"}</button>{busy&&<button onClick={()=>controller.current?.abort()}>Arrêter</button>}</div>
      {resultSource!==null&&resultSource!==source&&<p role="status">La synthèse ne tient pas encore compte des dernières modifications individuelles.</p>}
      <label>Appréciation générale<textarea rows={5} value={result} disabled={busy} onChange={e=>setResult(e.target.value)} placeholder="La synthèse de la classe apparaîtra ici…"/></label>
      <button disabled={busy||!result.trim()} onClick={copy}>Copier vers Pronote</button>
      {status&&<p role="status">{status}</p>}
    </div>
  </section>;
}
