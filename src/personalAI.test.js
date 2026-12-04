import {chooseRoute,rankGemini,personalBatch,autoConnect,DEFAULT_AI} from "./personalAI";
test("la clé personnelle est prioritaire, sinon le service intégré ou le local",()=>{
  expect(chooseRoute(DEFAULT_AI)).toBe("integrated");
  expect(chooseRoute({...DEFAULT_AI,key:"test"})).toBe("personal");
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
    expect(opts.body).toContain("Des résultats satisfaisants.");
    await expect(personalBatch({...DEFAULT_AI,key:"fictive",model:"gemini-3.6-flash-lite"},["Moyenne 15"])).rejects.toThrow();
    expect(global.fetch).toHaveBeenCalledTimes(2);
  }finally{global.fetch=old;}
});
