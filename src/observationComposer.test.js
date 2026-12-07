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
test("grille complète par classes d'équivalence textuelles : profils, trois tons et 128 sélections",()=>{
 const vals=[null,0,4,8,9,10,11,12,13,14,15,16,17,18,20],unique=new Map();
 for(const m of vals)for(const a of vals)for(const e of vals)for(const att of [null,0,50,100])for(const periods of [[],[8,m],[18,m],[8,null,m]]){
  const base=generateAppreciation(m,a,e,att,periods);
  for(const tone of TONES){const text=localVariant(base,tone);unique.set(text,(unique.get(text)||0)+1);}
 }
 const selections=Array.from({length:128},(_,mask)=>observations.filter((_,i)=>mask&(1<<i)).map(x=>x[0]));
 let logical=0,executed=0;
 for(const [base,count] of unique)for(const tags of selections){
  const plan=composeObservationPlan(base,tags,true);logical+=count;executed++;
  const restored=restoreObservationBase(plan.text,plan);
  if(!plan.text.trim()||restored.base!==base||!restored.intact||/  |undefined|null/.test(plan.text))throw Error(JSON.stringify({base,tags,plan}));
  if(composeObservationPlan(base,[...tags].reverse(),true).text!==plan.text)throw Error("Ordre non déterministe");
  // L'interface refuse une composition dépassant 300 caractères sans modifier le texte courant.
 }
 expect(logical).toBe(20736000);
 expect(executed).toBe(unique.size*128);
},30000);

test("la composition compacte conserve les observations avant un éventuel refus de longueur",()=>{
 const base="Des résultats satisfaisants. "+ "A".repeat(165)+". Reprendre les notions étudiées pour progresser.";
 const plan=composeObservationPlan(base,["Travail sérieux","Participation active"]);
 expect(plan.text).toContain("Travail sérieux et participation active à souligner.");
 expect(restoreObservationBase(plan.text,plan)).toEqual({base,intact:true});
});

test("la compaction d'un modèle local est réversible et ne s'applique pas au texte libre",()=>{
 const base="Des résultats satisfaisants, en progression depuis la période précédente. "+ "A".repeat(145)+". Reprendre les notions étudiées pour progresser.";
 const tags=["Travail sérieux","Participation active"];
 const plan=composeObservationPlan(base,tags,true);
 expect(plan.compacted).toBe(true);
 expect(plan.text.length).toBeLessThanOrEqual(300);
 expect(restoreObservationBase(plan.text,plan)).toEqual({base,intact:true});
 const edited=plan.text.replace("Travail sérieux","Travail remarquable");
 expect(restoreObservationBase(edited,plan)).toEqual({base:edited,intact:false});
 expect(composeObservationPlan(base,tags,false).compacted).toBeUndefined();
});
