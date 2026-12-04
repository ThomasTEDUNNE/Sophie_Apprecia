import React, { useEffect, useRef, useState } from "react";
import { LIMIT, localVariant, humanizeGeneratedTemplate } from "./humanizerService";
import {DEFAULT_AI,chooseRoute,personalBatch,autoConnect} from "./personalAI";
import "./glass.css";

const modes = [
  { key:"direct", label:"Direct", icon:"flame" },
  { key:"neutre", label:"Équilibré", icon:"scale" },
  { key:"bienveillant", label:"Bienveillant", icon:"heart" }
];
const observations = [
  ["Travail sérieux", "Travail sérieux."], ["Travail irrégulier", "Le travail manque de régularité."],
  ["Participation active", "Participation active."], ["Autonomie", "Bonne autonomie."],
  ["Concentration à renforcer", "La concentration reste à renforcer."], ["Progrès observés", "Des progrès sont constatés."], ["Félicitations", "Félicitations !"]
];
function Icon({name}) {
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
  generated:false, copied:null, tags:[], edited:false, source:"original", error:""
}));
export default function Humanizer({rows,ai=DEFAULT_AI,onModel}) {
  const [items,setItems]=useState(()=>initial(rows));
  const [filter,setFilter]=useState("all");
  const [external,setExternal]=useState("");
  const [mode,setMode]=useState("local");
  const [busy,setBusy]=useState(false);
  const [progress,setProgress]=useState({done:0,total:0});
  const [autoScroll,setAutoScroll]=useState(true);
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
  const patch=(id,change)=>setItems(prev=>prev.map(i=>i.id===id?{...i,...change}:i));
  const addLocal=(base,item)=>[base.trim(),...item.tags.map(t=>observations.find(o=>o[0]===t)?.[1]).filter(p=>p&&!base.includes(p))].filter(Boolean).join(" ");
  function toggleObservation(item,label,phrase){
    const selected=item.tags.includes(label);
    const tags=selected?item.tags.filter(t=>t!==label):[...item.tags,label];
    const index=item.text.lastIndexOf(phrase);
    const text=selected?(index>=0?[item.text.slice(0,index).trimEnd(),item.text.slice(index+phrase.length).trimStart()].filter(Boolean).join(" "):item.text):item.text.includes(phrase)?item.text:[item.text.trim(),phrase].filter(Boolean).join(" ");
    if(!selected&&text.length>LIMIT){patch(item.id,{error:"Cette précision dépasserait 300 caractères. Raccourcissez le texte avant de l’ajouter."});return;}
    patch(item.id,{tags,text,error:""});
  }
  async function getVariants(item,signal) {
    // Ne jamais transmettre text, note, tags, nom, moyenne ou objet ligne.
    const template=item.original;
    if(!cache.current.has(template)) {
      const promise=humanizeGeneratedTemplate(template,signal).catch(err=>{cache.current.delete(template);throw err;});
      cache.current.set(template,promise);
    }
    return cache.current.get(template);
  }
  async function run(targets, useAI=mode==="ia") {
    if(pending.current||copyLock.current||!targets.length)return;
    if(targets.some(i=>i.edited)&&!window.confirm("Certaines appréciations ont été modifiées manuellement. Remplacer ces textes par les nouvelles formulations ?"))return;
    const route=useAI?chooseRoute(ai):"local";
    const destination=route==="personal"?ai.provider:route;
    if(route!=="local"&&external!==destination){
      if(!window.confirm("Autorisez-vous l’envoi des formulations génériques issues des règles au service "+(route==="personal"?ai.provider:"historique")+" ? Les identités, notes brutes et précisions restent locales. Cet usage doit être autorisé par votre établissement."))return;
      setExternal(destination);
    }
    setMode(route==="local"?"local":"ia");
    pending.current=true;setBusy(true);setNotice("");setProgress({done:0,total:targets.length});
    const abort=new AbortController();controller.current=abort;
    let failed=0, fallback=0;
    const valid=()=>!abort.signal.aborted&&mounted.current;
    function finish(item,base,source,error=""){
      if(!valid())return;
      const text=addLocal(base,item);
      if(text.length>LIMIT){failed++;patch(item.id,{error:"Les précisions et le nouveau texte dépassent 300 caractères. Texte précédent conservé."});}
      else patch(item.id,{text,tone:item.tone,generated:true,source,error,edited:false});
      setProgress(p=>({...p,done:p.done+1}));
    }
    function local(item,reason=""){
      if(reason)fallback++;
      finish(item,localVariant(item.original,item.tone),"local",reason?"IA indisponible — SOPHIE Local utilisé. "+reason:"");
    }
    try{
      if(route==="local"){targets.forEach(item=>local(item));}
      else if(route==="personal"){
        let conf=ai;
        try{
          if(!conf.model){const model=await autoConnect(conf,abort.signal);conf={...conf,model};if(valid())onModel?.(model,ai);}
          const unique=[...new Set(targets.map(item=>item.original))];
          const results=new Map();
          let unavailable="";
          for(let offset=0;offset<unique.length&&valid();offset+=5){
            const group=unique.slice(offset,offset+5);
            try{
              const response=await personalBatch(conf,group,abort.signal);
              group.forEach((text,i)=>results.set(text,response[i]));
            }catch(e){unavailable=e?.message||"Service indisponible.";break;}
          }
          targets.forEach(item=>{
            const variant=results.get(item.original)?.[item.tone];
            if(variant)finish(item,variant,"ia");
            else local(item,unavailable||"Variante indisponible.");
          });
        }catch(e){if(valid())targets.forEach(item=>local(item,e?.message||"Service indisponible."));}
      }else{
        // Service historique : limiter la concurrence et arrêter les appels sur quota.
        let unavailable="";
        for(const item of targets){
          if(!valid())break;
          if(unavailable){local(item,unavailable);continue;}
          try{
            const variants=await getVariants(item,abort.signal);
            if(!variants[item.tone])throw Error("Variante indisponible.");
            finish(item,variants[item.tone],"ia");
          }catch(e){
            if(!valid())break;
            const reason=e?.message||"Service indisponible.";
            if(/quota|crédit|429|402|refusé|connexion/i.test(reason))unavailable=reason;
            local(item,reason);
          }
        }
      }
    }finally{
      pending.current=false;
      if(mounted.current){setBusy(false);setNotice(abort.signal.aborted?"Traitement interrompu.":[fallback?fallback+" appréciation(s) traitées avec SOPHIE Local.":"Reformulation terminée.",failed?failed+" texte(s) précédent(s) conservé(s).":""].filter(Boolean).join(" "));}
    }
  }
  function selectTone(item,tone) {
    run([{...item,tone}],true);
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
  const visible=items.filter(i=>filter==="all"||(filter==="todo"&&!isCopied(i))||(filter==="done"&&isCopied(i)));
  return <section className="humanizer glass-panel" aria-label="Appréciations">
    <header className="humanizer-header"><h2>Appréciations</h2><div className="compact-stats"><span>{items.length} élèves</span><span>·</span><span>{generatedCount} reformulées</span><span>·</span><strong>{copiedCount}/{items.length} copiées</strong></div></header>
    <div className="progress-track" role="progressbar" aria-label="Appréciations copiées" aria-valuenow={copiedCount} aria-valuemax={items.length}><span style={{width:100*copiedCount/Math.max(1,items.length)+"%"}}/></div>
    <div className="humanizer-toolbar">
      <div className="action-group">
        <button className="primary" disabled={busy||copyBusy||items.every(isCopied)} onClick={()=>run(items.filter(i=>!isCopied(i)),true)}><Icon name="sparkle"/> Humaniser la classe (IA)</button>
        <button disabled={busy||copyBusy||items.every(isCopied)} onClick={()=>run(items.filter(i=>!isCopied(i)),false)}>SOPHIE (Local)</button>
        {busy&&<button onClick={()=>controller.current?.abort()}>Arrêter</button>}
      </div>
      <div className="humanizer-filters filter-group" aria-label="Filtrer les élèves">{[["all","Tous"],["todo","À copier"],["done","Copiés"]].map(([key,label])=><button key={key} aria-pressed={filter===key} className={filter===key?"selected":""} onClick={()=>setFilter(key)}>{label}</button>)}</div>
    </div>
    <details className="privacy-details"><summary>Options · {mode==="ia"?"IA externe (sur autorisation)":"Local sans IA"} · Confidentialité</summary>
      <div className="compact-settings"><label><input type="checkbox" checked={autoScroll} onChange={e=>setAutoScroll(e.target.checked)}/> Défilement automatique</label><label><input type="checkbox" checked={compact} onChange={e=>setCompact(e.target.checked)}/> Mode compact</label></div>
      <p>Les données nominatives et observations restent locales. Seules les formulations génériques du moteur de règles peuvent être transmises à l’ancien Humaniseur IA. Même dérivées des résultats, elles peuvent rester des données personnelles : utilisez ce service uniquement si votre établissement l’autorise.</p>
      <div className="diagnostic-actions"><button disabled={busy} onClick={()=>{setMode("local");setExternal("");cache.current.clear();}}>Retirer l’autorisation IA</button></div>
    </details>
    <div role="status" className="live-status">{busy?"Reformulation : "+progress.done+" / "+progress.total:notice}{copiedCount===items.length&&items.length>0?" Toutes les appréciations ont été copiées.":""}</div>
    {visible.map(item=>{
      const row=rows[item.id], done=isCopied(item), status=done?"copied":item.copied!==null?"changed":item.generated?"generated":"original";
      return <article key={item.id} ref={el=>{if(el)cards.current.set(item.id,el);else cards.current.delete(item.id);}} className={"student-card "+status+(active===item.id?" next-active":"")}>
        <header className="student-header"><div className="student-name"><strong>{row.Nom}</strong>{<small>Évaluations : {row["Moy Evaluation"]??"—"} · Activités : {row["Moy Activités"]??row["Moy TP"]??"—"} · Moyenne : {row.Moyenne||"—"}{["Moy. T1","Moy. T2","Moy. T3"].filter(k=>row[k]&&row[k]!=="—").map(k=>" · "+k.replace("Moy. ","")+": "+row[k]).join("")}</small>}</div>
          <div className="tones" aria-label="Ton rédactionnel">{modes.map(m=><button key={m.key} type="button" className={"tone "+m.key} title={m.label+" — humaniser avec l’IA"} aria-label={m.label} aria-pressed={item.source==="ia"&&item.tone===m.key} disabled={busy||copyBusy} onClick={()=>selectTone(item,m.key)}><Icon name={m.icon}/></button>)}<button className="tone sophie-local" title="SOPHIE (Local) — reformuler sans IA" aria-label="SOPHIE Local" aria-pressed={item.source!=="ia"} disabled={busy||copyBusy} onClick={()=>run([{...item,tone:"neutre"}],false)}><img src={process.env.PUBLIC_URL+"/sophie-logo.svg"} alt=""/><span>SOPHIE</span></button></div>
        </header>
        <div className="copy-line"><textarea aria-label={"Appréciation de "+row.Nom} rows={compact?2:3} value={item.text} disabled={busy||copyBusy} onChange={e=>patch(item.id,{text:e.target.value,edited:true,error:""})}/><button type="button" className={"copy-button "+(done?"success":"")} disabled={busy||copyBusy||!item.text.trim()||item.text.length>LIMIT} onClick={()=>copy(item)}><Icon name={done?"check":"copy"}/><span>{done?"Copiée":status==="changed"?"Recopier vers Pronote":"Copier vers Pronote"}</span></button></div>
        <footer className="student-footer"><small className={item.text.length>LIMIT?"over-limit":""}>{item.text.length}/{LIMIT} caractères · {done?"Copiée":status==="changed"?"À recopier":item.source==="ia"?"Humanisée IA":"SOPHIE Local"}</small></footer>
        {item.error&&<p role="status" className="student-notice">{item.error}</p>}
        <div className="student-details always-visible"><div className="observation-tags" aria-label="Précisions à ajouter à l’appréciation">{observations.map(([label,phrase])=><button key={label} disabled={busy||copyBusy} aria-pressed={item.tags.includes(label)} onClick={()=>toggleObservation(item,label,phrase)}>{item.tags.includes(label)?"✓ ":""}{label}</button>)}</div></div>
      </article>
    })}
    {!visible.length&&<p className="empty">Aucun élève dans ce filtre.</p>}
    <button className="subtle" disabled={busy||copyBusy} onClick={()=>setItems(prev=>prev.map(i=>({...i,copied:null})))}>Réinitialiser le suivi des copies</button>
  </section>;
}
