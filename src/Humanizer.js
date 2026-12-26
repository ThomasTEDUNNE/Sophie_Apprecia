import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { LIMIT, localVariant, humanizeGeneratedTemplate } from "./humanizerService";
import {DEFAULT_AI,PROVIDERS,chooseRoute,personalBatch,autoConnect} from "./personalAI";
import "./glass.css";
import {observations,composeObservationPlan,restoreObservationBase,sortObservations,EXCLUSIVE,effectiveTags,mentionedTags} from "./observationComposer";

const modes = [
  { key:"direct", label:"Direct", icon:"flame" },
  { key:"neutre", label:"Équilibré", icon:"scale" },
  { key:"bienveillant", label:"Bienveillant", icon:"heart" }
];
export function Icon({name}) {
  const paths = {
    flame:<path d="M12 22c5 0 8-3.5 8-8 0-4-3-7-5-9-.1 3-1.6 4-2 4-1-3-2-5-4-7 0 5-5 7-5 12 0 4.5 3 8 8 8Z"/>,
    scale:<><path d="M12 3v18M5 21h14M3 7h18M6 7l-4 8h8L6 7Zm12 0-4 8h8l-4-8Z"/></>,
    heart:<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z"/>,
    copy:<><rect x="8" y="8" width="12" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h3"/></>,
    check:<path d="m5 12 4 4L19 6"/>,
    sparkle:<path d="m12 2 2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5L12 2Z"/>
  };
  return <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}

const initial = rows => rows.map((r,i)=>({
  id:i, original:r["Appréciation"], text:r["Appréciation"], tone:"neutre",
  generated:false, copied:null, tags:[], integrated:[], aiTags:[], observationPlan:null, edited:false, source:"original", error:"", variants:null
}));
export default function Humanizer({rows,ai=DEFAULT_AI,onModel,onItems,onConfigure}) {
  const [items,setItems]=useState(()=>initial(rows));
  useEffect(()=>{onItems?.(items);},[items,onItems]);
  const [filter,setFilter]=useState("all");
  const [external,setExternal]=useState("");
  const [busy,setBusy]=useState(false);
  const [progress,setProgress]=useState({done:0,total:0,ready:0,stage:""});
  const [bulkLoading,setBulkLoading]=useState(false);
  const [autoScroll,setAutoScroll]=useState(true);
  const [sendTags,setSendTags]=useState(true);
  const [compact,setCompact]=useState(true);
  const [notice,setNotice]=useState("");
  const [active,setActive]=useState(null);
  const [copyBusy,setCopyBusy]=useState(false);
  const cards=useRef(new Map()), cache=useRef(new Map()), controller=useRef(null), pending=useRef(false), mounted=useRef(true);
  const timer=useRef(null), copyLock=useRef(false);
  useEffect(()=>{mounted.current=true; return ()=>{mounted.current=false;controller.current?.abort();clearTimeout(timer.current);};},[]);
  const isCopied = item => !!item.text.trim() && item.copied===item.text;
  const copiedCount=items.filter(isCopied).length;
  const generatedCount=items.filter(i=>i.generated).length;
  const allTonesReady=item=>modes.every(m=>item.variants?.[m.key]?.source==="ia");
  const readyCount=items.filter(allTonesReady).length;
  const routeNow=chooseRoute(ai);
  const canBatch=routeNow==="personal";
  // Précisions cochées après le passage de l'IA : elles peuvent être refondues dans le texte.
  const tagsToSend=item=>canBatch&&sendTags?effectiveTags(item.original,item.tags):[];
  const looseTags=item=>allTonesReady(item)&&tagsToSend(item).some(t=>!item.aiTags.includes(t));
  const needsAI=item=>!allTonesReady(item)||looseTags(item);
  const incomplete=items.filter(item=>!isCopied(item)&&needsAI(item));
  const retryCount=incomplete.filter(item=>item.variants!==null).length;
  const providerName=PROVIDERS.find(p=>p.id===ai.provider)?.name||"IA personnelle";
  const hasAttempted=items.some(item=>item.variants!==null);
  const patch=(id,change)=>setItems(prev=>prev.map(i=>i.id===id?{...i,...change}:i));
  function toggleObservation(item,label){
    const selected=item.tags.includes(label);
    // Une précision fondue par l'IA ne peut pas être retirée mot à mot : repartir du texte local.
    const reset=change=>{
      if(item.edited&&!window.confirm("Le texte a été modifié. Revenir à la version SOPHIE pour changer cette précision ?"))return;
      const tags=sortObservations(change),plan=composeObservationPlan(item.original,tags,true);
      patch(item.id,{tags,integrated:[],aiTags:[],variants:null,text:plan.text,observationPlan:plan,source:"original",generated:false,edited:false,error:["Cette précision était fondue dans le texte de l’IA : retour à la version SOPHIE. Relancez l’IA si besoin.",plan.warning].filter(Boolean).join(" ")});
    };
    const opposite=(EXCLUSIVE[label]||[]).filter(t=>item.tags.includes(t));
    const removed=selected?[label]:opposite;
    const fused=t=>item.integrated.includes(t)||modes.some(m=>item.variants?.[m.key]?.tags?.includes(t));
    if(removed.some(fused)){reset([...item.tags.filter(t=>!removed.includes(t)),...(selected?[]:[label])]);return;}
    const previous=restoreObservationBase(item.text,item.observationPlan);
    const tags=sortObservations([...item.tags.filter(t=>!removed.includes(t)),...(selected?[]:[label])]);
    if(!previous.intact&&removed.length){
      patch(item.id,{tags:[],integrated:[],observationPlan:null,edited:true,error:"Le texte a été modifié manuellement : les précisions sont conservées dans le texte."});
      return;
    }
    const nextTags=previous.intact?tags:[label];
    const plan=composeObservationPlan(previous.base,nextTags.filter(t=>!item.integrated.includes(t)),previous.intact&&!item.edited&&item.source!=="ia",item.original);
    if(plan.text.length>LIMIT){
      patch(item.id,{error:"Cette précision dépasserait 500 caractères. Texte précédent conservé."});return;
    }
    patch(item.id,{tags:nextTags,text:plan.text,observationPlan:plan,edited:item.edited||!previous.intact,error:plan.warning||""});
  }
  async function getVariants(item,signal,force=false) {
    // Ne jamais transmettre text, note, tags, nom, moyenne ou objet ligne.
    const template=item.original;
    if(force)cache.current.delete(template);
    if(!cache.current.has(template)) {
      const promise=humanizeGeneratedTemplate(template,signal).catch(err=>{cache.current.delete(template);throw err;});
      cache.current.set(template,promise);
    }
    return cache.current.get(template);
  }
  function buildVariants(item,response,sent=[]){
    return Object.fromEntries(modes.map(({key})=>{
      const value=response?.[key];
      return [key,typeof value==="string"&&value.trim()&&value.length<=LIMIT
        ?{text:value,source:"ia",tags:mentionedTags(value,sent)}
        :{text:localVariant(item.original,key),source:"local"}];
    }));
  }
  function applyVariant(item,tone,variant,extra={}){
    const plan=composeObservationPlan(variant.text,item.tags.filter(t=>!variant.tags?.includes(t)),variant.source==="local",item.original);
    const text=plan.text;
    if(text.length>LIMIT){
      patch(item.id,{...extra,error:"Cette variante avec les précisions dépasse 500 caractères. Texte précédent conservé."});
      return false;
    }
    patch(item.id,{...extra,text,integrated:variant.tags||[],observationPlan:plan,tone,generated:true,source:variant.source,edited:false,error:plan.warning||""});
    return true;
  }
  async function run(targets,useAI=true,collective=false,force=false) {
    if(pending.current||copyLock.current||!targets.length)return;
    const route=useAI?chooseRoute(ai):"local";
    // Le Humaniseur partagé ne doit jamais recevoir une opération collective.
    if(useAI&&route!=="personal"&&(collective||targets.length>1)){setNotice("Configurez une IA personnelle pour traiter la classe par lots.");return;}
    const work=route==="local"||force?targets:targets.filter(needsAI);
    if(!work.length){setNotice("Les trois tonalités sont déjà disponibles pour cette sélection.");return;}
    if(work.some(i=>i.edited)&&!window.confirm("Certaines appréciations ont été modifiées manuellement. Remplacer ces textes par les nouvelles formulations ?"))return;
    const destination=route==="personal"?ai.provider:route;
    if(route!=="local"&&external!==destination){
      if(!window.confirm("Autorisez-vous l’envoi des formulations génériques issues des règles au service "+(route==="personal"?ai.provider:"historique")+" ? Les identités et les notes brutes restent locales. "+(route==="personal"&&sendTags?"Les précisions cochées (par exemple « Bavardages ») sont transmises sans nom.":"Les précisions restent locales.")+" Cet usage doit être autorisé par votre établissement."))return;
      setExternal(destination);
    }
    pending.current=true;setBusy(true);setBulkLoading(collective&&route!=="local");setNotice("");
    setProgress({done:0,total:work.length,ready:0,stage:route==="personal"?"Préparation du fournisseur IA":route==="integrated"?"Connexion au Humaniseur historique":"Reformulation locale"});
    const abort=new AbortController();controller.current=abort;
    let failed=0,fallback=0;
    const valid=()=>!abort.signal.aborted&&mounted.current;
    function finish(item,response,reason="",explicitLocal=false,sent=[]){
      if(!valid())return;
      const variants=buildVariants(item,response,sent);
      if(!explicitLocal){
        for(const m of modes)if(variants[m.key].source!=="ia"&&item.variants?.[m.key]?.source==="ia")variants[m.key]=item.variants[m.key];
      }
      const full=modes.every(m=>variants[m.key].source==="ia");
      if(!full&&!explicitLocal)fallback++;
      const extra={retryReason:!full&&!explicitLocal?(reason||"Réponse IA incomplète."):"",error:!full&&!explicitLocal?"Variantes IA incomplètes ou indisponibles — SOPHIE Local complète les propositions."+(reason?" "+reason:""):""};
      if(!explicitLocal)extra.variants=variants;
      if(full)extra.aiTags=sent;
      if((force||item.variants!==null)&&useAI&&variants[item.tone].source!=="ia"){
        failed++;patch(item.id,{...extra,error:"Nouvelle tentative IA infructueuse. Texte précédent conservé."+(reason?" "+reason:"")});
      }else if(!applyVariant(item,item.tone,variants[item.tone],extra))failed++;
      setProgress(p=>({...p,done:p.done+1,ready:p.ready+(full?1:0)}));
    }
    try{
      if(route==="local"){work.forEach(item=>finish(item,null,"",!useAI));}
      else if(route==="personal"){
        let conf=ai,unavailable="";
        try{
          if(!conf.model){
            setProgress(p=>({...p,stage:"Sélection automatique du modèle"}));
            const model=await autoConnect(conf,abort.signal);
            conf={...conf,model};if(valid())onModel?.(model,ai);
          }
        }catch(e){unavailable=e?.message||"Service indisponible.";}
        // Un même texte avec des précisions différentes constitue une demande distincte.
        const keyOf=item=>JSON.stringify([item.original,tagsToSend(item)]);
        const unique=[...new Map(work.map(item=>[keyOf(item),{text:item.original,tags:tagsToSend(item)}]))];
        const totalLots=Math.ceil(unique.length/5);
        for(let offset=0;offset<unique.length&&valid();offset+=5){
          const group=unique.slice(offset,offset+5);
          setProgress(p=>({...p,stage:unavailable?"Finalisation locale":"Lot "+(Math.floor(offset/5)+1)+" / "+totalLots+" · trois tonalités par profil"}));
          let response=[],lotError=unavailable;
          if(!unavailable){
            try{response=await personalBatch(conf,group.map(([,entry])=>entry.text),abort.signal,group.map(([,entry])=>entry.tags));}
            catch(e){lotError=e?.message||"Service indisponible.";if(/quota|crédit|429|402|refusé|connexion|401|403/i.test(lotError))unavailable=lotError;}
          }
          if(!valid())break;
          const byKey=new Map(group.map(([key],i)=>[key,response[i]]));
          work.filter(item=>byKey.has(keyOf(item))).forEach(item=>finish(item,byKey.get(keyOf(item)),lotError,false,tagsToSend(item)));
        }
      }else{
        let unavailable="";
        for(const item of work){
          if(!valid())break;
          if(unavailable){finish(item,null,unavailable);continue;}
          setProgress(p=>({...p,stage:"Humaniseur historique · profil suivant"}));
          try{const variants=await getVariants(item,abort.signal,force||!!item.variants);finish(item,variants);}
          catch(e){
            if(!valid())break;
            const reason=e?.message||"Service indisponible.";
            if(/quota|crédit|429|402|refusé|connexion/i.test(reason))unavailable=reason;
            finish(item,null,reason);
          }
        }
      }
    }finally{
      pending.current=false;
      if(mounted.current){
        setBusy(false);setBulkLoading(false);
        setNotice(abort.signal.aborted?"Traitement interrompu. Les variantes déjà reçues sont conservées.":[fallback?fallback+" élève(s) avec des variantes locales de secours.":useAI?"Trois tonalités disponibles sans nouvel appel IA.":"Reformulation locale terminée.",failed?failed+" texte(s) précédent(s) conservé(s).":""].filter(Boolean).join(" "));
      }
    }
  }
  function selectTone(item,tone) {
    if(pending.current||copyLock.current)return;
    const saved=item.variants?.[tone];
    if(saved){
      if(item.edited&&!window.confirm("Remplacer le texte modifié par cette variante déjà disponible ?"))return;
      applyVariant(item,tone,saved,{error:saved.source==="local"?(item.retryReason||"Variante locale de secours.")+" · Réessayer l’IA pour obtenir les propositions externes.":""});
      return;
    }
    run([{...item,tone}],true);
  }
  // SOPHIE Local : revenir au texte local, puis proposer une autre formulation à chaque clic.
  function localText(item){
    const choices=rows[item.id].alternatives||[];
    if(item.source==="ia"||choices.length<2){run([{...item,tone:"neutre"}],false);return;}
    if(pending.current||copyLock.current)return;
    if(item.edited&&!window.confirm("Remplacer le texte modifié par une autre formulation ?"))return;
    const original=choices[(choices.indexOf(item.original)+1)%choices.length];
    applyVariant({...item,original},"neutre",{text:original,source:"local"},{original});
  }
  async function copy(item) {
    if(copyLock.current||pending.current||!item.text.trim()||item.text.length>LIMIT)return;
    copyLock.current=true;setCopyBusy(true);
    try {
      if(!navigator.clipboard?.writeText)throw new Error("Presse-papier indisponible");
      await navigator.clipboard.writeText(item.text);
      if(!mounted.current)return;
      patch(item.id,{copied:item.text});setNotice("Appréciation copiée dans le presse-papier.");
      const next=filter==="done"?null:items.find(i=>i.id>item.id&&!isCopied(i))||items.find(i=>i.id<item.id&&!isCopied(i));
      if(autoScroll&&next){
        clearTimeout(timer.current);
        timer.current=setTimeout(()=>{
          const card=cards.current.get(next.id);
          if(card){card.scrollIntoView({behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth",block:"start"});setActive(next.id);timer.current=setTimeout(()=>setActive(null),750);}
        },200);
      }
    } catch {if(mounted.current)setNotice("Copie impossible. Sélectionnez le texte et utilisez Ctrl+C.");}
    finally {copyLock.current=false;if(mounted.current)setCopyBusy(false);}
  }
  const visible=items.filter(i=>filter==="all"||(filter==="todo"&&!isCopied(i))||(filter==="done"&&isCopied(i))||(filter==="retry"&&!isCopied(i)&&needsAI(i)));
  return <section className="humanizer glass-panel" aria-label="Appréciations">
    <header className="humanizer-header"><h2>Appréciations</h2><div className="compact-stats"><span>{items.length} élèves</span><span>·</span><span>{generatedCount} reformulées</span><span>·</span><span>{readyCount} avec 3 tons IA</span>{retryCount>0&&<span className="incomplete-count"> · {retryCount} à relancer</span>}<span>·</span><strong>{copiedCount}/{items.length} copiées</strong></div></header>
    <div className="progress-track" role="progressbar" aria-label="Appréciations copiées" aria-valuenow={copiedCount} aria-valuemax={items.length}><span style={{width:100*copiedCount/Math.max(1,items.length)+"%"}}/></div>
    <div className="humanizer-toolbar">
      <div className="action-group">
        {canBatch?<><span className="ai-active-label" role="status" title={ai.model}>✓ {providerName} connecté</span><button className="primary" disabled={busy||copyBusy||!incomplete.length} onClick={()=>run(incomplete,true,true)}><Icon name="sparkle"/> {hasAttempted?"Relancer les élèves incomplets ("+incomplete.length+")":"Humaniser la classe (IA)"}</button>
        <button disabled={busy||copyBusy||items.every(isCopied)} onClick={()=>run(items.filter(i=>!isCopied(i)),false)}>SOPHIE (Local)</button></>:<div className="batch-hint"><span>{ai.key.trim()?"Clé IA non validée. Terminez sa configuration pour activer le traitement par lots.":"Aucune clé IA active dans cette session. Reformulation individuelle disponible."}</span>{onConfigure&&<button type="button" disabled={busy||copyBusy} onClick={onConfigure}>Configurer une IA (facultatif)</button>}</div>}
        {busy&&<button onClick={()=>controller.current?.abort()}>Arrêter</button>}
      </div>
      <div className="humanizer-filters filter-group" aria-label="Filtrer les élèves">{[["all","Tous"],["todo","À copier"],["done","Copiés"],["retry","IA incomplète"]].map(([key,label])=><button key={key} aria-pressed={filter===key} className={filter===key?"selected":""} onClick={()=>setFilter(key)}>{label}</button>)}</div>
    </div>
    <details className="privacy-details"><summary>Options · {canBatch?providerName+" connecté":routeNow==="integrated"?"Humaniseur intégré (individuel)":"SOPHIE Local"} · Confidentialité</summary>
      <div className="compact-settings"><label><input type="checkbox" checked={autoScroll} onChange={e=>setAutoScroll(e.target.checked)}/> Défilement automatique</label><label><input type="checkbox" checked={compact} onChange={e=>setCompact(e.target.checked)}/> Mode compact</label><label><input type="checkbox" checked={sendTags} disabled={busy} onChange={e=>{setSendTags(e.target.checked);setExternal("");}}/> Transmettre les précisions à mon IA personnelle</label></div>
      <p>Les noms et les notes restent locaux. L’ancien Humaniseur ne reçoit que les formulations génériques du moteur de règles. Votre IA personnelle reçoit aussi les précisions cochées, sans nom, pour les fondre dans le texte ; vous pouvez le désactiver ci-dessus. Même dérivées des résultats, elles peuvent rester des données personnelles : utilisez ce service uniquement si votre établissement l’autorise.</p>
      <div className="diagnostic-actions"><button disabled={busy} onClick={()=>{setExternal("");cache.current.clear();}}>Retirer l’autorisation IA</button></div>
    </details>
    <div role="status" className="live-status">{busy?"Reformulation : "+progress.done+" / "+progress.total:notice}{copiedCount===items.length&&items.length>0?" Toutes les appréciations ont été copiées.":""}</div>
    {visible.map(item=>{
      const row=rows[item.id], done=isCopied(item), status=done?"copied":item.copied!==null?"changed":item.generated?"generated":"original";
      return <article key={item.id} ref={el=>{if(el)cards.current.set(item.id,el);else cards.current.delete(item.id);}} className={"student-card "+status+(active===item.id?" next-active":"")}>
        <header className="student-header"><div className="student-name"><strong>{row.Nom}</strong>{<small>Évaluations : {row["Moy Evaluation"]??"—"} · Activités : {row["Moy Activités"]??row["Moy TP"]??"—"} · Moyenne : {row.Moyenne||"—"}{["Moy. T1","Moy. T2","Moy. T3"].filter(k=>row[k]&&row[k]!=="—").map(k=>" · "+k.replace("Moy. ","")+": "+row[k]).join("")}</small>}</div>
          <div className="tones" aria-label="Ton rédactionnel">{modes.map(m=><button key={m.key} type="button" className={"tone "+m.key+(item.variants?.[m.key]?.source==="ia"?" tone-ready":"")} title={m.label+(item.variants?.[m.key]?" — variante disponible immédiatement":" — humaniser avec l’IA")} aria-label={m.label} aria-pressed={item.source==="ia"&&item.tone===m.key} disabled={busy||copyBusy} onClick={()=>selectTone(item,m.key)}><Icon name={m.icon}/></button>)}<button className="tone sophie-local" title="SOPHIE (Local) — autre formulation sans IA" aria-label="SOPHIE Local" aria-pressed={item.source!=="ia"} disabled={busy||copyBusy} onClick={()=>localText(item)}><img src={process.env.PUBLIC_URL+"/sophie-logo.svg"} alt=""/><span>SOPHIE</span></button></div>
        </header>
        <div className="copy-line"><textarea aria-label={"Appréciation de "+row.Nom} rows={compact?2:3} value={item.text} disabled={busy||copyBusy} onChange={e=>patch(item.id,{text:e.target.value,edited:true,error:""})}/><button type="button" className={"copy-button "+(done?"success":"")} disabled={busy||copyBusy||!item.text.trim()||item.text.length>LIMIT} onClick={()=>copy(item)}><Icon name={done?"check":"copy"}/><span>{done?"Copiée":status==="changed"?"Recopier vers Pronote":"Copier vers Pronote"}</span></button></div>
        <footer className="student-footer"><small className={item.text.length>LIMIT?"over-limit":""}>{item.text.length}/{LIMIT} caractères{item.text.length>300&&item.text.length<=LIMIT?" · au-delà de la cible de 300":""} · {done?"Copiée":status==="changed"?"À recopier":item.source==="ia"?"Humanisée IA":"SOPHIE Local"}</small>{item.variants&&needsAI(item)&&chooseRoute(ai)!=="local"&&<button type="button" className="retry-ai" disabled={busy||copyBusy} title="Relancer les trois variantes uniquement pour cet élève" aria-label={"Réessayer l’IA pour "+row.Nom} onClick={()=>run([item],true,false,true)}><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 11a8 8 0 1 0-2 6m2-12v6h-6"/></svg> {looseTags(item)?"Fondre les précisions (IA)":"Réessayer IA"}</button>}</footer>
        {item.error&&<p role="status" className="student-notice">{item.error}</p>}
        <div className="student-details always-visible"><div className="observation-tags" aria-label="Précisions à ajouter à l’appréciation">{observations.map(([label])=><button key={label} disabled={busy||copyBusy} aria-pressed={item.tags.includes(label)} onClick={()=>toggleObservation(item,label)}>{item.tags.includes(label)?"✓ ":""}{label}</button>)}</div></div>
      </article>
    })}
    {bulkLoading&&createPortal(<div className="humanize-loading" role="dialog" aria-modal="true" aria-labelledby="humanize-loading-title"><div className="humanize-loading-card"><img className="loading-logo" src={process.env.PUBLIC_URL+"/sophie-logo.svg"} alt="SOPHIE"/><div className="loading-spinner" aria-hidden="true"/><h2 id="humanize-loading-title">Humanisation de la classe</h2><p role="status">{progress.stage}</p><div className="loading-numbers"><strong>{progress.done} / {progress.total}</strong><span>{Math.round(100*progress.done/Math.max(1,progress.total))} %</span></div><div className="progress-track" role="progressbar" aria-label="Traitement de la classe" aria-valuenow={progress.done} aria-valuemax={progress.total}><span style={{width:100*progress.done/Math.max(1,progress.total)+"%"}}/></div><p>{progress.ready} élève(s) avec les trois tons IA disponibles</p><p className="loading-help">Les variantes reçues restent en mémoire. Aucun nom ni prénom n’est transmis.</p><button autoFocus onClick={()=>controller.current?.abort()}>Arrêter le traitement</button></div></div>,document.body)}
    {!visible.length&&<p className="empty">Aucun élève dans ce filtre.</p>}
    <button className="subtle" disabled={busy||copyBusy} onClick={()=>setItems(prev=>prev.map(i=>({...i,copied:null})))}>Réinitialiser le suivi des copies</button>
  </section>;
}
