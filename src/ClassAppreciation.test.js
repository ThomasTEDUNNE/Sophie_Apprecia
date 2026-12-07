import React,{act} from "react";
import {createRoot} from "react-dom/client";
import ClassAppreciation from "./ClassAppreciation";
import {DEFAULT_AI,generateClassAppreciation} from "./personalAI";
jest.mock("./personalAI",()=>({...jest.requireActual("./personalAI"),generateClassAppreciation:jest.fn()}));
test("un seul bouton utilise les textes actuels et respecte le format choisi",async()=>{
  global.IS_REACT_ACT_ENVIRONMENT=true;
  const host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);
  const ai={...DEFAULT_AI,key:"fictive",model:"gemini-test"};
  const rows=[{Nom:"DUPONT Alice",Moyenne:"15"},{Nom:"MARTIN Paul",Moyenne:"13"}];
  const render=items=>root.render(<ClassAppreciation items={items} rows={rows} ai={ai} onConfigure={()=>{}}/>);
  const generate=()=>[...host.querySelectorAll("button")].find(b=>b.textContent==="Générer l’appréciation générale");
  const confirm=jest.spyOn(window,"confirm").mockReturnValue(false);
  generateClassAppreciation.mockReset();generateClassAppreciation.mockResolvedValue({short:"Le niveau de la classe est bon.",long:"Le niveau de la classe est bon. Les résultats sont encourageants."});
  try{
    await act(async()=>render([{text:"Bilan solide."},{text:"Acquis à consolider."}]));
    expect(host.querySelectorAll("input[type=checkbox]")).toHaveLength(0);
    expect(host.querySelectorAll("textarea")).toHaveLength(1);
    expect(generateClassAppreciation).not.toHaveBeenCalled();
    await act(async()=>generate().click());
    expect(generateClassAppreciation.mock.calls[0][1]).toEqual(["Bilan solide.","Acquis à consolider."]);
    expect(generateClassAppreciation.mock.calls[0][3]).toMatchObject({niveau:"bon",moyenne:14});
    expect(host.querySelector("textarea").value).toBe("Le niveau de la classe est bon.");
    await act(async()=>[...host.querySelectorAll("button")].find(b=>b.textContent==="Longue").click());
    expect(host.querySelector("textarea").value).toBe("Le niveau de la classe est bon. Les résultats sont encourageants.");
    expect(generateClassAppreciation).toHaveBeenCalledTimes(1);
    expect(confirm).not.toHaveBeenCalled();
    await act(async()=>render([{text:"Des progrès."},{text:"Acquis à consolider."}]));
    await act(async()=>[...host.querySelectorAll("button")].find(b=>b.textContent==="Longue").click());
    await act(async()=>generate().click());
    expect(generateClassAppreciation.mock.calls[1][1]).toEqual(["Des progrès.","Acquis à consolider."]);
    expect(generateClassAppreciation.mock.calls[1][3]).toMatchObject({niveau:"bon"});
    await act(async()=>render([{text:"Dupont a progressé.",edited:true}]));
    await act(async()=>generate().click());
    expect(confirm).toHaveBeenCalledTimes(1);
    expect(confirm.mock.calls[0][0]).not.toMatch(/Dupont/i);
    expect(generateClassAppreciation).toHaveBeenCalledTimes(2);
  }finally{await act(async()=>root.unmount());host.remove();confirm.mockRestore();delete global.IS_REACT_ACT_ENVIRONMENT;}
});