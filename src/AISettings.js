import React,{useState} from "react";
import {PROVIDERS,autoConnect,chooseRoute} from "./personalAI";
import {humanizeGeneratedTemplate} from "./humanizerService";
export default function AISettings({config,setConfig}){
  const [busy,setBusy]=useState(false),[status,setStatus]=useState(""),[show,setShow]=useState(false);
  const provider=PROVIDERS.find(p=>p.id===config.provider);
  const update=p=>{setStatus("");setConfig(old=>({...old,...p}));};
  async function test(){
    setBusy(true);setStatus("Test avec une phrase fictive…");
    try{
      if(config.key.trim()){const model=await autoConnect(config);setConfig(old=>({...old,model}));setStatus("Connexion réussie : "+model);}
      else{await humanizeGeneratedTemplate("Des résultats satisfaisants.");setStatus("Service intégré accessible.");}
    }catch(e){setStatus(e.message);}
    finally{setBusy(false);}
  }
  return <section className="glass-panel ai-settings">
    <h2>Configuration IA</h2><p>SOPHIE génère toujours les appréciations localement. Les icônes Direct, Équilibré et Bienveillant utilisent ensuite votre clé personnelle, ou le service intégré si aucune clé n’est renseignée.</p>
    <div className="ai-route"><strong>{chooseRoute(config)==="personal"?provider.name+" · clé personnelle":chooseRoute(config)==="integrated"?"Service intégré":"SOPHIE Local"}</strong><small>Mode utilisé pour les actions d’humanisation</small></div>
    <div className="ai-fields"><label>Fournisseur IA<select disabled={busy} value={config.provider} onChange={e=>update({provider:e.target.value,key:"",model:"",approved:false})}>{PROVIDERS.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
    <label>Clé API personnelle<div className="key-line"><input disabled={busy} autoComplete="off" spellCheck={false} type={show?"text":"password"} value={config.key} placeholder="Saisir votre clé API" onChange={e=>update({key:e.target.value.trim(),model:"",approved:false})}/><button type="button" onClick={()=>setShow(v=>!v)}>{show?"Masquer":"Afficher"}</button></div></label>
    <a href={provider.url} target="_blank" rel="noreferrer">Obtenir une clé chez {provider.name}</a>
    <label>Modèle sélectionné automatiquement<input readOnly value={config.model||"Détecté lors du test de connexion"}/></label>
    <label><input disabled={busy} type="checkbox" checked={config.integrated} onChange={e=>update({integrated:e.target.checked,approved:false})}/> Autoriser le service historique lorsqu’aucune clé personnelle n’est renseignée</label>
    <div className="ai-buttons"><button className="primary" disabled={busy||(!config.key.trim()&&!config.integrated)} onClick={test}>{busy?"Connexion en cours…":"Tester et choisir automatiquement le modèle"}</button><button disabled={busy} onClick={()=>update({key:"",model:"",approved:false})}>Effacer la clé</button></div>
    {status&&<p role="status">{status}</p>}</div>
    <details open><summary>Confidentialité et quotas</summary><p>La clé est uniquement gardée en mémoire de cette page : elle disparaît au rechargement. Elle est envoyée au fournisseur choisi, jamais au dépôt GitHub ni au service historique. Une clé utilisée dans un navigateur reste exposée à celui-ci : un serveur de confiance est préférable pour un déploiement institutionnel. Utilisez une clé dédiée et restreinte.</p><p>Seules les appréciations génériques issues des règles sont transmises, sans identité, notes brutes ni précisions personnelles. Ces textes dérivés de résultats scolaires peuvent rester des données personnelles. N'utilisez un service externe qu'après autorisation de l’établissement. Le mode gratuit Gemini peut réutiliser les contenus selon ses conditions applicables.</p><p>Gemini : priorité aux modèles Flash-Lite stables disponibles, puis Flash. Les RPM réels dépendent de votre projet et ne sont pas fournis par la liste des modèles. Les demandes sont regroupées par lots de cinq profils. En cas d’échec, SOPHIE reste disponible.</p><a href="https://aistudio.google.com/rate-limit" target="_blank" rel="noreferrer">Consulter les quotas de votre projet Gemini</a></details>
  </section>;
}
