import React,{useEffect,useRef,useState} from "react";
import {createPortal} from "react-dom";
import {PROVIDERS,autoConnect,chooseRoute} from "./personalAI";
import {humanizeGeneratedTemplate} from "./humanizerService";
import {Icon} from "./Humanizer";

const examples=[
  {key:"local",label:"SOPHIE",text:"Des résultats satisfaisants. Les acquis restent à consolider.",icon:null},
  {key:"direct",label:"Direct",text:"Résultats satisfaisants, mais les acquis restent à consolider. Reprendre les notions étudiées et les exercices corrigés.",icon:"flame"},
  {key:"neutre",label:"Équilibré",text:"Un bilan satisfaisant. La reprise des notions et des exercices corrigés permettra de consolider les acquis.",icon:"scale"},
  {key:"bienveillant",label:"Bienveillant",text:"Des résultats encourageants ! La reprise régulière des notions et des exercices aidera à consolider les acquis.",icon:"heart"}
];
function AppreciationExample(){
  const [tone,setTone]=useState("local");
  const example=examples.find(x=>x.key===tone);
  return <section className="ai-example student-card" aria-label="Exemple fictif d’appréciation"><header className="ai-example-header"><div><strong>Exemple fictif · Élève A</strong><small>Choisissez une tonalité pour voir un exemple de reformulation.</small></div><div className="tones" aria-label="Tonalité de démonstration">{examples.map(x=><button type="button" key={x.key} className={"tone "+(x.key==="local"?"sophie-local":x.key)} aria-label={x.label+" (exemple)"} aria-pressed={tone===x.key} onClick={()=>setTone(x.key)}>{x.icon?<Icon name={x.icon}/>:<img src={process.env.PUBLIC_URL+"/sophie-logo.svg"} alt=""/>}<span>{x.label}</span></button>)}</div></header><div className="ai-example-text" role="status">{example.text}</div><small>Démonstration illustrative, sans appel réseau ni données réelles.</small></section>;
}
export default function AISettings({config,setConfig}){
  const [busy,setBusy]=useState(false),[status,setStatus]=useState(""),[show,setShow]=useState(false);
  const [retry,setRetry]=useState(0),[failed,setFailed]=useState(false);
  const controller=useRef(null);
  const provider=PROVIDERS.find(p=>p.id===config.provider);
  const {key,model,provider:providerId}=config;
  const update=p=>{controller.current?.abort();setStatus("");setFailed(false);setConfig(old=>({...old,...p}));};
  useEffect(()=>{
    if(!key.trim()||model)return;
    const abort=new AbortController();
    controller.current=abort;
    setFailed(false);
    setStatus("Vérification automatique après la saisie…");
    const timer=setTimeout(async()=>{
      if(abort.signal.aborted)return;
      setBusy(true);setStatus("Détection et validation du modèle…");
      try{
        const selected=await autoConnect({provider:providerId,key,model:""},abort.signal);
        if(abort.signal.aborted)return;
        setConfig(old=>old.provider===providerId&&old.key===key?{...old,model:selected}:old);
        setStatus("Connexion réussie : "+selected);
      }catch(e){if(!abort.signal.aborted){setFailed(true);setStatus(e.message||"Connexion impossible.");}}
      finally{if(!abort.signal.aborted)setBusy(false);}
    },900);
    return ()=>{clearTimeout(timer);abort.abort();if(controller.current===abort)controller.current=null;};
  },[providerId,key,model,retry,setConfig]);
  function cancel(){
    controller.current?.abort();setBusy(false);setFailed(true);setStatus("Vérification annulée. Vous pouvez réessayer ou modifier la clé.");
  }
  async function testIntegrated(){
    const abort=new AbortController();controller.current=abort;
    setBusy(true);setStatus("Test du Humaniseur avec une phrase fictive…");
    try{await humanizeGeneratedTemplate("Des résultats satisfaisants.",abort.signal);if(!abort.signal.aborted)setStatus("Service intégré accessible.");}
    catch(e){if(!abort.signal.aborted)setStatus(e.message);}
    finally{if(!abort.signal.aborted)setBusy(false);if(controller.current===abort)controller.current=null;}
  }
  useEffect(()=>()=>controller.current?.abort(),[]);
  return <section className="glass-panel ai-settings">
    <h2>Configuration IA <span className="ai-optional">Facultative</span></h2>
    <div className="ai-intro"><strong>SOPHIE fonctionne déjà sans clé API.</strong><p>Le moteur intégré construit automatiquement les appréciations à partir des résultats, directement dans le navigateur. Dans l’onglet Appréciations, les boutons Direct, Équilibré et Bienveillant appellent, à la demande et pour un élève à la fois, le service Humaniseur intégré lorsqu’il est autorisé et disponible. SOPHIE Local reste utilisable même sans connexion.</p></div>
    <AppreciationExample/>
    <div className="ai-intro"><strong>Une IA personnelle est conseillée pour traiter la classe entière.</strong><p>Configurez Gemini, OpenAI ou Mistral pour humaniser les appréciations par lots de cinq profils, sans solliciter le Humaniseur partagé. L’appréciation générale de la classe nécessite spécifiquement une clé Gemini. Sans clé personnelle validée, le traitement par lots n’est pas proposé.</p></div>
    <div className="ai-comparison"><table><caption>Fonctionnalités selon la configuration</caption><thead><tr><th scope="col">Fonctionnalité</th><th scope="col">Sans clé API</th><th scope="col">IA personnelle validée</th></tr></thead><tbody>{[["Génération SOPHIE locale","Oui","Oui"],["Humanisation individuelle","Oui*","Oui"],["Trois tonalités","Oui*","Oui"],["Traitement par lots","Non","Oui"],["Relance collective","Non","Oui"],["Appréciation générale","Non","Gemini uniquement"]].map(([label,without,withAI])=><tr key={label}><th scope="row">{label}</th><td className={without==="Non"?"ai-no":"ai-yes"}>{without}</td><td className="ai-yes">{withAI}</td></tr>)}</tbody></table><small>* Humaniseur intégré, sous réserve de disponibilité et d’autorisation ; les variantes locales restent accessibles.</small></div>
    <div className="ai-route"><strong>{chooseRoute(config)==="personal"?provider.name+" · connexion validée":chooseRoute(config)==="integrated"?"Service intégré":"SOPHIE Local"}</strong><small>Mode utilisé pour les actions d’humanisation</small>{config.key.trim()&&!config.model&&<small>Clé personnelle non validée : les fonctions collectives restent désactivées.</small>}</div>
    <div className="ai-fields"><label>Fournisseur IA<select disabled={busy} value={config.provider} onChange={e=>update({provider:e.target.value,key:"",model:"",approved:false})}>{PROVIDERS.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
    <label>Clé API personnelle<div className="key-line"><input disabled={busy} autoComplete="off" spellCheck={false} type={show?"text":"password"} value={config.key} placeholder="Collez votre clé API — validation automatique" onChange={e=>update({key:e.target.value.trim(),model:"",approved:false})}/><button type="button" onClick={()=>setShow(v=>!v)}>{show?"Masquer":"Afficher"}</button></div></label>
    <a href={provider.url} target="_blank" rel="noreferrer">Obtenir une clé chez {provider.name}</a>
    <label>Modèle sélectionné automatiquement<input readOnly value={config.model||"Détecté automatiquement après la saisie"}/></label>
    <label><input disabled={busy} type="checkbox" checked={config.integrated} onChange={e=>update({integrated:e.target.checked,approved:false})}/> Autoriser le Humaniseur intégré pour les reformulations individuelles sans clé personnelle</label>
    <div className="ai-buttons">{config.key.trim()?<>{failed&&!config.model&&<button className="primary" disabled={busy} onClick={()=>{setFailed(false);setRetry(n=>n+1);}}>Réessayer la connexion</button>}<button disabled={busy} onClick={()=>update({key:"",model:"",approved:false})}>Effacer la clé</button></>:<button disabled={busy||!config.integrated} onClick={testIntegrated}>Tester le Humaniseur intégré (facultatif)</button>}</div>
    {config.model&&config.key.trim()&&<p className="ai-connection-ok" role="status">✓ IA personnelle opérationnelle · {config.model}</p>}
    {status&&!config.model&&<p role="status">{status}</p>}</div>
    {busy&&createPortal(<div className="humanize-loading" role="dialog" aria-modal="true" aria-labelledby="ai-connection-title"><div className="humanize-loading-card"><img className="loading-logo" src={process.env.PUBLIC_URL+"/sophie-logo.svg"} alt="SOPHIE"/><div className="loading-spinner" aria-hidden="true"/><h2 id="ai-connection-title">{config.key.trim()?"Configuration automatique de "+provider.name:"Vérification du Humaniseur intégré"}</h2><p role="status">{status}</p><p className="loading-help">Le test utilise une appréciation fictive, jamais les données de la classe.</p><button autoFocus onClick={cancel}>Annuler</button></div></div>,document.body)}
    <details open><summary>Confidentialité et quotas</summary><p>La clé est uniquement gardée en mémoire de cette page : elle disparaît au rechargement. Elle est envoyée au fournisseur choisi, jamais au dépôt GitHub ni au service historique. Une clé utilisée dans un navigateur reste exposée à celui-ci : un serveur de confiance est préférable pour un déploiement institutionnel. Utilisez une clé dédiée et restreinte.</p><p>Pour les reformulations individuelles, seules les appréciations génériques issues des règles sont transmises, sans identité, notes brutes ni précisions personnelles. Pour la synthèse de classe, les textes sont vérifiés et anonymisés par l’enseignant avant envoi. Ces textes dérivés de résultats scolaires peuvent rester des données personnelles. N'utilisez un service externe qu'après autorisation de l’établissement. Le mode gratuit Gemini peut réutiliser les contenus selon ses conditions applicables.</p><p>Gemini : priorité aux modèles Flash-Lite stables disponibles, puis Flash. Les RPM réels dépendent de votre projet et ne sont pas fournis par la liste des modèles. Avec une clé personnelle, les demandes collectives sont regroupées par lots de cinq profils. En cas d’échec, SOPHIE reste disponible.</p><a href="https://aistudio.google.com/rate-limit" target="_blank" rel="noreferrer">Consulter les quotas de votre projet Gemini</a></details>
  </section>;
}
