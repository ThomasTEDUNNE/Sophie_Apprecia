import {inferConfig,buildRows} from "./engine";
import {schoolPeriod,inferSchoolMode,safePeriodVariant} from "./schoolPeriod";
import {generateAppreciation} from "./appreciationEngine";
import {composeObservationPlan} from "./observationComposer";
import {classProfile} from "./classAppreciationSource";
const setup=(headers,rows,settings={mode:"trimester"})=>buildRows([headers,...rows],inferConfig(headers),1,settings);
test("la période est celle de la classe, même quand un élève n'a pas de moyenne courante",()=>{
  const rows=setup(["Nom","T1","T2","Évaluation"],[["A","16","","12"],["B","12","15","15"],["C","15","",""]]);
  expect(rows[0].schoolPeriod.current).toBe(2);
  expect(rows[0].Moyenne).toBe("12,00");
  expect(rows[0].Appréciation).toMatch(/baisse/);
  expect(rows[1].Appréciation).toMatch(/progression/);
  expect(rows[2].Moyenne).toBe("—");
  expect(classProfile(rows).evolution).toEqual({progression:1,baisse:1,stable:0,comparables:2});
});
test("T2 uniquement et override sans historique : pas de comparaison inventée",()=>{
  const [r]=setup(["Nom","T2","Évaluation"],[["A","14","14"]]);
  expect(r.schoolPeriod).toMatchObject({current:2,final:false,missingHistory:true});
  expect(r.Appréciation).not.toMatch(/période précédente|en progression|en baisse/);
  const [manual]=setup(["Nom","T1","Évaluation"],[["A","12","15"]],{mode:"trimester",override:2});
  expect(manual.Moyenne).toBe("15,00");
  expect(manual.Appréciation).toMatch(/progression/);
});
test("S2 est une fin d'année, T2 ne l'est pas, S3 invalide",()=>{
  const headers=["Nom","Semestre 1","Semestre 2"];
  expect(inferSchoolMode(headers,inferConfig(headers))).toBe("semester");
  expect(schoolPeriod(inferConfig(headers),{mode:"semester"}).final).toBe(true);
  expect(schoolPeriod(inferConfig(headers),{mode:"trimester"}).final).toBe(false);
  expect(()=>setup(["Nom","T3"],[["A","14"]],{mode:"semester"})).toThrow();
});
test("les appréciations de fin d'année ne projettent pas une matière non poursuivie",()=>{
  for(const mode of ["trimester","semester"]){
    const current=mode==="semester"?2:3;
    for(const result of [0,8,11,13,15,17,19,null]){
      const periods=current===3?[12,14,result]:[12,result];
      for(const continues of [false,true]){
        const period={mode,current,final:true,continues};
        const text=generateAppreciation(result,result,result,100,periods,{period,noted:2});
        expect(text.length).toBeLessThanOrEqual(500);
        if(!continues)expect(safePeriodVariant(text,period,text)).toBe(true);
        if(continues&&result!==null)expect(text).toMatch(/année prochaine/);
      }
    }
  }
  const [r]=setup(["Nom","T1","T2","T3"],[["A","10","13","16"]]);
  expect(r.finalTemplates.no).toMatch(/progress(?:é|ion) depuis le début/);
  expect(r.finalTemplates.no).not.toMatch(/année prochaine|poursuivre/);
  expect(r.finalTemplates.yes).toMatch(/année prochaine/);
  expect(safePeriodVariant("Il faut poursuivre l'année prochaine.",r.schoolPeriod,r.finalTemplates.no)).toBe(false);
  expect(composeObservationPlan(r.finalTemplates.no,["Bavardages"],true,r.schoolPeriod).text).toMatch(/bavardages ont gêné/);
});

test("une évolution stable est explicitée seulement avec une référence disponible",()=>{
  const [r]=setup(["Nom","T1","T2"],[["A","14","14,5"]]);
  expect(r.Appréciation).toMatch(/stables par rapport à la période précédente/);
  const [missing]=setup(["Nom","T1","T2"],[["A","","14,5"]]);
  expect(missing.Appréciation).not.toMatch(/stables|progression par rapport|baisse par rapport/);
});
