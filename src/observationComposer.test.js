import {composeObservations,observationSuffix,stripObservationSuffix,observations} from "./observationComposer";
test("les observations regroupent les qualités et nuancent les constats",()=>{
 expect(composeObservations("Bons résultats.",["Autonomie","Travail sérieux"])).toBe("Bons résultats. Un travail sérieux et une bonne autonomie sont à souligner.");
 expect(composeObservations("Bons résultats.",["Travail sérieux","Travail irrégulier"])).toContain("sérieux, mais gagnerait à être plus régulier");
 expect(composeObservations("Félicitations pour ces résultats !",["Félicitations"])).toBe("Félicitations pour ces résultats !");
});
test("les 128 sélections sont réversibles et déterministes",()=>{
 const base="Des résultats satisfaisants.";
 for(let mask=0;mask<128;mask++){
  const tags=observations.filter((_,i)=>mask&(1<<i)).map(([label])=>label);
  const suffix=observationSuffix(base,tags),text=composeObservations(base,tags);
  expect(stripObservationSuffix(text,suffix)).toEqual({base,intact:true});
  expect(composeObservations(base,[...tags].reverse())).toBe(text);
 }
});
test("un suffixe retouché ne doit pas être supprimé",()=>{
 expect(stripObservationSuffix("Bons résultats. Autonomie remarquable.","Une bonne autonomie est à souligner.")).toEqual({base:"Bons résultats. Autonomie remarquable.",intact:false});
});
