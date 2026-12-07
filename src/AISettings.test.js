import React,{act,useState} from "react";
import {createRoot} from "react-dom/client";
import AISettings from "./AISettings";
import {DEFAULT_AI,autoConnect} from "./personalAI";
jest.mock("./personalAI",()=>({...jest.requireActual("./personalAI"),autoConnect:jest.fn()}));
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
test("la clé déclenche une seule vérification automatique et affiche le chargement",async()=>{
  global.IS_REACT_ACT_ENVIRONMENT=true;
  jest.useFakeTimers();autoConnect.mockReset();
  let resolve;
  autoConnect.mockImplementation(()=>new Promise(r=>{resolve=r;}));
  const host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);
  function Harness(){const [config,setConfig]=useState({...DEFAULT_AI,key:"fictive"});return <AISettings config={config} setConfig={setConfig}/>;}
  try{
    await act(async()=>root.render(<Harness/>));
    expect(autoConnect).not.toHaveBeenCalled();
    await act(async()=>jest.advanceTimersByTime(900));
    expect(autoConnect).toHaveBeenCalledTimes(1);
    expect(document.querySelector('[role="dialog"]')).not.toBeNull();
    await act(async()=>resolve("gemini-test"));
    expect(document.querySelector('[role="dialog"]')).toBeNull();
    expect(host.querySelector(".ai-connection-ok").textContent).toContain("gemini-test");
    await act(async()=>jest.advanceTimersByTime(2000));
    expect(autoConnect).toHaveBeenCalledTimes(1);
  }finally{await act(async()=>root.unmount());host.remove();jest.useRealTimers();delete global.IS_REACT_ACT_ENVIRONMENT;}
});
test("une clé refusée n'active pas l'IA et propose une relance manuelle",async()=>{
  global.IS_REACT_ACT_ENVIRONMENT=true;
  jest.useFakeTimers();autoConnect.mockReset();autoConnect.mockRejectedValue(Error("Clé refusée"));
  const host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);
  function Harness(){const [config,setConfig]=useState({...DEFAULT_AI,key:"fictive"});return <AISettings config={config} setConfig={setConfig}/>;}
  try{
    await act(async()=>root.render(<Harness/>));
    await act(async()=>jest.advanceTimersByTime(900));
    expect(host.querySelector(".ai-connection-ok")).toBeNull();
    expect(host.textContent).toContain("Clé refusée");
    expect(host.textContent).toContain("Réessayer la connexion");
    await act(async()=>jest.advanceTimersByTime(3000));
    expect(autoConnect).toHaveBeenCalledTimes(1);
  }finally{await act(async()=>root.unmount());host.remove();jest.useRealTimers();delete global.IS_REACT_ACT_ENVIRONMENT;}
});

test("la présentation et la configuration sont séparées, le lien gratuit Gemini est mis en avant",async()=>{
  global.IS_REACT_ACT_ENVIRONMENT=true;
  const host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);
  try{
    await act(async()=>root.render(<AISettings config={DEFAULT_AI} setConfig={()=>{}}/>));
    expect(host.querySelector(".ai-explanation .ai-comparison")).not.toBeNull();
    expect(host.querySelector(".ai-configuration input[type=password]")).not.toBeNull();
    const link=host.querySelector(".ai-get-key");
    expect(link.getAttribute("href")).toBe("https://aistudio.google.com/apikey");
    expect(link.textContent).toContain("Obtenir gratuitement une clé API");
    expect(host.querySelector(".ai-key-cta").textContent).toContain("Compte Google requis");
    expect(host.querySelector(".ai-advanced").open).toBe(false);
  }finally{await act(async()=>root.unmount());host.remove();delete global.IS_REACT_ACT_ENVIRONMENT;}
});