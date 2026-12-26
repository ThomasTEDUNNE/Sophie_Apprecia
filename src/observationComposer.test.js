import {EXCLUSIVE,effectiveTags,mentionedTags,composeObservationPlan,composeObservations,restoreObservationBase,observations} from "./observationComposer";
import {generateAppreciation} from "./appreciationEngine";
import {localVariant,TONES} from "./humanizerService";
test("regroupement, contrastes et absence de félicitations répétées",()=>{
 expect(composeObservations("Bons résultats.",["Autonomie","Travail sérieux"])).toBe("Bons résultats. Un travail sérieux et une bonne autonomie sont à souligner.");
 expect(composeObservations("Bons résultats.",["Travail sérieux","Travail irrégulier"])).toContain("Le travail est sérieux, mais la régularité doit être renforcée.");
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
test("grille complète par classes d'équivalence textuelles : profils, trois tons et sélections possibles",()=>{
 const vals=[null,0,4,8,9,10,11,12,13,14,15,16,17,18,20],unique=new Map();
 for(const m of vals)for(const a of vals)for(const e of vals)for(const att of [null,0,50,100])for(const periods of [[],[8,m],[18,m],[8,null,m]]){
  const base=generateAppreciation(m,a,e,att,periods);
  for(const tone of TONES){const text=localVariant(base,tone);unique.set(text,(unique.get(text)||0)+1);}
 }
 const selections=Array.from({length:1<<observations.length},(_,mask)=>observations.filter((_,i)=>mask&(1<<i)).map(x=>x[0])).filter(tags=>!tags.some(t=>(EXCLUSIVE[t]||[]).some(x=>tags.includes(x))));
 expect(selections).toHaveLength(1152);
 let executed=0;
 for(const base of unique.keys())for(const tags of selections){
  const plan=composeObservationPlan(base,tags,true);executed++;
  const restored=restoreObservationBase(plan.text,plan);
  if(!plan.text.trim()||restored.base!==base||!restored.intact||/  |undefined|null|\.\.| et et |toutefois[^]*toutefois|, mais [^.]*, mais /i.test(plan.text))throw Error(JSON.stringify({base,tags,plan}));
  if(composeObservationPlan(base,[...tags].reverse(),true).text!==plan.text)throw Error("Ordre non déterministe");
  if(plan.text.length>500)throw Error("La grille de modèles locaux doit tenir dans 500 caractères : "+plan.text);
 }
 expect(executed).toBe(unique.size*1152);
},60000);

test("bavardages et comportement sont sélectionnés explicitement, regroupés et réversibles",()=>{
 const base="Les résultats sont bons. Il convient de poursuivre dans cette voie.";
 const plan=composeObservationPlan(base,["Bavardages","Comportement à revoir"]);
 expect(plan.text).toContain("Les bavardages doivent être limités et le comportement en classe amélioré.");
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
 expect(mixed.text).toContain("Un travail sérieux est à souligner.");
 expect(mixed.text).toContain("tout en limitant les bavardages");
 const low=composeObservationPlan(generateAppreciation(9,9,9,100,[]),["Bavardages","Comportement à revoir"],true);
 expect(low.text).toContain("reprendre les notions étudiées et les activités réalisées");
 expect(low.text).toContain("Les bavardages doivent être limités et le comportement en classe amélioré.");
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
 expect(plan.text).toContain("Les résultats sont satisfaisants dans l'ensemble. La participation active en classe est appréciée.");
 expect(plan.text).not.toContain("même si");
});

test("les observations forment leurs propres phrases au lieu de s'accrocher au bilan",()=>{
 const text=composeObservationPlan(generateAppreciation(13,9,16,100,[]),["Travail sérieux","Bavardages"],true).text;
 expect(text).toBe("Le bilan est satisfaisant, mais il ne faut pas négliger les activités. Le travail est sérieux. Toutefois, les bavardages doivent être limités. Pour progresser, il faut reprendre les activités réalisées et revenir sur les difficultés rencontrées.");
 const all=composeObservationPlan(generateAppreciation(15,15,15,100,[]),["Travail irrégulier","Concentration à renforcer","Bavardages","Comportement à revoir"],true).text;
 expect(all).toBe("Les résultats sont bons. Les bavardages doivent être limités et le comportement en classe amélioré. Il faut maintenir ce niveau tout en gagnant en régularité et en concentration.");
});
test("dans un texte de l'IA, les observations précèdent la phrase finale",()=>{
 const base="Le trimestre est solide. Continuer sur cette lancée sera payant.";
 const plan=composeObservationPlan(base,["Bavardages"]);
 expect(plan.text).toBe("Le trimestre est solide. Les bavardages doivent être limités. Continuer sur cette lancée sera payant.");
 expect(restoreObservationBase(plan.text,plan)).toEqual({base,intact:true});
});
test("les précisions transmises et retrouvées sont contrôlées",()=>{
 expect(effectiveTags("Les résultats restent fragiles.",["Bavardages","Félicitations"])).toEqual(["Bavardages"]);
 expect(mentionedTags("Bon trimestre malgré des bavardages.",["Bavardages","Autonomie"])).toEqual(["Bavardages"]);
});
