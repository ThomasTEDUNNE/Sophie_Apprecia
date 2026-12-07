
import {classSource,geminiReady,classProfile} from "./classAppreciationSource";
test("la synthèse utilise les textes courants sans les notes ni les identités structurées",()=>{
  expect(classSource([{original:"Ancien texte",text:"Dupont a progressé."},{text:"  "},{text:"Travail sérieux."}],[{Nom:"DUPONT Alice",Moyenne:12},{Nom:"Martin Paul"}])).toBe("[l’élève] a progressé.\nTravail sérieux.");
});
test("seule une clé Gemini personnelle autorise la génération",()=>{
  expect(geminiReady({provider:"gemini",key:""})).toBe(false);
  expect(geminiReady({provider:"openai",key:"test"})).toBe(false);
  expect(geminiReady({provider:"gemini",key:"test"})).toBe(false);
  expect(geminiReady({provider:"gemini",key:"test",model:"gemini-test"})).toBe(true);
});

test("niveau collectif, dispersion, zéro, données absentes et évolution comparable",()=>{
 const profile=classProfile([{Nom:"DUPONT",Moyenne:"16,00","Moy Activités":"18","Moy Evaluation":"14","Moy. T1":"12","Moy. T2":"16"},{Nom:"MARTIN",Moyenne:"0","Moy. T1":"4","Moy. T3":"0"},{Moyenne:"18"},{Moyenne:"8"},{Moyenne:"—"}]);
 expect(profile.moyenne).toBe(10.5);
 expect(profile.niveau).toBe("fragile");
 expect(profile.resultatsContrastes).toBe(true);
 expect(profile.resultatsDisponibles).toBe(4);
 expect(profile.evolution).toEqual({progression:1,baisse:0,stable:0,comparables:1});
 expect(profile.opening).toBe("Le niveau de la classe est fragile, avec des résultats contrastés.");
 expect(JSON.stringify(profile)).not.toMatch(/DUPONT|MARTIN/);
 expect(classProfile([{Moyenne:"—"},{Moyenne:"—"},{Moyenne:"20"}]).niveau).toBeNull();
});
