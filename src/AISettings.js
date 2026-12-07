import React,{useState} from "react";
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
    <h2>Configuration IA <span className="ai-optional">Facultative</span></h2>
    <div className="ai-intro"><strong>SOPHIE fonctionne déjà sans clé API.</strong><p>Le moteur intégré construit automatiquement les appréciations à partir des résultats, directement dans le navigateur. Dans l’onglet Appréciations, les boutons Direct, Équilibré et Bienveillant appellent, à la demande et pour un élève à la fois, le service Humaniseur intégré lorsqu’il est autorisé et disponible. SOPHIE Local reste utilisable même sans connexion.</p></div>
    <AppreciationExample/>
    <div className="ai-intro"><strong>Une IA personnelle est conseillée pour traiter la classe entière.</strong><p>Configurez Gemini, OpenAI ou Mistral pour humaniser les appréciations par lots de cinq profils, sans solliciter le Humaniseur partagé. L’appréciation générale de la classe nécessite spécifiquement une clé Gemini. Sans clé personnelle, le traitement par lots n’est pas proposé.</p></div>
    <div className="ai-route"><strong>{chooseRoute(config)==="personal"?provider.name+" · clé personnelle":chooseRoute(config)==="integrated"?"Service intégré":"SOPHIE Local"}</strong><small>Mode utilisé pour les actions d’humanisation</small></div>
    <div className="ai-fields"><label>Fournisseur IA<select disabled={busy} value={config.provider} onChange={e=>update({provider:e.target.value,key:"",model:"",approved:false})}>{PROVIDERS.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
    <label>Clé API personnelle<div className="key-line"><input disabled={busy} autoComplete="off" spellCheck={false} type={show?"text":"password"} value={config.key} placeholder="Saisir votre clé API" onChange={e=>update({key:e.target.value.trim(),model:"",approved:false})}/><button type="button" onClick={()=>setShow(v=>!v)}>{show?"Masquer":"Afficher"}</button></div></label>
    <a href={provider.url} target="_blank" rel="noreferrer">Obtenir une clé chez {provider.name}</a>
    <label>Modèle sélectionné automatiquement<input readOnly value={config.model||"Détecté lors du test de connexion"}/></label>
    <label><input disabled={busy} type="checkbox" checked={config.integrated} onChange={e=>update({integrated:e.target.checked,approved:false})}/> Autoriser le Humaniseur intégré pour les reformulations individuelles sans clé personnelle</label>
    <div className="ai-buttons"><button className="primary" disabled={busy||(!config.key.trim()&&!config.integrated)} onClick={test}>{busy?"Connexion en cours…":config.key.trim()?"Tester et choisir automatiquement le modèle":"Tester le Humaniseur intégré"}</button><button disabled={busy} onClick={()=>update({key:"",model:"",approved:false})}>Effacer la clé</button></div>
    {status&&<p role="status">{status}</p>}</div>
    <details open><summary>Confidentialité et quotas</summary><p>La clé est uniquement gardée en mémoire de cette page : elle disparaît au rechargement. Elle est envoyée au fournisseur choisi, jamais au dépôt GitHub ni au service historique. Une clé utilisée dans un navigateur reste exposée à celui-ci : un serveur de confiance est préférable pour un déploiement institutionnel. Utilisez une clé dédiée et restreinte.</p><p>Pour les reformulations individuelles, seules les appréciations génériques issues des règles sont transmises, sans identité, notes brutes ni précisions personnelles. Pour la synthèse de classe, les textes sont vérifiés et anonymisés par l’enseignant avant envoi. Ces textes dérivés de résultats scolaires peuvent rester des données personnelles. N'utilisez un service externe qu'après autorisation de l’établissement. Le mode gratuit Gemini peut réutiliser les contenus selon ses conditions applicables.</p><p>Gemini : priorité aux modèles Flash-Lite stables disponibles, puis Flash. Les RPM réels dépendent de votre projet et ne sont pas fournis par la liste des modèles. Avec une clé personnelle, les demandes collectives sont regroupées par lots de cinq profils. En cas d’échec, SOPHIE reste disponible.</p><a href="https://aistudio.google.com/rate-limit" target="_blank" rel="noreferrer">Consulter les quotas de votre projet Gemini</a></details>
  </section>;
}
