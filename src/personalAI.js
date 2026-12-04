// Clés personnelles uniquement en mémoire de session React, jamais persistées.
export const PROVIDERS = [
  {id:"gemini",name:"Google Gemini",url:"https://aistudio.google.com/apikey"},
  {id:"openai",name:"OpenAI",url:"https://platform.openai.com/api-keys"},
  {id:"mistral",name:"Mistral AI",url:"https://console.mistral.ai/api-keys/"}
];
const endpoints={gemini:"https://generativelanguage.googleapis.com/v1beta",openai:"https://api.openai.com/v1",mistral:"https://api.mistral.ai/v1"};
export const DEFAULT_AI={provider:"gemini",key:"",model:"",integrated:true,approved:false};
export function chooseRoute(config){return config.key.trim()?"personal":config.integrated?"integrated":"local";}
export function rankGemini(models){
  return models.filter(m=>m.supportedGenerationMethods?.includes("generateContent"))
    .map(m=>m.name?.replace(/^models\//,"")||"")
    .filter(n=>/^gemini-[\w.-]+$/.test(n)&&/flash/i.test(n)&&!/(preview|experimental|exp-|tts|audio|image|live|vision|robotics|omni|latest)/i.test(n))
    .sort((a,b)=>Number(/flash-lite/.test(b))-Number(/flash-lite/.test(a))||b.localeCompare(a,undefined,{numeric:true}));
}
function safeError(status){if(status===429)return Error("Quota IA atteint (429).");if(status===401||status===403)return Error("Clé refusée ou modèle non autorisé ("+status+").");if(status===402)return Error("Crédits IA épuisés.");return Error("Service IA indisponible (HTTP "+status+").");}
async function request(url,options={},signal){
  const abort=new AbortController(),cancel=()=>abort.abort();
  if(signal?.aborted)cancel();else signal?.addEventListener("abort",cancel,{once:true});
  const timer=setTimeout(cancel,40000);
  try{
    const res=await fetch(url,{...options,signal:abort.signal,credentials:"omit",referrerPolicy:"no-referrer"});
    if(!res.ok)throw safeError(res.status);
    return await res.json();
  }catch(e){if(abort.signal.aborted)throw Error(signal?.aborted?"Interrompu.":"Délai IA dépassé.");if(e instanceof TypeError)throw Error("Connexion IA impossible (réseau ou CORS).");throw e;}
  finally{clearTimeout(timer);signal?.removeEventListener("abort",cancel);}
}
function headers(config){return config.provider==="gemini"?{"x-goog-api-key":config.key,"Content-Type":"application/json"}:{Authorization:"Bearer "+config.key,"Content-Type":"application/json"};}
export async function discoverModels(config,signal){
  const base=endpoints[config.provider];if(!base||!config.key.trim())throw Error("Renseignez une clé API.");
  if(config.provider==="gemini"){
    let models=[],page="";
    for(let i=0;i<8;i++){const data=await request(base+"/models?pageSize=100"+(page?"&pageToken="+encodeURIComponent(page):""),{headers:headers(config)},signal);models.push(...(data.models||[]));page=data.nextPageToken;if(!page)break;}
    const ranked=rankGemini(models);if(!ranked.length)throw Error("Aucun modèle Gemini Flash stable compatible détecté.");return ranked;
  }
  const data=await request(base+"/models",{headers:headers(config)},signal);
  const names=(data.data||[]).map(m=>m.id).filter(Boolean);
  const pattern=config.provider==="openai"?/^gpt-(?:\d+(?:\.\d+)?)-(?:mini|nano)(?:-\d{4}-\d{2}-\d{2})?$/:/^mistral-(?:small|medium)(?:-latest|-\d+)?$/;
  const ranked=names.filter(n=>pattern.test(n)).sort((a,b)=>b.localeCompare(a,undefined,{numeric:true}));
  if(!ranked.length)throw Error("Aucun modèle texte léger compatible détecté.");return ranked;
}
const tones=["direct","neutre","bienveillant"];
export function validateVariants(value){
  if(!value||typeof value!=="object")throw Error("Réponse IA non valide.");
  const out={};
  for(const t of tones){const text=typeof value[t]==="string"?value[t].trim():"";if(text&&text.length<=300&&!/\b(on|vous)\b/i.test(text))out[t]=text;}
  if(!Object.keys(out).length)throw Error("Aucune proposition valide (300 caractères maximum).");
  return out;
}
export async function personalBatch(config,templates,signal){
  if(!config.model)throw Error("Testez la clé dans Configuration IA pour sélectionner automatiquement le modèle.");
  if(!Array.isArray(templates)||!templates.length||templates.length>5||templates.some(t=>typeof t!=="string"||!t.trim()||t.length>2000||/[0-9]/.test(t)))throw Error("Modèles de texte non admissibles.");
  const prompt="Tu es un enseignant français. Reformule chaque appréciation générique en trois tons : direct (franc et exigeant), neutre (factuel et équilibré), bienveillant (encourageant). Préserve uniquement les faits donnés, n'invente aucune attitude, aucun effort, aucun nom, aucune note. Français naturel, sans 'on' ni 'vous', 300 caractères maximum par variante. Réponds uniquement en JSON : {\"items\":[{\"id\":0,\"direct\":\"...\",\"neutre\":\"...\",\"bienveillant\":\"...\"}]}. Un objet par entrée, même id. Entrées : "+JSON.stringify(templates.map((text,id)=>({id,text})));
  const base=endpoints[config.provider];let raw;
  if(config.provider==="gemini"){
    const data=await request(base+"/models/"+encodeURIComponent(config.model)+":generateContent",{method:"POST",headers:headers(config),body:JSON.stringify({contents:[{parts:[{text:prompt}]}],generationConfig:{responseMimeType:"application/json",maxOutputTokens:8192}})},signal);
    raw=data.candidates?.[0]?.content?.parts?.filter(p=>!p.thought).map(p=>p.text||"").join("");
  }else{
    const body={model:config.model,messages:[{role:"user",content:prompt}],response_format:{type:"json_object"}};
    if(config.provider==="openai")body.max_completion_tokens=8192;else body.max_tokens=4096;
    const data=await request(base+"/chat/completions",{method:"POST",headers:headers(config),body:JSON.stringify(body)},signal);
    raw=data.choices?.[0]?.message?.content;
  }
  let parsed;try{parsed=JSON.parse(String(raw||"").trim().replace(/^```(?:json)?\s*/i,"").replace(/\s*```$/,""));}catch{throw Error("Réponse IA illisible.");}
  if(!Array.isArray(parsed.items))throw Error("Réponse IA incomplète.");
  // Une entrée absente ou invalide ne doit pas annuler les autres profils du lot.
  return templates.map((_,i)=>{
    const entry=parsed.items.find(x=>x&&x.id===i);
    try{return validateVariants(entry);}catch{return {};}
  });
}
export async function autoConnect(config,signal){
  const models=await discoverModels(config,signal);
  // Ne pas multiplier les appels après un quota atteint : tester au plus trois modèles,
  // uniquement si le modèle précédent est inaccessible, jamais pour contourner un quota.
  let last;
  for(const model of models.slice(0,3)){
    try{const variants=await personalBatch({...config,model},["Des résultats satisfaisants. Les acquis théoriques restent à consolider."],signal);if(Object.keys(variants[0]).length!==3)throw Error("Trois variantes attendues.");return model;}
    catch(e){last=e;if(!/404|403/.test(e.message))throw e;}
  }
  throw last||Error("Aucun modèle compatible.");
}
