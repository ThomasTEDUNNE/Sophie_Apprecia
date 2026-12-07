import {generateAppreciation,analyzeAppreciation} from "./appreciationEngine";
import {generateAppreciation as previousAppreciation} from "./appreciationEngineV2";
import {legacyAppreciation} from "./legacyAppreciation";
import {buildRows,inferConfig} from "./engine";
import {localVariant,TONES} from "./humanizerService";

test("comparaison exhaustive : déterminisme, confidentialité et limite Pronote",()=>{
  const values=[null,0,4,8,9,10,11,12,13,14,15,16,17,18,20];
  let count=0,totalOld=0,totalNew=0,totalV2=0;
  for(const m of values)for(const a of values)for(const e of values)for(const attendance of [null,0,50,100])for(const periods of [[],[8,m],[18,m],[8,null,m]]){
    const args=[m,a,e,attendance,periods];
    const out=generateAppreciation(...args);
    const old=legacyAppreciation(m,a,e,attendance,periods.filter(x=>x!==null));
    count++;totalOld+=old.trim().length;totalNew+=out.length;totalV2+=previousAppreciation(...args).length;
    if(!out||out.length>500||(out.match(/[.!?](?= |$)/g)||[]).length!==2||/\d|undefined|null|  | : |consolider les acquis/.test(out)||out!==generateAppreciation(...args))throw Error(JSON.stringify({args,out}));
    for(const tone of TONES)if(localVariant(out,tone).length>500)throw Error("Variante trop longue : "+out);
  }
  expect(count).toBe(54000);
  expect(totalOld).toBeGreaterThan(0);
  expect(totalV2).toBeGreaterThan(0);
  expect(totalNew/count).toBeLessThanOrEqual(300);
});
test("les seuils et les conseils suivent les résultats, sans supposer la nature théorique des évaluations",()=>{
  expect(generateAppreciation(11,12,10,100,[8,11])).toContain("progrès sont encourageants");
  expect(generateAppreciation(12,12,12,100,[16,12])).toContain("en baisse");
  expect(generateAppreciation(18,19,17,100,[])).toContain("félicitations");
  expect(generateAppreciation(17,16,19,100,[])).not.toMatch(/reprendre/i);
  expect(generateAppreciation(13,18,8,100,[])).toMatch(/reprise des notions étudiées|reprendre les notions étudiées/);
  expect(generateAppreciation(13,8,18,100,[])).toContain("reprendre les activités");
  expect(generateAppreciation(12,null,12,100,[])).toMatch(/reprise des notions étudiées|reprendre les notions étudiées/);
  expect(generateAppreciation(12,12,null,100,[])).toMatch(/reprise (régulière )?des activités/);
  expect(generateAppreciation(null,null,null,0,[])).toContain("Aucune évaluation");
  expect(generateAppreciation(null,null,null,null,[])).toContain("Trop peu");
  expect(generateAppreciation(15,null,null,0,[15])).toContain("Aucune évaluation");
  expect(analyzeAppreciation(15,null,null,null,[8,null,15]).trend).toBeNull();
  expect(generateAppreciation(18,null,18,100,[],{noted:1})).not.toContain("félicitations");
});
test("les calculs et les statuts historiques sont inchangés",()=>{
  const raw=[["Nom","T1","T2","DS 1","DS 2","Activité 1"],["FICTIF A","12","14","8/10","10","Abs"],["FICTIF B","","","0","N.Not","X"]];
  const config=inferConfig(raw[0]);config[3].weight=3;
  const rows=buildRows(raw,config);
  expect(rows[0]).toMatchObject({Nom:"FICTIF A","Moy. T1":"12,00","Moy. T2":"14,00","Moy Evaluation":"14,50","Moy Activités":"—","% Présence":"67 %",Moyenne:"14,00"});
  expect(rows[1]).toMatchObject({"Moy Evaluation":"0,00","Moy Activités":"—","% Présence":"100 %",Moyenne:"0,00"});
});

test("une moyenne officielle élevée ne masque pas un domaine renseigné en retrait",()=>{
  expect(generateAppreciation(18,null,8,100,[18])).toContain("des progrès restent possibles");
  expect(generateAppreciation(18,null,8,100,[18])).not.toContain("félicitations");
  expect(generateAppreciation(18,12,12,100,[18])).toContain("des progrès restent nécessaires dans l'ensemble");
  expect(generateAppreciation(8,18,null,100,[8])).toMatch(/résultats dans les activités/);
});

test("les conseils restent universels sans présumer du type d'évaluation ni de travail",()=>{
  expect(generateAppreciation(13,18,8,100,[])).not.toMatch(/exercices corrigés|progresser en évaluation|progresser dans les évaluations/);
  expect(generateAppreciation(13,8,18,100,[])).toContain("reprendre les activités réalisées");
  expect(generateAppreciation(18,null,8,100,[18])).toMatch(/reprise des notions étudiées|reprendre les notions étudiées/);
});

test("les activités gardent une appréciation adaptée au niveau réel",()=>{
  expect(generateAppreciation(13,18,8,100,[])).toMatch(/résultats dans les activités/);
  expect(generateAppreciation(13,16,10,100,[])).toMatch(/résultats dans les activités/);
  expect(generateAppreciation(13,8,18,100,[])).toContain("il ne faut pas négliger les activités");
  expect(generateAppreciation(11,11,11,100,[])).toContain("activités réalisées");
  expect(generateAppreciation(17,16,19,100,[])).not.toMatch(/reprendre/i);
  expect(generateAppreciation(12,null,12,100,[])).not.toContain("activités");
});

test("les activités et les évaluations équilibrées ou contrastées restent visibles",()=>{
 expect(generateAppreciation(15,15,15,100,[])).toContain("Les résultats sont bons dans l'ensemble");
 expect(generateAppreciation(13,18,8,100,[])).toMatch(/résultats dans les activités/);
 expect(generateAppreciation(13,18,8,100,[])).toContain("reprise des notions étudiées");
 expect(generateAppreciation(10,4,0,100,[])).toContain("des activités réalisées");
});

test("phrases rédigées, sans deux-points ni conseil à l'infinitif isolé",()=>{
 expect(generateAppreciation(13,8,18,100,[])).toContain("Pour progresser, il faut reprendre les activités réalisées");
 expect(generateAppreciation(13,18,8,100,[])).toMatch(/reprise des notions étudiées|reprendre les notions étudiées/i);
 expect(generateAppreciation(15,15,15,100,[])).toContain("Les résultats sont bons");
});

test("le cas satisfaisant reste développé en deux phrases sans observation inventée",()=>{
 const text=generateAppreciation(12,null,12,100,[]);
 expect(text.length).toBeGreaterThan(120);
 expect(text.match(/[.!?](?= |$)/g)).toHaveLength(2);
 expect(text).toContain("marge de progression");
 expect(text).not.toMatch(/travail sérieux|participation active|manque de travail/);
});

test("les deux formulations de référence de l'enseignant",()=>{
 expect(generateAppreciation(12,null,12,100,[])).toBe("Les résultats sont satisfaisants dans l'ensemble, même si une marge de progression demeure. Une reprise des notions étudiées permettra de progresser.");
 expect(generateAppreciation(13,8,18,100,[])).toBe("Le bilan est satisfaisant, mais il ne faut pas négliger les activités. Pour progresser, il faut reprendre les activités réalisées et revenir sur les difficultés rencontrées.");
});

test("les bons résultats en baisse appellent un retour au niveau précédent sans inventer de difficulté",()=>{
 expect(generateAppreciation(17,17,17,100,[19,17])).toContain("retrouver le niveau de la période précédente");
});
