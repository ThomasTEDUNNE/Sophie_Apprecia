import { parseDelimited, score, weightedAverage, inferConfig, buildRows, generateAppreciation } from "./engine";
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
  expect(rows[2]["Appréciation"]).toMatch(/Trop peu/);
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
test("les variantes locales des profils historiques respectent la limite de 300 caractères",()=>{
  for(const x of [null,0,9,10,11,12,14,16,18,20])
    for(const y of [null,0,8,10,12,14,16,18,20])
      for(const z of [null,0,10,12,14,16,18])
        for(const p of [null,0,50,100])
          for(const tone of TONES){
            const result=localVariant(generateAppreciation(x,y,z,p,x===null?[]:[x-3,x]),tone);
            expect(result.length).toBeLessThanOrEqual(300);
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
