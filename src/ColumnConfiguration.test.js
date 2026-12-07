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
    await act(async()=>host.querySelector(".generate-glass button").click());
    expect(generate).toHaveBeenCalledTimes(1);
  }finally{await act(async()=>root.unmount());host.remove();delete global.IS_REACT_ACT_ENVIRONMENT;}
});