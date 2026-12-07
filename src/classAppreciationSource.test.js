
import {classSource,geminiReady} from "./classAppreciationSource";
test("la synthèse utilise les textes courants sans les notes ni les identités structurées",()=>{
  expect(classSource([{original:"Ancien texte",text:"Dupont a progressé."},{text:"  "},{text:"Travail sérieux."}],[{Nom:"DUPONT Alice",Moyenne:12},{Nom:"Martin Paul"}])).toBe("[l’élève] a progressé.\nTravail sérieux.");
});
test("seule une clé Gemini personnelle autorise la génération",()=>{
  expect(geminiReady({provider:"gemini",key:""})).toBe(false);
  expect(geminiReady({provider:"openai",key:"test"})).toBe(false);
  expect(geminiReady({provider:"gemini",key:"test"})).toBe(false);
  expect(geminiReady({provider:"gemini",key:"test",model:"gemini-test"})).toBe(true);
});
