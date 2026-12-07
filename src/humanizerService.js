// Configuration publique (clé anon, jamais une clé de service).
// Le navigateur ne transmet que des textes issus du moteur de règles.
const endpoint = "https://ygdtubxstpdjbnxnkymd.supabase.co/functions/v1/humanize";
const publicKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InlnZHR1YnhzdHBkamJueG5reW1kIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzMyMTg3MjQsImV4cCI6MjA4ODc5NDcyNH0.W3zPMbE1kwal-fFlE14_h05KTbeXT01j0gZPXBStaI4";
export const TONES = ["direct", "neutre", "bienveillant"];
export const LIMIT = 500;

// Ce moteur de secours est déterministe : il ne s'agit pas d'une IA.
export function localVariant(base, tone, period) {
  if(period?.final){
    let finalText=base.trim();
    if(tone==="direct")finalText=finalText.replace(/Il faudra reprendre/g,"Il sera nécessaire de reprendre").replace(/Il faudra poursuivre dans cette voie/g,"Il faudra maintenir cette dynamique");
    if(tone==="bienveillant")finalText=finalText.replace(/marquée par une progression/g,"marquée par une progression encourageante").replace(/Il faudra poursuivre dans cette voie/g,"Cette dynamique mérite d’être poursuivie").replace(/Il faudra reprendre ([^.]+) l’année prochaine\./g,"Une reprise de $1 l’année prochaine sera utile.").replace(/Une reprise de les /g,"Une reprise des ").replace(/notions étudiées et les activités/g,"notions étudiées et des activités");
    return finalText.length<=LIMIT?finalText:base.trim();
  }
  let text = base.trim()
    .replace(/([.!?])(?=\p{Lu})/gu,"$1 ")
    .replace(/sur cette durée/g, "sur cette période")
    .replace(/Excellents résultats obtenus sur cette période\./g, "Excellents résultats sur la période.")
    .replace(/De bons résultats ont été obtenus sur cette période\./g, "De bons résultats sur la période.")
    .replace(/Des résultats moyens ont été obtenus sur cette période\./g, "Un ensemble assez moyen.")
    .replace(/Les résultats obtenus sont fragiles sur cette période\./g, "Des résultats encore fragiles.")
    .replace(/Les résultats attendus n'ont pas été atteints sur cette période\./g, "Les résultats restent insuffisants.")
    .replace(/Excellentes performances dans les activités\./g, "Excellents résultats dans les activités.")
    .replace(/Bonnes performances dans les activités\./g, "De bons résultats dans les activités.")
    .replace(/Performances moyennes dans les activités\./g, "Des résultats moyens dans les activités.")
    .replace(/Performances fragiles dans les activités\./g, "Des acquis fragiles dans les activités.")
    .replace(/Les attentes dans les activités n'ont pas été atteintes\./g,"Les acquis en activités restent insuffisants.")
    .replace(/En progression par rapport à la période précédente\./g,"En progression depuis la période précédente.")
    .replace(/Baisse par rapport à la période précédente\./g,"Des résultats en baisse depuis la période précédente.")
    .replace(/Le bilan reste à nuancer compte tenu des évaluations signalées comme absentes\./g,"Bilan à nuancer : des évaluations non réalisées.")
    .replace(/Félicitations pour ton travail\./g, "Félicitations pour ces résultats.")
    .replace(/Investis un peu plus de temps dans les activités[^.]*\./g,"Il reste à consolider les acquis en activités.")
    .replace(/Renforce tes compétences dans les activités[^.]*\./g,"Il reste à consolider les acquis en activités.")
    .replace(/Travaille davantage sur les activités[^.]*\./g,"Les acquis en activités restent à consolider.")
    .replace(/Revois sérieusement les bases des activités[^.]*\./g,"Il faut reprendre les bases en activités.")
    .replace(/Concentre-toi sur les concepts théoriques[^.]*\./g,"Il reste à renforcer les connaissances théoriques.")
    .replace(/Continue à travailler régulièrement[^.]*\./g,"Il faut poursuivre dans cette voie.")
    .replace(/Consacre un peu plus de temps aux activités[^.]*\./g,"Il reste à consolider les acquis en activités.")
    .replace(/Un effort supplémentaire en activité[^.]*\./g,"Il reste à consolider les acquis en activités.")
    .replace(/Il est important de renforcer tes compétences dans les activités[^.]*\./g,"Les acquis en activités doivent être consolidés.")
    .replace(/Intéresse-toi davantage à la théorie[^.]*\./g,"Les acquis théoriques restent à consolider.")
    .replace(/Intensifie tes révisions théoriques[^.]*\./g,"Il faut approfondir les connaissances théoriques.")
    .replace(/Un travail plus régulier[^.]*te permettra[^.]*\./g,"Il reste à consolider les acquis.")
    .replace(/Un renforcement des compétences en activité[^.]*\./g,"Les acquis en activités restent à renforcer.")
    .replace(/Consacre plus de temps à l'étude et à la pratique[^.]*\./g,"Il reste à consolider les acquis théoriques et pratiques.")
    .replace(/Revois tes bases théoriques[^.]*\./g,"Il faut reprendre les bases théoriques.")
    .replace(/Redouble d’efforts en théorie[^.]*\./g,"Les connaissances théoriques doivent être renforcées.")
    .replace(/Revois les bases[^.]*\./g,"Il faut reprendre les bases.")
    .replace(/Il est essentiel de revoir tes bases théoriques[^.]*\./g,"Il faut reprendre les bases théoriques.")
    .replace(/Concentre-toi sur la théorie[^.]*\./g,"Les connaissances théoriques restent à consolider.")
    .replace(/Renforce ton travail[^.]*\./g,"Les acquis restent à renforcer.")
    .replace(/Revois sérieusement tes bases théoriques et pratiques[^.]*\./g,"Il faut reprendre les bases théoriques et pratiques.")
    .replace(/\s+/g," ").trim();
  if (tone === "direct") text = text.replace(/Il reste à/g,"Il faut").replace(/Les acquis théoriques restent à consolider/g,"Les acquis théoriques doivent être consolidés").replace(/Les connaissances théoriques restent à consolider/g,"Les connaissances théoriques doivent être consolidées").replace(/Les acquis en activités restent à consolider/g,"Les acquis en activités doivent être consolidés").replace(/Des résultats encore fragiles\./g,"Les résultats restent fragiles.");
  if (tone === "bienveillant") text = text.replace(/Les résultats restent insuffisants\./g,"Les acquis restent à renforcer.").replace(/Des résultats encore fragiles\./g,"Des acquis encore à consolider.").replace(/Il faut reprendre les bases/g,"La reprise des bases favorisera la progression :").replace(/progression : théoriques et pratiques/g,"progression en théorie et en pratique").replace(/progression : théoriques/g,"progression en théorie").replace(/progression : en activités/g,"progression dans les activités").replace(/progression :\./g,"progression.").replace(/Il faut poursuivre dans cette voie\./g,"Une dynamique à poursuivre.").replace(/Il faut approfondir les connaissances théoriques\./g,"Approfondir les connaissances théoriques permettra de progresser.");
  // Les nouveaux textes restent utilisables sans service externe, avec des nuances sobres.
  if(tone==="direct")text=text.replace(/Pour progresser, il faut reprendre les activités réalisées\./g,"Il faut reprendre les activités réalisées pour progresser.").replace(/Il convient de poursuivre dans cette voie\./g,"Il faut poursuivre dans cette voie.").replace(/La reprise des activités aidera à consolider les acquis\./g,"Il faut reprendre les activités pour consolider les acquis.");
  if(tone==="bienveillant")text=text.replace(/Il faut reprendre les notions étudiées pour progresser\./g,"La reprise des notions étudiées aidera à progresser.").replace(/Pour progresser, il faut reprendre les activités réalisées\./g,"La reprise des activités réalisées aidera à progresser.").replace(/Il faut reprendre les notions et les activités réalisées pour progresser\./g,"La reprise des notions et des activités aidera à progresser.").replace(/Il faut reprendre les notions étudiées pour consolider les acquis\./g,"La reprise des notions étudiées aidera à consolider les acquis.").replace(/Il convient de poursuivre dans cette voie\./g,"Il est souhaitable de poursuivre dans cette voie.");
  if(tone==="direct")text=text.replace(/Pour progresser davantage, il faut reprendre régulièrement les notions étudiées afin de consolider les acquis\./g,"Il faut reprendre régulièrement les notions étudiées pour consolider les acquis et progresser.").replace(/Une reprise régulière des notions étudiées permettra de consolider les acquis et d'améliorer les résultats\./g,"Il faut reprendre régulièrement les notions étudiées pour consolider les acquis et améliorer les résultats.");
  if(tone==="bienveillant")text=text.replace(/Pour progresser davantage, il faut reprendre régulièrement les notions étudiées afin de consolider les acquis\./g,"La reprise régulière des notions étudiées permettra de consolider les acquis et de progresser davantage.").replace(/Pour progresser, il faut reprendre les activités réalisées et revenir sur les difficultés rencontrées\./g,"La reprise des activités réalisées permettra de surmonter les difficultés et de progresser.");
  if(tone==="direct")text=text.replace(/Une reprise des notions étudiées permettra de consolider les acquis et d'améliorer les résultats\./g,"Il faut reprendre les notions étudiées pour consolider les acquis et améliorer les résultats.").replace(/Une reprise des notions étudiées et des activités réalisées permettra de consolider les acquis et de progresser\./g,"Il faut reprendre les notions étudiées et les activités réalisées pour consolider les acquis.").replace(/Pour progresser, il faut reprendre les activités réalisées et revenir sur les difficultés rencontrées\./g,"Il faut reprendre les activités réalisées et revenir sur les difficultés rencontrées pour progresser.");
  if(tone==="bienveillant")text=text.replace(/Une reprise des notions étudiées permettra de consolider les acquis et d'améliorer les résultats\./g,"La reprise des notions étudiées aidera à consolider les acquis et à progresser.").replace(/Pour progresser, il faut reprendre les activités réalisées et revenir sur les difficultés rencontrées\./g,"La reprise des activités réalisées permettra de surmonter les difficultés et de progresser.").replace(/Ces résultats méritent des félicitations et il faut poursuivre dans cette voie\./g,"Ces résultats méritent des félicitations et il convient de poursuivre dans cette voie.");
  if(tone==="direct")text=text.replace(/Une reprise des notions étudiées permettra de progresser\./g,"Il faut reprendre les notions étudiées pour progresser.").replace(/Une reprise des notions étudiées et des activités réalisées permettra de progresser\./g,"Il faut reprendre les notions étudiées et les activités réalisées pour progresser.");
  if(tone==="bienveillant")text=text.replace(/Une reprise des notions étudiées permettra de progresser\./g,"La reprise des notions étudiées aidera à progresser.").replace(/Une reprise des notions étudiées et des activités réalisées permettra de progresser\./g,"La reprise des notions et des activités aidera à progresser.");
  return text.length<=LIMIT?text:base.trim();
}

// Appel à l'ancien Humaniseur : uniquement l'appréciation générée par les règles,
// jamais la ligne élève, ses identifiants, ses notes, ni un texte édité.
export async function humanizeGeneratedTemplate(template, signal) {
  if (typeof template !== "string" || !template.trim() || /[0-9]/.test(template) || template.length > 2000) throw new Error("Modèle de texte non admissible.");
  const abort=new AbortController();
  const onAbort=()=>abort.abort();
  if(signal?.aborted)abort.abort();else signal?.addEventListener("abort",onAbort,{once:true});
  const timer=setTimeout(()=>abort.abort(),35000);
  let data;
  try {
    const res=await fetch(endpoint,{method:"POST",headers:{"Content-Type":"application/json",apikey:publicKey,Authorization:"Bearer "+publicKey},body:JSON.stringify({text:template}),signal:abort.signal,credentials:"omit",referrerPolicy:"no-referrer"});
    if(!res.ok){
      const detail=await res.json().catch(()=>({}));
      const msg=String(detail.error??detail.message??"");
      if(res.status===401||res.status===403)throw Error("Accès IA refusé ("+res.status+"). Vérifiez la configuration Supabase.");
      if(res.status===429||/trop de requêtes/i.test(msg))throw Error("Quota IA ou limite de requêtes atteint. Réessayez plus tard.");
      if(res.status===402||/crédits épuisés/i.test(msg))throw Error("Crédits Lovable IA épuisés.");
      if(/LOVABLE_API_KEY/i.test(msg))throw Error("Clé serveur Lovable non configurée.");
      if(res.status===404)throw Error("Fonction Supabase humanize introuvable (404).");
      throw Error("Humaniseur indisponible (HTTP "+res.status+").");
    }
    data=await res.json();
    if(data.error)throw Error("Le service IA a retourné une erreur.");
  } catch(e) {
    if(abort.signal.aborted)throw Error(signal?.aborted?"Reformulation interrompue.":"Délai IA dépassé (35 s).");
    if(e instanceof TypeError)throw Error("Connexion IA impossible (réseau ou CORS).");
    throw e;
  } finally {clearTimeout(timer);signal?.removeEventListener("abort",onAbort);}
  const result = {};
  for (const tone of TONES) {
    const value = typeof data[tone] === "string" ? data[tone].trim() : "";
    if (value && value.length <= LIMIT && !/\b(on|vous)\b/i.test(value)) result[tone] = value;
  }
  if (!Object.keys(result).length) throw new Error("Aucune proposition valide (500 caractères maximum).");
  return result;
}
