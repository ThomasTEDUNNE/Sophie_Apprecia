import { prepareImport, competencyScale, incompatibleLevels, competencyLevel, parseDelimited, score, weightedAverage, inferConfig, buildRows, generateAppreciation, detectColumnSettings, applyColumnDetection } from "./engine";
import { localVariant, humanizeGeneratedTemplate, TONES } from "./humanizerService";

test("CSV français, guillemets, prénom distinct, zéro et données manquantes",()=>{
  const data=parseDelimited('Nom;Prénom;T1;DS 1;Activité 1\r\n"TEST; A";Camille;14,5;8/10;Abs\r\nTEST B;Lou;12,0;N.Not;0\r\nTEST C;Alex;;;X\r\n');
  const rows=buildRows(data,inferConfig(data[0]));
  expect(rows).toHaveLength(3);
  expect(rows[0].Nom).toBe("TEST; A Camille");
  expect(rows[0]["Moy Evaluation"]).toBe("16,00");
  expect(rows[0]["Moy Activités"]).toBe("—");
  expect(rows[1]["Moy Activités"]).toBe("0,00");
  expect(rows[2].Moyenne).toBe("—");
  expect(rows[2]["Appréciation"]).toMatch(/Le manque de résultats/);
  rows.forEach(r=>expect(r["Appréciation"]).not.toContain(r.Nom));
});
test("barèmes, coefficients et statuts",()=>{
  expect(score("8/10")).toBe(16);
  expect(score("0")).toBe(0);
  expect(score("Abs")).toBeNull();
  expect(score("X")).toBeNull();
  expect(score("21",20)).toBeNull();
  expect(weightedAverage([{value:10,weight:1},{value:20,weight:3}])).toBe(17.5);
  expect(weightedAverage([{value:null,weight:1}])).toBeNull();
  expect(parseDelimited("Nom\tNote\nTEST\t12,5")).toEqual([["Nom","Note"],["TEST","12,5"]]);
});
test("les variantes locales des profils historiques respectent la limite de 500 caractères",()=>{
  for(const x of [null,0,9,10,11,12,14,16,18,20])
    for(const y of [null,0,8,10,12,14,16,18,20])
      for(const z of [null,0,10,12,14,16,18])
        for(const p of [null,0,50,100])
          for(const tone of TONES){
            const result=localVariant(generateAppreciation(x,y,z,p,x===null?[]:[x-3,x]),tone);
            expect(result.length).toBeLessThanOrEqual(500);
          }
});
test("appel externe : le corps contient seulement le texte générique",async()=>{
  const old=global.fetch;
  global.fetch=jest.fn().mockResolvedValue({ok:true,json:async()=>({direct:"Une proposition.",neutre:"Une proposition.",bienveillant:"Une proposition."})});
  try {
    await humanizeGeneratedTemplate("Des résultats satisfaisants.");
    expect(JSON.parse(global.fetch.mock.calls[0][1].body)).toEqual({text:"Des résultats satisfaisants."});
    await expect(humanizeGeneratedTemplate("Note 15")).rejects.toThrow();
    expect(global.fetch).toHaveBeenCalledTimes(1);
  } finally {global.fetch=old;}
});

test("barèmes et coefficients Pronote depuis les en-têtes seulement",()=>{
  const raw=[["Nom","Devoir /30","Évaluation","Activité"],["22 élèves","1-/30","2 - / 10",""],["","1","2",""],["FICTIF A","24","8","12"]];
  expect(detectColumnSettings(raw,1,3)).toMatchObject({scale:30,weight:1,detectedScale:true});
  expect(detectColumnSettings(raw,2,3)).toMatchObject({scale:10,weight:2,detectedWeight:true});
  expect(detectColumnSettings(raw,3,3)).toMatchObject({scale:20,weight:1,detectedScale:false});
  expect(detectColumnSettings([["Nom","DS"],["FICTIF","8/10"]],1,1).scale).toBe(20);
  expect(applyColumnDetection({role:"eval",scale:15,manualScale:true,weight:4,manualWeight:true},raw,1,3)).toMatchObject({scale:15,weight:4});
  expect(buildRows(raw,[{role:"name"},{role:"eval",scale:30,weight:1},{role:"eval",scale:10,weight:2},{role:"activity",scale:20,weight:1}],3)[0]["Moy Evaluation"]).toBe("16,00");
});

test("dates et nombres isolés ne deviennent pas des coefficients ni des barèmes",()=>{
  for(const heading of ["12/10","12 / 10","12/12/2026","12-12-2026","2026","15"]){
    expect(detectColumnSettings([["Nom","Devoir"],["",heading],["FICTIF","8"]],1,2)).toMatchObject({scale:20,weight:1,detectedWeight:false,detectedScale:false});
  }
  expect(detectColumnSettings([["Nom","Devoir /20"],["","12/11"],["FICTIF","8"]],1,2)).toMatchObject({scale:20,weight:1});
  expect(detectColumnSettings([["Nom","Devoir"],["","0,5-/40"],["FICTIF","8"]],1,2)).toMatchObject({scale:40,weight:.5});
  expect(detectColumnSettings([["Nom","Devoir"],["","coef 2 /20"],["FICTIF","8"]],1,2)).toMatchObject({scale:20,weight:2});
});

test("Pronote compétences : en-têtes fusionnés, six évaluations, absences et domaines",()=>{
  const header=['22 élèves','Pos.','D1.3 - Langages','D2 - Méthodes','','D4 - Systèmes','','D5 - Monde'];
  const date=['','','12/10/2026','22/09/2026','23/11/2026','12/11/2026','23/11/2026','15/09/2026'];
  const desc=['','','Conception','Parcours','Travail demandé','Structure','Structure','Usages'];
  const pupils=[['FICTIF A','3','A','C','A','A','C','A'],['FICTIF B','','Abs','Abs','Abs','Abs','Abs','Abs'],['FICTIF C','2','C','E','C','E','Abs','C']];
  for(const delim of ['\t',';','    ']){
    const input=[header,date,desc,...pupils].map(r=>r.map(v=>v&&'"'+v+'"').join(delim)).join('\n');
    const {data,first,mode}=prepareImport(input);
    expect(mode).toBe("competencies");expect(first).toBe(3);
    const config=inferConfig(data[0],mode).map((c,i)=>applyColumnDetection(c,data,i,first));
    expect(config.map(c=>c.domain||c.role)).toEqual(["name","ignore","D1.3","D2","D2","D4","D4","D5"]);
    expect(config[2].scale).toBe(4);
    const result=buildRows(data,config,first);
    expect(result).toHaveLength(3);
    expect(result[0].Moyenne).toBe("13,75");
    expect(result[1].Moyenne).toBe("—");
    expect(result[1]["% Présence"]).toBe("0 %");
    expect(result[2].Moyenne).toBe("8,13");
    expect(result[2]["% Présence"]).toBe("83 %");
  }
  expect(competencyLevel("A+")).toBe(4);
  expect(competencyLevel("Abs")).toBeNull();
});
test("import notes inchangé : ligne effectif, métadonnées et décimales",()=>{
  const {data,first,mode}=prepareImport("Nom;T1;DS\n22 élèves;;2-/20\n;;\nFICTIF;13,5;12");
  expect(mode).toBe("notes");expect(first).toBe(2);
  expect(buildRows(data,inferConfig(data[0],mode),first)[0].Moyenne).toBe("13,50");
});


test("échelles 4 et 6 : choix explicite, détection et absence de perte silencieuse",()=>{
  const {data,first,mode}=prepareImport("Nom\tD1\tD2\nFICTIF\tB\tD\nFICTIF 2\tA+\tAbs");
  expect(mode).toBe("competencies");
  expect(competencyScale(data,first)).toBe(6);
  expect(competencyScale(data,first,"4")).toBe(4);
  const six=inferConfig(data[0],mode,6).map((c,i)=>applyColumnDetection(c,data,i,first));
  expect(six[1].scale).toBe(6);
  expect(["E","D","C","B","A","A+"].map(v=>competencyLevel(v,6))).toEqual([1,2,3,4,5,6]);
  expect(buildRows(data,six,first)[0].Moyenne).toBe("10,00");
  expect(buildRows(data,six,first)[1].Moyenne).toBe("20,00");
  const four=inferConfig(data[0],mode,4);
  expect(incompatibleLevels(data,four,first)).toEqual(["B","D"]);
  expect(()=>buildRows(data,four,first)).toThrow(/Modifiez l’échelle/);
  const ambiguous=prepareImport("Nom\tD1\nFICTIF\tA");
  expect(competencyScale(ambiguous.data,ambiguous.first)).toBe(4);
  expect(competencyScale(ambiguous.data,ambiguous.first,"6")).toBe(6);
  expect(buildRows(ambiguous.data,inferConfig(ambiguous.data[0],ambiguous.mode,6),ambiguous.first)[0].Moyenne).toBe("16,67");
});


test("cinq niveaux, échelles personnalisées, symboles inconnus et numériques",()=>{
  const {data,first,mode}=prepareImport("Nom\tD1\tD2\nFICTIF\tB\tD");
  expect(competencyScale(data,first)).toBe(5);
  expect(buildRows(data,inferConfig(data[0],mode,5),first)[0].Moyenne).toBe("12,00");
  const custom=prepareImport("Nom\tD1\tD2\nFICTIF\tMF\tTBM\nFICTIF B\tAbs\tMS");
  expect(custom.mode).toBe("competencies");
  expect(incompatibleLevels(custom.data,inferConfig(custom.data[0],custom.mode),custom.first)).toEqual(["MF","MS","TBM"]);
  const config=inferConfig(custom.data[0],custom.mode,["MI","MF","MS","TBM"]);
  expect(buildRows(custom.data,config,custom.first).map(r=>r.Moyenne)).toEqual(["15,00","15,00"]);
  expect(()=>buildRows(custom.data,inferConfig(custom.data[0],custom.mode,["MI","MI"]),custom.first)).toThrow(/distincts/);
  const nums=prepareImport("Nom\tD1\tD2\nFICTIF\t1\t3","competencies");
  expect(buildRows(nums.data,inferConfig(nums.data[0],nums.mode,["0","1","2","3"]),nums.first)[0].Moyenne).toBe("15,00");
  expect(()=>buildRows(nums.data,inferConfig(nums.data[0],nums.mode,["A","B"]),nums.first)).toThrow(/incompatibles/);
});
