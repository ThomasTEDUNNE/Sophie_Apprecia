import React,{act,useState} from "react";
import {createRoot} from "react-dom/client";
import ColumnConfiguration from "./ColumnConfiguration";
import {inferConfig} from "./engine";

test("les commandes sont dans leur panneau et le tableau Pronote reste affiché",async()=>{
  global.IS_REACT_ACT_ENVIRONMENT=true;
  const host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);
  const raw=[["Nom","Évaluation","Note ignorée"],["Élève fictif","12",""],["Autre élève","14",""]];
  const dirty=jest.fn(),generate=jest.fn();
  function Harness(){
    const [config,setConfig]=useState(()=>inferConfig(raw[0]).map((c,i)=>({...c,role:["name","eval","ignore"][i]})));
    const [startLine,setStartLine]=useState(1);
    return <ColumnConfiguration raw={raw} config={config} setConfig={setConfig} startLine={startLine} setStartLine={setStartLine} onDirty={dirty} filename="fictif.csv" onGenerate={generate}/>;
  }
  try{
    await act(async()=>root.render(<Harness/>));
    const left=host.querySelector(".config-left"),right=host.querySelector(".config-right");
    expect(left.querySelector(".hide-ignored")).not.toBeNull();
    expect(host.querySelector(".generate-glass").classList.contains("generation-ready")).toBe(true);
    expect(right.querySelector(".first-student-control input").value).toBe("1");
    expect([...right.querySelectorAll("button")].some(b=>b.textContent==="Redétecter les colonnes")).toBe(true);
    expect([...right.querySelectorAll("button")].some(b=>b.textContent==="Masquer"||b.textContent==="Afficher")).toBe(false);
    expect(left.querySelectorAll("tbody tr")).toHaveLength(3);
    await act(async()=>left.querySelector(".hide-ignored input").click());
    expect(left.querySelectorAll("tbody tr")).toHaveLength(2);
    expect(right.querySelector(".raw-preview")).not.toBeNull();
    expect(right.querySelectorAll(".raw-preview thead th")).toHaveLength(4);
    await act(async()=>right.querySelector('[aria-label="Commencer à la ligne 2"]').click());
    expect(right.querySelector(".first-student-control input").value).toBe("2");
    await act(async()=>[...right.querySelectorAll("button")].find(b=>b.textContent==="Redétecter les colonnes").click());
    expect(dirty).toHaveBeenCalledTimes(2);
    expect(host.querySelector(".generate-glass").classList.contains("generation-cue-0")).toBe(true);
    await act(async()=>host.querySelector(".generate-glass button").click());
    expect(generate).toHaveBeenCalledTimes(1);
  }finally{await act(async()=>root.unmount());host.remove();delete global.IS_REACT_ACT_ENVIRONMENT;}
});
test("le halo apparaît dès deux colonnes utiles et se relance quand une colonne déjà configurée change",async()=>{
  global.IS_REACT_ACT_ENVIRONMENT=true;
  const host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);
  const raw=[["Nom","Devoir A","Devoir B"],["Élève fictif","12","14"]];
  function Harness(){
    const [config,setConfig]=useState(()=>inferConfig(raw[0]).map((c,i)=>({...c,role:i===0?"name":"ignore"})));
    return <ColumnConfiguration raw={raw} config={config} setConfig={setConfig} startLine={1} setStartLine={()=>{}} onDirty={()=>{}} filename="test.csv" onGenerate={()=>{}}/>;
  }
  const cue=()=>host.querySelector(".generate-glass");
  async function change(column,role){const select=host.querySelector('[aria-label="Type colonne '+column+'"]');await act(async()=>{select.value=role;select.dispatchEvent(new Event("change",{bubbles:true}));});}
  try{
    await act(async()=>root.render(<Harness/>));
    expect(cue().classList.contains("generation-ready")).toBe(false);
    await change(2,"eval");
    expect(cue().classList.contains("generation-ready")).toBe(true);
    expect(cue().classList.contains("generation-cue-1")).toBe(true);
    await change(3,"activity");
    expect(cue().classList.contains("generation-cue-0")).toBe(true);
    await change(2,"activity");
    expect(cue().classList.contains("generation-cue-1")).toBe(true);
    await change(2,"ignore");await change(3,"ignore");
    expect(cue().classList.contains("generation-ready")).toBe(false);
  }finally{await act(async()=>root.unmount());host.remove();delete global.IS_REACT_ACT_ENVIRONMENT;}
});
test("les périodes sont automatiques, modifiables et la poursuite n'apparaît qu'en fin d'année",async()=>{
  global.IS_REACT_ACT_ENVIRONMENT=true;
  const host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);
  const raw=[["Nom","T1","T2"],["Élève fictif","12","15"]];
  function Harness(){
    const [config,setConfig]=useState(()=>inferConfig(raw[0]));
    const [periodSettings,setPeriodSettings]=useState({mode:"trimester",override:0,continues:false});
    return <ColumnConfiguration raw={raw} config={config} setConfig={setConfig} startLine={1} setStartLine={()=>{}} onDirty={()=>{}} filename="test.csv" onGenerate={()=>{}} periodSettings={periodSettings} setPeriodSettings={setPeriodSettings}/>;
  }
  try{
    await act(async()=>root.render(<Harness/>));
    const select=host.querySelector('[aria-label="Période du bulletin"]');
    expect(select.options[0].textContent).toContain("Trimestre 2");
    expect(host.querySelector(".period-continues")).toBeNull();
    await act(async()=>[...host.querySelectorAll(".school-period-bar button")].find(b=>b.textContent==="Semestres").click());
    expect(select.options[0].textContent).toContain("Semestre 2");
    expect(host.querySelector(".period-continues input").checked).toBe(false);
    await act(async()=>host.querySelector(".period-continues input").click());
    expect(host.querySelector(".period-continues input").checked).toBe(true);
    await act(async()=>{select.value="1";select.dispatchEvent(new Event("change",{bubbles:true}));});
    expect(host.querySelector(".period-continues")).toBeNull();
    expect(host.querySelector(".school-period-bar [role=alert]")).not.toBeNull();
  }finally{await act(async()=>root.unmount());host.remove();delete global.IS_REACT_ACT_ENVIRONMENT;}
});
