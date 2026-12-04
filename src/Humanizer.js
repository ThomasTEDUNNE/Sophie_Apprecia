import React, { useEffect, useRef, useState } from "react";
import { LIMIT, localVariant, humanizeGeneratedTemplate } from "./humanizerService";
import "./glass.css";

const modes = [
  { key:"direct", label:"Direct", icon:"flame" },
  { key:"neutre", label:"Neutre", icon:"scale" },
  { key:"bienveillant", label:"Bienveillant", icon:"heart" }
];
const observations = [
  ["Travail sérieux", "Travail sérieux."], ["Travail irrégulier", "Le travail manque de régularité."],
  ["Participation active", "Participation active."], ["Autonomie", "Bonne autonomie."],
  ["Concentration à renforcer", "La concentration reste à renforcer."], ["Progrès observés", "Des progrès sont constatés."]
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
  generated:false, copied:null, tags:[], note:"", expanded:false, source:"original", error:""
}));
export default function Humanizer({rows}) {
  const [items,setItems]=useState(()=>initial(rows));
  const [filter,setFilter]=useState("all");
  const [external,setExternal]=useState(false);
  const [busy,setBusy]=useState(false);
  const [progress,setProgress]=useState({done:0,total:0});
  const [autoScroll,setAutoScroll]=useState(true);
  const [compact,setCompact]=useState(false);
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
  const addLocal=(base,item)=>[base,...item.tags.map(t=>observations.find(o=>o[0]===t)?.[1]).filter(Boolean),item.note.trim()].filter(Boolean).join(" ");
  async function getVariants(item,signal) {
    // Ne jamais transmettre text, note, tags, nom, moyenne ou objet ligne.
    const template=item.original;
    if(!cache.current.has(template)) {
      const promise=humanizeGeneratedTemplate(template,signal).catch(err=>{cache.current.delete(template);throw err;});
      cache.current.set(template,promise);
    }
    return cache.current.get(template);
  }
  async function run(targets, mode=external) {
    if(pending.current||copyLock.current||!targets.length)return;
    pending.current=true;setBusy(true);setNotice("");setProgress({done:0,total:targets.length});
    const abort=new AbortController();controller.current=abort;
    let failed=0, cursor=0;
    async function worker(){
      while(cursor<targets.length&&!abort.signal.aborted){
        const item=targets[cursor++];
        let base, source="local", error="";
        try {
          if(mode) {
            const variants=await getVariants(item,abort.signal);
            if(!variants[item.tone])throw new Error("Variante indisponible.");
            base=variants[item.tone];source="ia";
          } else base=localVariant(item.original,item.tone);
          if(!abort.signal.aborted && mounted.current) patch(item.id,{text:addLocal(base,item),tone:item.tone,generated:true,source,error});
        } catch(e) {
          if(!abort.signal.aborted&&mounted.current){failed++;patch(item.id,{error:"Échec de reformulation. Le texte précédent est conservé."});}
        } finally {if(mounted.current&&!abort.signal.aborted)setProgress(p=>({...p,done:p.done+1}));}
      }
    }
    try {await Promise.all(Array.from({length:Math.min(mode?3:1,targets.length)},worker));}
    finally {pending.current=false;if(mounted.current){setBusy(false);setNotice(abort.signal.aborted?"Traitement interrompu.":failed?failed+" appréciation(s) à réessayer.":"Reformulation terminée.");}}
  }
  function selectTone(item,tone) {
    if(tone===item.tone)return;
    patch(item.id,{tone});
    if(item.generated)run([{...item,tone}]);
  }
  async function copy(item) {
    if(copyLock.current||pending.current||!item.text.trim()||item.text.length>LIMIT)return;
    copyLock.current=true;setCopyBusy(true);
    try {
      if(!navigator.clipboard?.writeText)throw new Error("Presse-papier indisponible");
      await navigator.clipboard.writeText(item.text);
      if(!mounted.current)return;
      patch(item.id,{copied:item.text});setNotice("Appréciation copiée dans le presse-papier.");
      const next=items.find(i=>i.id>item.id&&!isCopied(i))||items.find(i=>i.id<item.id&&!isCopied(i));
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
  return <section className="humanizer glass-panel" aria-label="Humaniseur">
    <header className="humanizer-header"><div><p className="eyebrow">ATELIER DE RÉDACTION</p><h2>Humaniseur</h2><p>Le moteur SOPHIE prépare, vous gardez la main.</p></div><div className="privacy-chip">Identités conservées localement</div></header>
    <div className="stats-grid"><div><small>Élèves</small><strong>{items.length}</strong></div><div><small>Humanisées</small><strong>{generatedCount}/{items.length}</strong></div><div><small>Copiées</small><strong>{copiedCount}/{items.length}</strong></div></div>
    <div className="progress-track" role="progressbar" aria-label="Appréciations copiées" aria-valuenow={copiedCount} aria-valuemax={items.length}><span style={{width:100*copiedCount/Math.max(1,items.length)+"%"}}/></div>
    <div className="humanizer-toolbar">
      <button className="primary" disabled={busy||copyBusy||items.every(isCopied)} onClick={()=>run(items.filter(i=>!isCopied(i)))}><Icon name="sparkle"/> Humaniser toute la classe</button>
      {busy&&<button onClick={()=>controller.current?.abort()}>Arrêter</button>}
      <label><input type="checkbox" checked={autoScroll} onChange={e=>setAutoScroll(e.target.checked)}/> Défilement automatique</label>
      <label><input type="checkbox" checked={compact} onChange={e=>setCompact(e.target.checked)}/> Mode compact</label>
    </div>
    <details className="privacy-details"><summary>Mode de reformulation et confidentialité</summary>
      <p>Par défaut : reformulation locale, sans IA ni transfert. L’ancien Humaniseur IA est facultatif. Il reçoit uniquement des phrases génériques issues des règles, sans identité, notes brutes, observations ou texte libre. Les phrases dérivées des résultats peuvent néanmoins constituer des données personnelles.</p>
      <label><input type="checkbox" checked={external} disabled={busy} onChange={e=>{setExternal(e.target.checked);cache.current.clear();}}/> Activer l’ancien Humaniseur externe (Supabase / Lovable / Gemini), uniquement si cet usage est autorisé par mon établissement.</label>
    </details>
    <div className="humanizer-filters" aria-label="Filtrer les élèves">{[["all","Tous"],["todo","À copier"],["done","Copiés"]].map(([key,label])=><button key={key} aria-pressed={filter===key} className={filter===key?"selected":""} onClick={()=>setFilter(key)}>{label}</button>)}</div>
    <div role="status" className="live-status">{busy?"Reformulation : "+progress.done+" / "+progress.total:notice}{copiedCount===items.length&&items.length>0?" Toutes les appréciations ont été copiées.":""}</div>
    {visible.map(item=>{
      const row=rows[item.id], done=isCopied(item), status=done?"copied":item.copied!==null?"changed":item.generated?"generated":"original";
      return <article key={item.id} ref={el=>{if(el)cards.current.set(item.id,el);else cards.current.delete(item.id);}} className={"student-card "+status+(active===item.id?" next-active":"")}>
        <header className="student-header"><div className="student-name"><strong>{row.Nom}</strong>{!compact&&<small>Évaluations : {row["Moy Evaluation"]??"—"} · Activités : {row["Moy Activités"]??row["Moy TP"]??"—"} · Moyenne : {row.Moyenne||"—"} · T1 : {row["Moy. T1"]||"—"} · T2 : {row["Moy. T2"]||"—"} · T3 : {row["Moy. T3"]||"—"}</small>}</div>
          <div className="tones" aria-label="Ton rédactionnel">{modes.map(m=><button key={m.key} type="button" className={"tone "+m.key} title={m.label} aria-label={m.label} aria-pressed={item.tone===m.key} disabled={busy||copyBusy} onClick={()=>selectTone(item,m.key)}><Icon name={m.icon}/></button>)}</div>
        </header>
        <div className="copy-line"><textarea aria-label={"Appréciation de "+row.Nom} rows={compact?2:3} value={item.text} disabled={busy||copyBusy} onChange={e=>patch(item.id,{text:e.target.value})}/><button type="button" className={"copy-button "+(done?"success":"")} disabled={busy||copyBusy||!item.text.trim()||item.text.length>LIMIT} onClick={()=>copy(item)}><Icon name={done?"check":"copy"}/><span>{done?"Copiée":status==="changed"?"Recopier vers Pronote":"Copier vers Pronote"}</span></button></div>
        <footer className="student-footer"><small className={item.text.length>LIMIT?"over-limit":""}>{item.text.length}/{LIMIT} caractères · {done?"Copiée":status==="changed"?"À recopier":item.source==="ia"?"Humanisée IA":item.generated?"Reformulée localement":"Originale"}</small><div><button disabled={busy||copyBusy} onClick={()=>run([item])}>Humaniser</button><button aria-expanded={item.expanded} onClick={()=>patch(item.id,{expanded:!item.expanded})}>Précisions {item.expanded?"▴":"▾"}</button></div></footer>
        {item.error&&<p role="alert" className="over-limit">{item.error}</p>}
        {item.expanded&&<div className="student-details"><p><strong>Originale :</strong> {item.original}</p><div className="observation-tags">{observations.map(([label])=><button key={label} disabled={busy||copyBusy} aria-pressed={item.tags.includes(label)} onClick={()=>patch(item.id,{tags:item.tags.includes(label)?item.tags.filter(x=>x!==label):[...item.tags,label]})}>{label}</button>)}</div><label>Observation libre (locale)<textarea rows="2" value={item.note} disabled={busy||copyBusy} onChange={e=>patch(item.id,{note:e.target.value})}/></label><div className="detail-actions"><button disabled={busy||copyBusy} onClick={()=>run([item])}>Appliquer les précisions et reformuler</button><button disabled={busy||copyBusy} onClick={()=>patch(item.id,{text:item.original,generated:false,source:"original",error:""})}>Restaurer l’originale</button></div></div>}
      </article>
    })}
    {!visible.length&&<p className="empty">Aucun élève dans ce filtre.</p>}
    <button className="subtle" disabled={busy||copyBusy} onClick={()=>setItems(prev=>prev.map(i=>({...i,copied:null})))}>Réinitialiser le suivi des copies</button>
  </section>;
}
