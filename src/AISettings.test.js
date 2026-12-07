import React,{act} from "react";
import {createRoot} from "react-dom/client";
import AISettings from "./AISettings";
import {DEFAULT_AI} from "./personalAI";
import {humanizeGeneratedTemplate} from "./humanizerService";
jest.mock("./humanizerService",()=>({...jest.requireActual("./humanizerService"),humanizeGeneratedTemplate:jest.fn()}));
test("la configuration est facultative et la démonstration de ton ne contacte aucun service",async()=>{
  global.IS_REACT_ACT_ENVIRONMENT=true;
  const host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);
  try{
    await act(async()=>root.render(<AISettings config={DEFAULT_AI} setConfig={()=>{}}/>));
    expect(host.querySelector("h2").textContent).toContain("Facultative");
    const example=host.querySelector(".ai-example-text");
    const initial=example.textContent;
    await act(async()=>host.querySelector('[aria-label="Direct (exemple)"]').click());
    expect(example.textContent).not.toBe(initial);
    expect(humanizeGeneratedTemplate).not.toHaveBeenCalled();
  }finally{await act(async()=>root.unmount());host.remove();delete global.IS_REACT_ACT_ENVIRONMENT;}
});