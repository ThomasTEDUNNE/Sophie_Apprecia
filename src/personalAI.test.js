import {chooseRoute,rankGemini,personalBatch,autoConnect,DEFAULT_AI,generateClassAppreciation} from "./personalAI";
test("la clé personnelle est prioritaire, sinon le service intégré ou le local",()=>{
  expect(chooseRoute(DEFAULT_AI)).toBe("integrated");
  expect(chooseRoute({...DEFAULT_AI,key:"test"})).toBe("integrated");
  expect(chooseRoute({...DEFAULT_AI,key:"test",model:"gemini-test"})).toBe("personal");
  expect(chooseRoute({...DEFAULT_AI,integrated:false})).toBe("local");
});
test("Gemini préfère Flash-Lite stable et exclut les modèles spécialisés",()=>{
  const models=["gemini-3.8-flash","gemini-3.6-flash-lite","gemini-3.8-flash-lite-preview","gemini-3.8-flash-tts","gemini-2.5-flash-lite","gemini-4-pro"].map(name=>({name:"models/"+name,supportedGenerationMethods:["generateContent"]}));
  expect(rankGemini(models)).toEqual(["gemini-3.6-flash-lite","gemini-2.5-flash-lite","gemini-3.8-flash"]);
});
test("la découverte et le test choisissent le modèle sans transmettre de données nominatives",async()=>{
  const old=global.fetch;
  global.fetch=jest.fn().mockResolvedValueOnce({ok:true,json:async()=>({models:[{name:"models/gemini-3.6-flash-lite",supportedGenerationMethods:["generateContent"]}]})}).mockResolvedValueOnce({ok:true,json:async()=>({candidates:[{content:{parts:[{text:JSON.stringify({items:[{id:0,direct:"Bilan solide.",neutre:"Résultats satisfaisants.",bienveillant:"Un bilan encourageant."}]})}]}}]})});
  try{
    expect(await autoConnect({...DEFAULT_AI,key:"fictive"})).toBe("gemini-3.6-flash-lite");
    expect(global.fetch).toHaveBeenCalledTimes(2);
    const [url,opts]=global.fetch.mock.calls[1];expect(url).toContain(":generateContent");expect(url).not.toContain("fictive");expect(opts.headers["x-goog-api-key"]).toBe("fictive");
    expect(opts.body).toContain("Les résultats sont satisfaisants dans l'ensemble.");
    const prompt=JSON.parse(opts.body).contents[0].parts[0].text;
    expect(prompt).toContain("un conseil concret adapté aux résultats");
    expect(prompt).toContain("reprendre les notions étudiées pour progresser");
    expect(prompt).not.toContain("refaire les exercices corrigés");
    expect(prompt).toContain("N’invente".replace("’","'")+" aucun comportement");
    expect(prompt).toContain("140 à 300 caractères");
    expect(prompt).toContain("maximum absolu 500 caractères");
    expect(prompt).toContain("bienveillant");
    await expect(personalBatch({...DEFAULT_AI,key:"fictive",model:"gemini-3.6-flash-lite"},["Moyenne 15"])).rejects.toThrow();
    expect(global.fetch).toHaveBeenCalledTimes(2);
  }finally{global.fetch=old;}
});

test("une réponse incomplète ne détruit pas les autres profils valides",async()=>{
  const old=global.fetch;
  global.fetch=jest.fn().mockResolvedValue({ok:true,json:async()=>({candidates:[{content:{parts:[{text:JSON.stringify({items:[{id:0,direct:"Bilan solide.",neutre:"Résultats satisfaisants.",bienveillant:"Un bilan encourageant."},{id:2,neutre:"Acquis à consolider."}]})}]}}]})});
  try{
    const out=await personalBatch({...DEFAULT_AI,key:"fictive",model:"gemini-test-flash-lite"},["Bilan A.","Bilan B.","Bilan C."]);
    expect(Object.keys(out[0])).toHaveLength(3);
    expect(out[1]).toEqual({});
    expect(out[2]).toEqual({neutre:"Acquis à consolider."});
    expect(global.fetch).toHaveBeenCalledTimes(1);
  }finally{global.fetch=old;}
});


test("synthèse collective : deux formats en un appel, niveau imposé et reprise si invalide",async()=>{
 const old=global.fetch;
 const profile={opening:"Le niveau de la classe est bon.",niveau:"bon",moyenne:14};
 const short=profile.opening+" Les résultats sont encourageants.";
 const long=short+" Les écarts de résultats invitent à poursuivre les efforts.";
 const response=value=>({ok:true,json:async()=>({candidates:[{content:{parts:[{text:JSON.stringify(value)}]}}]})});
 global.fetch=jest.fn().mockResolvedValueOnce(response({short:"Un bilan satisfaisant.",long})).mockResolvedValueOnce(response({short,long}));
 const conf={...DEFAULT_AI,key:"fictive",model:"gemini-test"};
 try{
  expect(await generateClassAppreciation(conf,["Résultats satisfaisants."],undefined,profile)).toEqual({short,long});
  expect(global.fetch).toHaveBeenCalledTimes(2);
  const prompt=JSON.parse(global.fetch.mock.calls[0][1].body).contents[0].parts[0].text;
  expect(prompt).toContain("maximum absolu 180 caractères");
  expect(prompt).toContain("maximum absolu 300 caractères");
  expect(prompt).toContain(profile.opening);
  expect(prompt).toContain("Indicateurs collectifs anonymisés");
  expect(prompt).not.toContain("reprendre les notions étudiées");
  global.fetch.mockReset().mockResolvedValue(response({short,long}));
  expect(await generateClassAppreciation(conf,["Bilan solide."],undefined,profile)).toEqual({short,long});
  expect(global.fetch).toHaveBeenCalledTimes(1);
  global.fetch.mockReset().mockResolvedValue(response({short:profile.opening+" "+"a".repeat(180)+".",long}));
  await expect(generateClassAppreciation(conf,["Bilan solide."],undefined,profile)).rejects.toThrow("180 et 300");
  expect(global.fetch).toHaveBeenCalledTimes(2);
 }finally{global.fetch=old;}
});

test("les précisions cochées sont transmises et une attitude inventée est écartée",async()=>{
  const old=global.fetch;
  global.fetch=jest.fn().mockResolvedValue({ok:true,json:async()=>({candidates:[{content:{parts:[{text:JSON.stringify({items:[
    {id:0,direct:"Bilan solide malgré des bavardages.",neutre:"Bilan correct, bavardages à limiter.",bienveillant:"Bon bilan, sans bavardages ce serait mieux."},
    {id:1,direct:"Bilan solide.",neutre:"Bilan solide malgré des bavardages.",bienveillant:"Bon bilan."}]})}]}}]})});
  try{
    const out=await personalBatch({...DEFAULT_AI,key:"fictive",model:"gemini-test"},["Bilan A.","Bilan B."],undefined,[["Bavardages"],[]]);
    const prompt=JSON.parse(global.fetch.mock.calls[0][1].body).contents[0].parts[0].text;
    expect(prompt).toContain('{"id":0,"text":"Bilan A.","precisions":["Bavardages"]},{"id":1,"text":"Bilan B."}');
    expect(Object.keys(out[0])).toHaveLength(3);
    expect(Object.keys(out[1])).toEqual(["direct","bienveillant"]);
  }finally{global.fetch=old;}
});
