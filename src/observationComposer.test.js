import {composeObservationPlan,composeObservations,restoreObservationBase,observations} from "./observationComposer";
import {generateAppreciation} from "./appreciationEngine";
import {localVariant,TONES} from "./humanizerService";
test("regroupement, contrastes et absence de félicitations répétées",()=>{
 expect(composeObservations("Bons résultats.",["Autonomie","Travail sérieux"])).toBe("Bons résultats. Un travail sérieux et une bonne autonomie sont à souligner.");
 expect(composeObservations("Bons résultats.",["Travail sérieux","Travail irrégulier"])).toContain("sérieux, mais gagnerait à être plus régulier");
 expect(composeObservations("Félicitations pour ces résultats !",["Félicitations"])).toBe("Félicitations pour ces résultats !");
});
test("insérer les observations avant le conseil final et préserver les retouches",()=>{
 const base="Des résultats satisfaisants. Reprendre les notions étudiées pour progresser.";
 const plan=composeObservationPlan(base,["Travail sérieux","Félicitations"]);
 expect(plan.text).toBe("Des résultats satisfaisants. Un travail sérieux est à souligner. Reprendre les notions étudiées pour progresser. Félicitations !");
 expect(restoreObservationBase(plan.text,plan)).toEqual({base,intact:true});
 const edited=plan.text.replace("Des résultats satisfaisants","Un bilan satisfaisant");
 expect(restoreObservationBase(edited,plan)).toEqual({base:base.replace("Des résultats satisfaisants","Un bilan satisfaisant"),intact:true});
 const manual=plan.text.replace("Un travail sérieux","Un travail remarquable");
 expect(restoreObservationBase(manual,plan)).toEqual({base:manual,intact:false});
});
test("grille complète par classes d'équivalence textuelles : profils, trois tons et 512 sélections",()=>{
 const vals=[null,0,4,8,9,10,11,12,13,14,15,16,17,18,20],unique=new Map();
 for(const m of vals)for(const a of vals)for(const e of vals)for(const att of [null,0,50,100])for(const periods of [[],[8,m],[18,m],[8,null,m]]){
  const base=generateAppreciation(m,a,e,att,periods);
  for(const tone of TONES){const text=localVariant(base,tone);unique.set(text,(unique.get(text)||0)+1);}
 }
 const selections=Array.from({length:512},(_,mask)=>observations.filter((_,i)=>mask&(1<<i)).map(x=>x[0]));
 let logical=0,executed=0;
 for(const [base,count] of unique)for(const tags of selections){
  const plan=composeObservationPlan(base,tags,true);logical+=count;executed++;
  const restored=restoreObservationBase(plan.text,plan);
  if(!plan.text.trim()||restored.base!==base||!restored.intact||/  |undefined|null/.test(plan.text))throw Error(JSON.stringify({base,tags,plan}));
  if(composeObservationPlan(base,[...tags].reverse(),true).text!==plan.text)throw Error("Ordre non déterministe");
  if(plan.text.length>500)throw Error("La grille de modèles locaux doit tenir dans 500 caractères : "+plan.text);
 }
 expect(logical).toBe(82944000);
 expect(executed).toBe(unique.size*512);
},60000);

test("la composition compacte conserve les observations avant un éventuel refus de longueur",()=>{
 const base="Des résultats satisfaisants. "+ "A".repeat(165)+". Reprendre les notions étudiées pour progresser.";
 const plan=composeObservationPlan(base,["Travail sérieux","Participation active"]);
 expect(plan.text).toContain("Le travail est sérieux et la participation est active.");
 expect(restoreObservationBase(plan.text,plan)).toEqual({base,intact:true});
});

test("la compaction d'un modèle local est réversible et ne s'applique pas au texte libre",()=>{
 const base="Les résultats sont satisfaisants. "+ "A".repeat(365)+". Il faut reprendre les notions étudiées pour progresser.";
 const tags=["Travail sérieux","Participation active"];
 const plan=composeObservationPlan(base,tags,true);
 expect(plan.compacted).toBe(true);
 expect(plan.text.length).toBeLessThanOrEqual(500);
 expect(restoreObservationBase(plan.text,plan)).toEqual({base,intact:true});
 const edited=plan.text.replace("travail est sérieux","travail est remarquable");
 expect(restoreObservationBase(edited,plan)).toEqual({base:edited,intact:false});
 expect(composeObservationPlan(base,tags,false).compacted).toBeUndefined();
});

test("bavardages et comportement sont sélectionnés explicitement, regroupés et réversibles",()=>{
 const base="Les résultats sont bons. Il convient de poursuivre dans cette voie.";
 const plan=composeObservationPlan(base,["Bavardages","Comportement à revoir"]);
 expect(plan.text).toContain("Il faut limiter les bavardages et adopter une attitude plus adaptée en classe.");
 expect(restoreObservationBase(plan.text,plan)).toEqual({base,intact:true});
 expect(composeObservations(base,[])).toBe(base);
 expect(composeObservations(base,["Bavardages"])).not.toContain("comportement");
 expect(composeObservations(base,["Comportement à revoir"])).not.toContain("bavardages");
});

test("les observations négatives modifient le conseil local plutôt que de contredire la conclusion",()=>{
 const base=generateAppreciation(15,15,15,100,[]);
 const plan=composeObservationPlan(base,["Bavardages"],true);
 expect(plan.text).toBe("Les résultats sont bons. Il faut poursuivre ainsi tout en limitant les bavardages.");
 expect(restoreObservationBase(plan.text,plan)).toEqual({base,intact:true});
 const mixed=composeObservationPlan(generateAppreciation(17,17,17,100,[]),["Travail sérieux","Bavardages"],true);
 expect(mixed.text).toContain("le travail est sérieux");
 expect(mixed.text).toContain("tout en limitant les bavardages");
 const low=composeObservationPlan(generateAppreciation(9,9,9,100,[]),["Bavardages","Comportement à revoir"],true);
 expect(low.text).toContain("reprendre les notions étudiées et les activités réalisées");
 expect(low.text).toContain("limitant les bavardages");
 expect(low.text).toContain("le comportement doit être amélioré");
 expect(low.text).toContain("Il est nécessaire de reprendre");
});

test("les félicitations ambiguës restent signalées sans invention ni perte du texte",()=>{
 const base=generateAppreciation(6,6,6,100,[]);
 const plan=composeObservationPlan(base,["Félicitations"],true);
 expect(plan.text).toBe(base);
 expect(plan.warning).toContain("Précisez le motif");
 const down=generateAppreciation(13,13,13,100,[17,13]);
 expect(composeObservationPlan(down,["Progrès observés"],true).warning).toContain("en baisse");
 const plan2=composeObservationPlan(base,["Bavardages"],true);
 expect(plan2.text).toContain("Une reprise approfondie");
 expect(plan2.text).not.toContain(";");
});

test("la participation ne devient pas une concession grammaticale",()=>{
 const base=generateAppreciation(13,13,13,100,[]);
 const plan=composeObservationPlan(base,["Participation active"],true);
 expect(plan.text).toContain("Les résultats sont satisfaisants dans l'ensemble et la participation en classe est appréciée.");
 expect(plan.text).not.toContain("même si");
});
