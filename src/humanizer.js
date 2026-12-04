// Configuration publique (clé anon, jamais une clé de service).
// Le navigateur ne transmet que des textes issus du moteur de règles.
const endpoint = "https://ygdtubxstpdjbnxnkymd.supabase.co/functions/v1/humanize";
const publicKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InlnZHR1YnhzdHBkamJueG5reW1kIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzMyMTg3MjQsImV4cCI6MjA4ODc5NDcyNH0.W3zPMbE1kwal-fFlE14_h05KTbeXT01j0gZPXBStaI4";
export const TONES = ["direct", "neutre", "bienveillant"];
export const LIMIT = 300;

// Ce moteur de secours est déterministe : il ne s'agit pas d'une IA.
export function localVariant(base, tone) {
  let text = base.trim()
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
    .replace(/Cependant, l'appréciation doit être nuancée en tenant compte du taux de présence aux évaluations\./g, "Le bilan reste à nuancer compte tenu des évaluations non réalisées.")
    .replace(/Félicitations pour ton travail\./g, "Félicitations pour ces résultats.")
    .replace(/\s+/g," ");
  if (tone === "direct") text = text.replace(/Il serait souhaitable de/g,"Il faut").replace(/permettra de/g,"doit permettre de").replace(/Des résultats encore fragiles\./g,"Les résultats restent fragiles.");
  if (tone === "bienveillant") text = text.replace(/Les résultats restent insuffisants\./g,"Les acquis restent à renforcer.").replace(/Des résultats encore fragiles\./g,"Des acquis encore à consolider.").replace(/Il est essentiel de/g,"Il serait utile de");
  return text;
}

// Appel à l'ancien Humaniseur : uniquement l'appréciation générée par les règles,
// jamais la ligne élève, ses identifiants, ses notes, ni un texte édité.
export async function humanizeGeneratedTemplate(template, signal) {
  if (typeof template !== "string" || !template.trim() || /[0-9]/.test(template) || template.length > 2000) throw new Error("Modèle de texte non admissible.");
  const res = await fetch(endpoint, {method:"POST", headers:{"Content-Type":"application/json", apikey:publicKey, Authorization:"Bearer "+publicKey}, body:JSON.stringify({text:template}), signal, credentials:"omit", referrerPolicy:"no-referrer"});
  if (!res.ok) throw new Error("Humaniseur indisponible ("+res.status+").");
  const data = await res.json();
  if (data.error) throw new Error("Humaniseur indisponible.");
  const result = {};
  for (const tone of TONES) {
    const value = typeof data[tone] === "string" ? data[tone].trim() : "";
    if (value && value.length <= LIMIT && !/\b(on|vous)\b/i.test(value)) result[tone] = value;
  }
  if (!Object.keys(result).length) throw new Error("Aucune proposition valide (300 caractères maximum).");
  return result;
}
