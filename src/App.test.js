import React, { act } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import {autoConnect,personalBatch} from "./personalAI";
jest.mock("./personalAI",()=>({...jest.requireActual("./personalAI"),autoConnect:jest.fn(),personalBatch:jest.fn()}));
test("la navigation se réduit sans supprimer les actions et mémorise uniquement la préférence d’affichage",async()=>{
  global.IS_REACT_ACT_ENVIRONMENT=true;
  localStorage.removeItem("sophie.nav.collapsed");
  const host=document.createElement("div");document.body.appendChild(host);
  const root=createRoot(host);
  try{
    await act(async()=>root.render(<App/>));
    const query=label=>host.querySelector('[aria-label="'+label+'"]');
    expect(query("Réduire le menu")).not.toBeNull();
    expect(host.querySelector(".brand-subtitle").textContent).toBe("V3.1.0");
    expect(host.querySelector(".sophie-top .privacy-chip")).toBeNull();
    await act(async()=>query("Réduire le menu").click());
    expect(host.querySelector(".sophie-shell").classList.contains("nav-collapsed")).toBe(true);
    expect(query("Importation")).not.toBeNull();
    expect(query("Configuration")).not.toBeNull();
    expect(query("Appréciations")).not.toBeNull();
    expect(query("Appréciation générale").disabled).toBe(true);
    expect([...host.querySelectorAll(".nav-links button")].map(b=>b.getAttribute("aria-label"))).toEqual(["Importation","Configuration IA","Configuration","Appréciations","Appréciation générale"]);
    expect(localStorage.getItem("sophie.nav.collapsed")).toBe("1");
    await act(async()=>query("Développer le menu").click());
    expect(host.querySelector(".sophie-shell").classList.contains("nav-collapsed")).toBe(false);
  }finally{await act(async()=>root.unmount());host.remove();localStorage.removeItem("sophie.nav.collapsed");delete global.IS_REACT_ACT_ENVIRONMENT;}
});

test("le bouton de repli reste à côté du rail quel que soit l'onglet",async()=>{
  global.IS_REACT_ACT_ENVIRONMENT=true;
  const host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);
  localStorage.removeItem("sophie.nav.collapsed");
  try{
    await act(async()=>root.render(<App/>));
    const query=label=>host.querySelector('[aria-label="'+label+'"]');
    expect(query("Réduire le menu").classList.contains("nav-edge-toggle")).toBe(true);
    await act(async()=>query("Réduire le menu").click());
    await act(async()=>query("Configuration IA").click());
    expect(host.querySelector(".sophie-shell").classList.contains("nav-collapsed")).toBe(true);
    expect(query("Développer le menu").classList.contains("nav-edge-toggle")).toBe(true);
    await act(async()=>query("Importation").click());
    expect(host.querySelector(".sophie-shell").classList.contains("nav-collapsed")).toBe(true);
  }finally{await act(async()=>root.unmount());host.remove();localStorage.removeItem("sophie.nav.collapsed");delete global.IS_REACT_ACT_ENVIRONMENT;}
});

test("le logo et les outils sont deux panneaux distincts dans la grille",async()=>{
  global.IS_REACT_ACT_ENVIRONMENT=true;
  const host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);
  try{
    await act(async()=>root.render(<App/>));
    const shell=host.querySelector(".sophie-shell");
    expect([...shell.children].map(el=>el.classList[0])).toEqual(["sophie-brand-panel","sophie-top","sophie-sidebar","sophie-main"]);
    expect(shell.querySelector(".sophie-brand-panel .nav-brand")).not.toBeNull();
    expect(shell.querySelector(".sophie-sidebar .nav-brand")).toBeNull();
    expect(shell.querySelector(".sophie-sidebar .nav-links")).not.toBeNull();
  }finally{await act(async()=>root.unmount());host.remove();delete global.IS_REACT_ACT_ENVIRONMENT;}
});

test("Gemini validé avant la génération de classe reste actif lors des allers-retours entre onglets",async()=>{
  global.IS_REACT_ACT_ENVIRONMENT=true;
  jest.useFakeTimers();
  autoConnect.mockReset();personalBatch.mockReset();
  let resolveConnection;
  autoConnect.mockImplementation(()=>new Promise(resolve=>{resolveConnection=resolve;}));
  personalBatch.mockImplementation(async(config,group)=>group.map(()=>({direct:"Bilan solide.",neutre:"Résultats satisfaisants.",bienveillant:"Un bilan encourageant."})));
  const confirm=jest.spyOn(window,"confirm").mockReturnValue(true);
  const scroll=jest.spyOn(window,"scrollTo").mockImplementation(()=>{});
  const host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);
  const nav=label=>host.querySelector('.nav-links [aria-label="'+label+'"]');
  const batch=()=>[...host.querySelectorAll(".humanizer-toolbar button")].find(b=>b.textContent.includes("Humaniser la classe")||b.textContent.includes("Relancer les élèves"));
  function enter(element,value){
    const setter=Object.getOwnPropertyDescriptor(Object.getPrototypeOf(element),"value").set;
    setter.call(element,value);
    element.dispatchEvent(new Event("input",{bubbles:true}));
  }
  try{
    await act(async()=>root.render(<App/>));
    await act(async()=>nav("Configuration IA").click());
    await act(async()=>enter(host.querySelector('.ai-configuration input[type="password"]'),"cle-fictive"));
    await act(async()=>nav("Importation").click());
    await act(async()=>jest.advanceTimersByTime(900));
    expect(autoConnect).toHaveBeenCalledTimes(1);
    expect(document.querySelector('[role="dialog"]')).not.toBeNull();
    await act(async()=>resolveConnection("gemini-test"));
    expect(host.querySelector(".ai-connection-ok").textContent).toContain("gemini-test");
    expect(document.querySelector('[role="dialog"]')).toBeNull();
    await act(async()=>enter(host.querySelector('textarea[placeholder*="presse-papier"]'),"Nom;Évaluation\nÉlève fictif A;12\nÉlève fictif B;14"));
    await act(async()=>[...host.querySelectorAll(".import-actions button")].find(b=>b.textContent==="Importer le tableau").click());
    await act(async()=>host.querySelector(".generate-glass button").click());
    expect(host.querySelectorAll(".humanizer .student-card")).toHaveLength(2);
    expect(host.querySelector(".ai-active-label").textContent).toContain("Google Gemini");
    expect(batch()).toBeDefined();expect(batch().disabled).toBe(false);
    await act(async()=>nav("Configuration IA").click());
    await act(async()=>jest.advanceTimersByTime(1200));
    expect(autoConnect).toHaveBeenCalledTimes(1);
    expect(host.querySelector('.ai-configuration input[type="password"]').value).toBe("cle-fictive");
    await act(async()=>nav("Appréciations").click());
    await act(async()=>batch().click());
    expect(personalBatch).toHaveBeenCalled();
    expect(personalBatch.mock.calls[0][0].model).toBe("gemini-test");
    await act(async()=>nav("Configuration IA").click());
    await act(async()=>[...host.querySelectorAll(".ai-buttons button")].find(b=>b.textContent==="Effacer la clé").click());
    await act(async()=>nav("Appréciations").click());
    expect(batch()).toBeUndefined();
    expect(host.querySelector(".ai-active-label")).toBeNull();
  }finally{await act(async()=>root.unmount());host.remove();confirm.mockRestore();scroll.mockRestore();jest.useRealTimers();delete global.IS_REACT_ACT_ENVIRONMENT;}
});

test("collage direct des compétences ouvre une configuration propre et permet de générer",async()=>{
  global.IS_REACT_ACT_ENVIRONMENT=true;
  const scroll=jest.spyOn(window,"scrollTo").mockImplementation(()=>{});
  const host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);
  try{
    await act(async()=>root.render(<App/>));
    const text=['22 élèves\tPos.\tD1.3 - Langages\tD2 - Méthodes\t\tD4 - Systèmes\t\tD5 - Monde','\t\t12/10/2026\t22/09/2026\t23/11/2026\t12/11/2026\t23/11/2026\t15/09/2026','\t\tConception\tParcours\tTravail\tStructure\tStructure\tUsages','FICTIF A\t3\tA\tC\tA\tA\tC\tA','FICTIF B\t\tAbs\tAbs\tAbs\tAbs\tAbs\tAbs'].join('\n');
    const event=new Event("paste",{bubbles:true,cancelable:true});
    Object.defineProperty(event,"clipboardData",{value:{getData:type=>type==="text/plain"?text:""}});
    await act(async()=>host.querySelector('textarea[placeholder*="presse-papier"]').dispatchEvent(event));
    expect(host.querySelector(".config-title").textContent).toContain("2 élèves · 6 évaluations · 4 domaines");
    expect(host.querySelectorAll(".raw-preview tbody tr")).toHaveLength(2);
    expect(host.querySelector('select[aria-label="Type colonne 2"]').value).toBe("ignore");
    expect(host.querySelector('select[aria-label="Type colonne 5"]').value).toBe("eval");
    await act(async()=>host.querySelector(".generate-glass button").click());
    expect(host.querySelectorAll(".humanizer .student-card")).toHaveLength(2);
  }finally{await act(async()=>root.unmount());host.remove();scroll.mockRestore();delete global.IS_REACT_ACT_ENVIRONMENT;}
});


test("détection puis correction de l’échelle sans réimporter",async()=>{
  global.IS_REACT_ACT_ENVIRONMENT=true;
  const scroll=jest.spyOn(window,"scrollTo").mockImplementation(()=>{});
  const host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);
  const select=(label,value)=>{const el=host.querySelector('select[aria-label="'+label+'"]');el.value=value;el.dispatchEvent(new Event("change",{bubbles:true}));};
  try{
    await act(async()=>root.render(<App/>));
    expect(host.querySelectorAll(".import-choice-card")).toHaveLength(2);
    expect(host.querySelector('select[aria-label="Échelle des compétences avant import"]')).toBeNull();
    const event=new Event("paste",{bubbles:true,cancelable:true});
    Object.defineProperty(event,"clipboardData",{value:{getData:type=>type==="text/plain"?"Nom\tD1\tD2\nFICTIF\tB\tD":""}});
    await act(async()=>host.querySelector('textarea[placeholder*="presse-papier"]').dispatchEvent(event));
    expect(host.querySelector('select[aria-label="Échelle des compétences importées"]').value).toBe("5");
    await act(async()=>select("Échelle des compétences importées","4"));
    expect(host.querySelector(".generate-glass button").disabled).toBe(true);
    expect(host.querySelector('[role="alert"]').textContent).toContain("B, D");
    await act(async()=>select("Échelle des compétences importées","6"));
    expect(host.querySelector(".generate-glass button").disabled).toBe(false);
    await act(async()=>host.querySelector(".generate-glass button").click());
    expect(host.querySelectorAll(".humanizer .student-card")).toHaveLength(1);
  }finally{await act(async()=>root.unmount());host.remove();scroll.mockRestore();delete global.IS_REACT_ACT_ENVIRONMENT;}
});


test("échelle personnalisée : symboles inconnus visibles et confirmation de l’ordre",async()=>{
  global.IS_REACT_ACT_ENVIRONMENT=true;
  const scroll=jest.spyOn(window,"scrollTo").mockImplementation(()=>{});
  const host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);
  try{
    await act(async()=>root.render(<App/>));
    const event=new Event("paste",{bubbles:true,cancelable:true});
    Object.defineProperty(event,"clipboardData",{value:{getData:type=>type==="text/plain"?"Nom\tD1\nFICTIF\tTBM":""}});
    await act(async()=>host.querySelector('textarea[placeholder*="presse-papier"]').dispatchEvent(event));
    expect(host.querySelector('[role="alert"]').textContent).toContain("TBM");
    const select=host.querySelector('select[aria-label="Échelle des compétences importées"]');
    await act(async()=>{select.value="custom";select.dispatchEvent(new Event("change",{bubbles:true}));});
    expect(host.querySelectorAll(".scale-symbol input")).toHaveLength(5);
    expect(host.querySelector(".generate-glass button").disabled).toBe(true);
    await act(async()=>host.querySelector(".scale-confirm input").click());
    expect(host.querySelector(".generate-glass button").disabled).toBe(false);
  }finally{await act(async()=>root.unmount());host.remove();scroll.mockRestore();delete global.IS_REACT_ACT_ENVIRONMENT;}
});


test("collage direct des notes depuis la zone commune sans réglage de compétences",async()=>{
  global.IS_REACT_ACT_ENVIRONMENT=true;
  const scroll=jest.spyOn(window,"scrollTo").mockImplementation(()=>{});
  const host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);
  try{
    await act(async()=>root.render(<App/>));
    const event=new Event("paste",{bubbles:true,cancelable:true});
    Object.defineProperty(event,"clipboardData",{value:{getData:type=>type==="text/plain"?"Nom;Évaluation\nFICTIF;13,5":""}});
    await act(async()=>host.querySelector('textarea[placeholder*="presse-papier"]').dispatchEvent(event));
    expect(host.querySelector(".config-title")).not.toBeNull();
    expect(host.querySelector(".competency-scale-panel")).toBeNull();
    expect(host.querySelector('select[aria-label="Type de résultats importés"]').value).toBe("notes");
    await act(async()=>host.querySelector(".generate-glass button").click());
    expect(host.querySelectorAll(".humanizer .student-card")).toHaveLength(1);
  }finally{await act(async()=>root.unmount());host.remove();scroll.mockRestore();delete global.IS_REACT_ACT_ENVIRONMENT;}
});
