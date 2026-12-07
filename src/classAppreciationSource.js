// Préparation locale : la vérification humaine reste indispensable.
export function redactNames(text,rows){
  const tokens=new Set();
  for(const row of rows){
    for(const name of String(row.Nom||"").split(/[\s,;]+/)){
      if(name.length>=2)tokens.add(name);
    }
  }
  let output=String(text||"");
  for(const name of [...tokens].sort((a,b)=>b.length-a.length)){
    const escaped=name.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");
    output=output.replace(new RegExp("(^|[^\\p{L}\\p{N}])"+escaped+"(?=$|[^\\p{L}\\p{N}])","giu"),"$1[l’élève]");
  }
  return output;
}
export function classSource(items,rows){
  return items.map(item=>redactNames(item.text,rows).replace(/\s+/g," ").trim()).filter(Boolean).join("\n");
}
export function geminiReady(ai){return ai?.provider==="gemini"&&Boolean(ai.key?.trim()&&ai.model);}
