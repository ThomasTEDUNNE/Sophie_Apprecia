import React, { act } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
test("la navigation se réduit sans supprimer les actions et mémorise uniquement la préférence d’affichage",async()=>{
  global.IS_REACT_ACT_ENVIRONMENT=true;
  localStorage.removeItem("sophie.nav.collapsed");
  const host=document.createElement("div");document.body.appendChild(host);
  const root=createRoot(host);
  try{
    await act(async()=>root.render(<App/>));
    const query=label=>host.querySelector('[aria-label="'+label+'"]');
    expect(query("Réduire le menu")).not.toBeNull();
    expect(host.querySelector(".brand-subtitle").textContent).toBe("V2.5.2");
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
