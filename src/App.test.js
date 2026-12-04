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
    await act(async()=>query("Réduire le menu").click());
    expect(host.querySelector(".sophie-shell").classList.contains("nav-collapsed")).toBe(true);
    expect(query("Importation")).not.toBeNull();
    expect(query("Configuration")).not.toBeNull();
    expect(query("Appréciations")).not.toBeNull();
    expect(localStorage.getItem("sophie.nav.collapsed")).toBe("1");
    await act(async()=>query("Développer le menu").click());
    expect(host.querySelector(".sophie-shell").classList.contains("nav-collapsed")).toBe(false);
  }finally{await act(async()=>root.unmount());host.remove();localStorage.removeItem("sophie.nav.collapsed");delete global.IS_REACT_ACT_ENVIRONMENT;}
});
