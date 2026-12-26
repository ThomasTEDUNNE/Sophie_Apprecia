import React, { act } from "react";
import { createRoot } from "react-dom/client";
import Humanizer from "./Humanizer";
import { humanizeGeneratedTemplate } from "./humanizerService";
import {personalBatch,DEFAULT_AI} from "./personalAI";
jest.mock("./personalAI",()=>({...jest.requireActual("./personalAI"),personalBatch:jest.fn()}));

jest.mock("./humanizerService",()=>({
  LIMIT:500,
  localVariant:()=> "Résultats satisfaisants en local.",
  humanizeGeneratedTemplate:jest.fn().mockResolvedValue({direct:"Les acquis doivent être renforcés.",neutre:"Un trimestre satisfaisant.",bienveillant:"Un bilan encourageant."})
}));

let root,host,confirm;
beforeEach(async()=>{
  global.IS_REACT_ACT_ENVIRONMENT=true;
  confirm=jest.spyOn(window,"confirm").mockReturnValue(true);
  humanizeGeneratedTemplate.mockReset();
  humanizeGeneratedTemplate.mockResolvedValue({direct:"Les acquis doivent être renforcés.",neutre:"Un trimestre satisfaisant.",bienveillant:"Un bilan encourageant."});
  host=document.createElement("div");document.body.appendChild(host);root=createRoot(host);
  await act(async()=>root.render(<Humanizer rows={[{Nom:"IDENTITE FICTIVE","Appréciation":"Résultats satisfaisants."}]}/>));
});
afterEach(async()=>{
  await act(async()=>root.unmount());host.remove();confirm.mockRestore();delete global.IS_REACT_ACT_ENVIRONMENT;
});
async function click(el){await act(async()=>{el.click();});}
const value=()=>host.querySelector("textarea").value;
test("un clic sur le ton équilibré déjà sélectionné déclenche l’IA ; le mode local ne l'appelle pas",async()=>{
  expect(host.querySelector('[aria-label="SOPHIE Local"]').getAttribute("aria-pressed")).toBe("true");
  expect(host.querySelector('[aria-label="Équilibré"]').getAttribute("aria-pressed")).toBe("false");
  await click(host.querySelector('[aria-label="Équilibré"]'));
  expect(humanizeGeneratedTemplate).toHaveBeenCalledTimes(1);
  expect(humanizeGeneratedTemplate.mock.calls[0][0]).toBe("Résultats satisfaisants.");
  expect(value()).toBe("Un trimestre satisfaisant.");
  await click(host.querySelector('[aria-label="SOPHIE Local"]'));
  expect(humanizeGeneratedTemplate).toHaveBeenCalledTimes(1);
  expect(value()).toBe("Résultats satisfaisants en local.");
});
test("les précisions s’ajoutent et se retirent immédiatement, même hors ordre",async()=>{
  const chip=label=>[...host.querySelectorAll(".observation-tags button")].find(b=>b.textContent.includes(label));
  await click(chip("Autonomie"));
  await click(chip("Félicitations"));
  expect(value()).toBe("Résultats satisfaisants. Une bonne autonomie est à souligner. Félicitations !");
  await click(chip("Autonomie"));
  expect(value()).toBe("Résultats satisfaisants. Félicitations !");
  expect(humanizeGeneratedTemplate).not.toHaveBeenCalled();
  expect(host.querySelectorAll("textarea")).toHaveLength(1);
});

test("le service historique ne reçoit aucun nouvel appel en changeant les trois tons ou après retour local",async()=>{
  await click(host.querySelector('[aria-label="Équilibré"]'));
  await click(host.querySelector('[aria-label="Direct"]'));
  expect(value()).toBe("Les acquis doivent être renforcés.");
  await click(host.querySelector('[aria-label="Bienveillant"]'));
  expect(value()).toBe("Un bilan encourageant.");
  await click(host.querySelector('[aria-label="SOPHIE Local"]'));
  await click(host.querySelector('[aria-label="Équilibré"]'));
  expect(value()).toBe("Un trimestre satisfaisant.");
  expect(humanizeGeneratedTemplate).toHaveBeenCalledTimes(1);
});
test("12 profils, 3 lots personnels, progression réelle et changement de ton sans réseau",async()=>{
  const rows=Array.from({length:12},(_,i)=>({Nom:"FICTIF "+i,"Appréciation":"Résultats satisfaisants "+String.fromCharCode(65+i)+"."}));
  const ai={...DEFAULT_AI,key:"fictive",model:"gemini-test-flash-lite"};
  await act(async()=>root.render(<Humanizer key="batch" rows={rows} ai={ai}/>));
  const result=group=>group.map(()=>({direct:"Bilan solide.",neutre:"Résultats satisfaisants.",bienveillant:"Un bilan encourageant."}));
  let resolveFirst;
  personalBatch.mockReset();
  personalBatch.mockImplementationOnce((config,group)=>new Promise(resolve=>{resolveFirst=()=>resolve(result(group));}));
  personalBatch.mockImplementation(async(config,group)=>result(group));
  const launch=[...host.querySelectorAll("button")].find(b=>b.textContent.includes("Humaniser la classe"));
  await click(launch);
  expect(document.querySelector('[role="dialog"]')).not.toBeNull();
  expect(personalBatch).toHaveBeenCalledTimes(1);
  expect(document.querySelector('[aria-label="Traitement de la classe"]').getAttribute("aria-valuenow")).toBe("0");
  await act(async()=>resolveFirst());
  expect(personalBatch.mock.calls.map(c=>c[1].length)).toEqual([5,5,2]);
  expect(document.querySelector('[role="dialog"]')).toBeNull();
  expect(host.querySelectorAll("textarea")).toHaveLength(12);
  await click(host.querySelector('[aria-label="Direct"]'));
  expect(value()).toBe("Bilan solide.");
  await click(host.querySelector('[aria-label="Bienveillant"]'));
  expect(value()).toBe("Un bilan encourageant.");
  await click(launch);
  expect(personalBatch).toHaveBeenCalledTimes(3);
  expect(humanizeGeneratedTemplate).not.toHaveBeenCalled();
});

test("quota : relance ciblée d'un élève sans modifier les autres",async()=>{
  const rows=Array.from({length:7},(_,i)=>({Nom:"FICTIF "+i,"Appréciation":"Résultats "+String.fromCharCode(65+i)+"."}));
  const ai={...DEFAULT_AI,key:"fictive",model:"gemini-test-flash-lite"};
  await act(async()=>root.render(<Humanizer key="retry" rows={rows} ai={ai}/>));
  const result=group=>group.map(()=>({direct:"Bilan solide.",neutre:"Résultats satisfaisants.",bienveillant:"Un bilan encourageant."}));
  personalBatch.mockReset();
  personalBatch.mockImplementationOnce(async(config,group)=>result(group)).mockRejectedValueOnce(Error("Quota IA atteint (429)."));
  await click([...host.querySelectorAll("button")].find(b=>b.textContent.includes("Humaniser la classe")));
  const cards=[...host.querySelectorAll(".student-card")];
  expect(cards[0].querySelector(".retry-ai")).toBeNull();
  expect(cards[5].querySelector(".retry-ai")).not.toBeNull();
  const old=cards[0].querySelector("textarea").value;
  await click(cards[5].querySelector('[aria-label="Direct"]'));
  expect(personalBatch).toHaveBeenCalledTimes(2);
  personalBatch.mockRejectedValueOnce(Error("Quota IA atteint (429)."));
  const beforeRetry=cards[5].querySelector("textarea").value;
  await click(cards[5].querySelector(".retry-ai"));
  expect(cards[5].querySelector("textarea").value).toBe(beforeRetry);
  personalBatch.mockImplementationOnce(async(config,group)=>result(group));
  await click(cards[5].querySelector(".retry-ai"));
  expect(personalBatch.mock.calls[3][1]).toEqual(["Résultats F."]);
  expect(cards[5].querySelector("textarea").value).toBe("Bilan solide.");
  expect(cards[5].querySelector(".retry-ai")).toBeNull();
  expect(cards[6].querySelector(".retry-ai")).not.toBeNull();
  expect(cards[0].querySelector("textarea").value).toBe(old);
});

test("relance collective : seuls les profils incomplets sont envoyés, en lots",async()=>{
  const rows=Array.from({length:12},(_,i)=>({Nom:"FICTIF "+i,"Appréciation":"Résultats "+String.fromCharCode(65+i)+"."}));
  const ai={...DEFAULT_AI,key:"fictive",model:"gemini-test-flash-lite"};
  await act(async()=>root.render(<Humanizer key="bulk-retry" rows={rows} ai={ai}/>));
  const result=group=>group.map(()=>({direct:"Bilan solide.",neutre:"Résultats satisfaisants.",bienveillant:"Un bilan encourageant."}));
  personalBatch.mockReset();
  personalBatch.mockImplementationOnce(async(config,group)=>result(group)).mockRejectedValueOnce(Error("Quota IA atteint (429)."));
  await click([...host.querySelectorAll("button")].find(b=>b.textContent.includes("Humaniser la classe")));
  expect(personalBatch).toHaveBeenCalledTimes(2);
  const retry=[...host.querySelectorAll("button")].find(b=>b.textContent.includes("Relancer les élèves incomplets"));
  expect(retry.textContent).toContain("(7)");
  await click([...host.querySelectorAll("button")].find(b=>b.textContent==="IA incomplète"));
  expect(host.querySelectorAll(".student-card")).toHaveLength(7);
  personalBatch.mockImplementation(async(config,group)=>result(group));
  await click(retry);
  expect(personalBatch.mock.calls.slice(2).map(c=>c[1])).toEqual([["Résultats F.","Résultats G.","Résultats H.","Résultats I.","Résultats J."],["Résultats K.","Résultats L."]]);
  expect(host.querySelectorAll(".student-card")).toHaveLength(0);
  expect(retry.disabled).toBe(true);
  await click([...host.querySelectorAll("button")].find(b=>b.textContent==="Tous"));
  expect(host.querySelectorAll(".student-card")).toHaveLength(12);
  expect(host.querySelectorAll(".retry-ai")).toHaveLength(0);
});

test("sans clé personnelle aucun traitement par lots n’est proposé, mais les trois tons restent accessibles individuellement",async()=>{
  const rows=[{Nom:"FICTIF A","Appréciation":"Résultats satisfaisants."},{Nom:"FICTIF B","Appréciation":"Des acquis à consolider."}];
  const configure=jest.fn();
  await act(async()=>root.render(<Humanizer key="no-batch" rows={rows} onConfigure={configure}/>));
  const buttons=()=>[...host.querySelectorAll(".action-group button")];
  expect(buttons().some(b=>b.textContent.includes("Humaniser la classe")||b.textContent.includes("Relancer les élèves")||b.textContent.includes("SOPHIE (Local)"))).toBe(false);
  await click(buttons().find(b=>b.textContent.includes("Configurer une IA")));
  expect(configure).toHaveBeenCalledTimes(1);
  expect(humanizeGeneratedTemplate).not.toHaveBeenCalled();
  await click(host.querySelector('[aria-label="Direct"]'));
  expect(humanizeGeneratedTemplate).toHaveBeenCalledTimes(1);
  expect(host.querySelectorAll("textarea")[1].value).toBe("Des acquis à consolider.");
  expect(buttons().some(b=>b.textContent.includes("Relancer les élèves"))).toBe(false);
  await act(async()=>root.render(<Humanizer key="no-batch" rows={rows} ai={{...DEFAULT_AI,key:"fictive"}}/>));
  expect(buttons().some(b=>b.textContent.includes("Humaniser la classe")||b.textContent.includes("Relancer les élèves"))).toBe(false);
  await act(async()=>root.render(<Humanizer key="no-batch" rows={rows} ai={{...DEFAULT_AI,key:"fictive",model:"gemini-test"}}/>));
  expect(buttons().some(b=>b.textContent.includes("Humaniser la classe")||b.textContent.includes("Relancer les élèves"))).toBe(true);
  await act(async()=>root.render(<Humanizer key="no-batch" rows={rows} ai={{...DEFAULT_AI,integrated:false}}/>));
  expect(buttons().some(b=>b.textContent.includes("Humaniser la classe")||b.textContent.includes("Relancer les élèves"))).toBe(false);
});

test("les observations se combinent sans réseau et restent réversibles après changement de ton",async()=>{
  const chip=label=>[...host.querySelectorAll(".observation-tags button")].find(b=>b.textContent.includes(label));
  await click(chip("Travail sérieux"));await click(chip("Participation active"));await click(chip("Autonomie"));
  expect(value()).toBe("Résultats satisfaisants. Un travail sérieux, une participation active et une bonne autonomie sont à souligner.");
  await click(chip("Participation active"));
  expect(value()).toBe("Résultats satisfaisants. Un travail sérieux et une bonne autonomie sont à souligner.");
  expect(humanizeGeneratedTemplate).not.toHaveBeenCalled();
  await click(host.querySelector('[aria-label="Équilibré"]'));
  expect(humanizeGeneratedTemplate.mock.calls[0][0]).toBe("Résultats satisfaisants.");
  expect(value()).toBe("Un trimestre satisfaisant. Un travail sérieux et une bonne autonomie sont à souligner.");
  await click(chip("Travail sérieux"));await click(chip("Autonomie"));
  expect(value()).toBe("Un trimestre satisfaisant.");
});

test("les observations restent intégrées au texte et ne dépassent jamais la limite",async()=>{
 const base="Des résultats satisfaisants. Reprendre les notions étudiées pour progresser.";
 await act(async()=>root.render(<Humanizer key="grammar" rows={[{Nom:"FICTIF","Appréciation":base}]}/>));
 const chip=label=>[...host.querySelectorAll(".observation-tags button")].find(b=>b.textContent.includes(label));
 await click(chip("Travail sérieux"));
 expect(value()).toBe("Des résultats satisfaisants. Un travail sérieux est à souligner. Reprendre les notions étudiées pour progresser.");
 await click(chip("Travail sérieux"));expect(value()).toBe(base);
 await act(async()=>root.render(<Humanizer key="limit" rows={[{Nom:"FICTIF","Appréciation":"A".repeat(495)+"."}]}/>));
 await click(chip("Autonomie"));expect(value()).toBe("A".repeat(495)+".");
 expect(chip("Autonomie").getAttribute("aria-pressed")).toBe("false");
 expect(host.querySelector(".student-notice").textContent).toContain("500 caractères");
 expect(humanizeGeneratedTemplate).not.toHaveBeenCalled();
});

test("les nouveaux boutons ajoutent puis retirent les observations de comportement sans IA",async()=>{
 const base=value();
 const chip=label=>[...host.querySelectorAll(".observation-tags button")].find(b=>b.textContent.includes(label));
 await click(chip("Bavardages"));await click(chip("Comportement à revoir"));
 expect(value()).toContain("Les bavardages doivent être limités et le comportement en classe amélioré.");
 await click(chip("Bavardages"));expect(value()).not.toContain("bavardages");
 await click(chip("Comportement à revoir"));expect(value()).toBe(base);
 expect(humanizeGeneratedTemplate).not.toHaveBeenCalled();
});

test("les félicitations ambiguës restent cochées et signalées sans modifier le bulletin",async()=>{
 const base="Les résultats sont très insuffisants. Une reprise approfondie des notions étudiées est nécessaire pour progresser.";
 await act(async()=>root.render(<Humanizer key="ambiguous" rows={[{Nom:"FICTIF","Appréciation":base}]}/>));
 const chip=[...host.querySelectorAll(".observation-tags button")].find(b=>b.textContent.includes("Félicitations"));
 await click(chip);
 expect(chip.getAttribute("aria-pressed")).toBe("true");
 expect(value()).toBe(base);
 expect(host.querySelector(".student-notice").textContent).toContain("Précisez le motif");
 await click(chip);
 expect(chip.getAttribute("aria-pressed")).toBe("false");
 expect(value()).toBe(base);
});

const chipIn=(card,label)=>[...card.querySelectorAll(".observation-tags button")].find(b=>b.textContent.includes(label));
test("les précisions sont transmises à l’IA personnelle, fondues dans le texte, et ajoutées localement si l’IA les oublie",async()=>{
 const rows=[0,1].map(i=>({Nom:"FICTIF "+i,"Appréciation":"Résultats satisfaisants."}));
 const ai={...DEFAULT_AI,key:"fictive",model:"gemini-test-flash-lite"};
 await act(async()=>root.render(<Humanizer key="tags" rows={rows} ai={ai}/>));
 const cards=()=>[...host.querySelectorAll(".student-card")],text=i=>cards()[i].querySelector("textarea").value;
 await click(chipIn(cards()[0],"Bavardages"));await click(chipIn(cards()[0],"Autonomie"));
 const same=t=>({direct:t,neutre:t,bienveillant:t});
 personalBatch.mockReset();
 personalBatch.mockResolvedValueOnce([same("Un bon trimestre malgré des bavardages."),same("Un bon trimestre.")]);
 await click([...host.querySelectorAll("button")].find(b=>b.textContent.includes("Humaniser la classe")));
 expect(personalBatch.mock.calls[0][1]).toEqual(["Résultats satisfaisants.","Résultats satisfaisants."]);
 expect(personalBatch.mock.calls[0][3]).toEqual([["Autonomie","Bavardages"],[]]);
 expect(JSON.stringify(personalBatch.mock.calls[0].slice(1))).not.toContain("FICTIF");
 expect(text(0)).toBe("Un bon trimestre malgré des bavardages. Une bonne autonomie est à souligner.");
 expect(text(1)).toBe("Un bon trimestre.");
 // Une précision ajoutée ensuite est visible tout de suite et peut être refondue.
 await click(chipIn(cards()[1],"Travail sérieux"));
 expect(text(1)).toContain("Un travail sérieux est à souligner.");
 expect(cards()[1].querySelector(".retry-ai").textContent).toContain("Fondre les précisions");
 // Retirer une précision fondue revient au texte local, sans la laisser dans le bulletin.
 await click(chipIn(cards()[0],"Bavardages"));
 expect(text(0)).toBe("Résultats satisfaisants. Une bonne autonomie est à souligner.");
 expect(cards()[0].querySelector(".student-notice").textContent).toContain("retour à la version SOPHIE");
});
test("les précisions contradictoires se remplacent",async()=>{
 const card=host.querySelector(".student-card");
 await click(chipIn(card,"Participation active"));await click(chipIn(card,"Participation à développer"));
 expect(chipIn(card,"Participation active").getAttribute("aria-pressed")).toBe("false");
 expect(value()).toBe("Résultats satisfaisants. La participation doit être développée.");
});
test("SOPHIE Local propose une autre formulation à chaque clic en gardant les précisions",async()=>{
 await act(async()=>root.render(<Humanizer key="cycle" rows={[{Nom:"FICTIF","Appréciation":"Bilan un.",alternatives:["Bilan un.","Bilan deux."]}]}/>));
 await click(chipIn(host,"Autonomie"));
 await click(host.querySelector('[aria-label="SOPHIE Local"]'));
 expect(value()).toBe("Bilan deux. Une bonne autonomie est à souligner.");
 await click(host.querySelector('[aria-label="SOPHIE Local"]'));
 expect(value()).toContain("Bilan un.");
 expect(humanizeGeneratedTemplate).not.toHaveBeenCalled();
});
