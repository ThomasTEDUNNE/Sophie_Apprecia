import React, { act } from "react";
import { createRoot } from "react-dom/client";
import Humanizer from "./Humanizer";
import { humanizeGeneratedTemplate } from "./humanizerService";

jest.mock("./humanizerService",()=>({
  LIMIT:300,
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
  expect(value()).toBe("Résultats satisfaisants. Bonne autonomie. Félicitations !");
  await click(chip("Autonomie"));
  expect(value()).toBe("Résultats satisfaisants. Félicitations !");
  expect(humanizeGeneratedTemplate).not.toHaveBeenCalled();
  expect(host.querySelectorAll("textarea")).toHaveLength(1);
});
