// Moteur historique SOPHIE : appréciations générées uniquement à partir de valeurs numériques.
export const generateAppreciation = (
    moyenne,
    moyenneActivite,
    moyennesEvaluations,
    attendancePercentage,
    moyennesTrimestrielles
  ) => {
    if (attendancePercentage === 0) {
      return "Aucune évaluation réalisée parmi les évaluations avec un statut renseigné.";
    }

    let appreciation = "";

    // Ajout du commentaire sur l'évolution des moyennes trimestrielles
    if (moyennesTrimestrielles.length >= 2) {
      const dernieresMoyennes = moyennesTrimestrielles.slice(-2);
      const difference = dernieresMoyennes[1] - dernieresMoyennes[0];
      if (Math.abs(difference) >= 2) {
        if (difference > 0) {
          appreciation += `En progression par rapport à la période précédente. `;
        } else {
          appreciation += `Baisse par rapport à la période précédente. `;
        }
      }
    }

    // Appréciations basées sur la moyenne générale
    // Utiliser la moyenne du trimestre le plus récent pour l'appréciation
    const moyenneUtilisee =
      moyennesTrimestrielles.length > 0
        ? moyennesTrimestrielles[moyennesTrimestrielles.length - 1]
        : moyenne;
    if (moyenneUtilisee === null || !Number.isFinite(moyenneUtilisee)) {
      appreciation += "Trop peu de résultats disponibles pour établir un bilan. ";
    } else if (moyenneUtilisee >= 18) {
      appreciation += "Excellents résultats obtenus sur cette période. ";
    } else if (moyenneUtilisee >= 14) {
      appreciation += "De bons résultats ont été obtenus sur cette période. ";
    } else if (moyenneUtilisee >= 12) {
      appreciation += "Des résultats moyens ont été obtenus sur cette période. ";
    } else if (moyenneUtilisee >= 11) {
      appreciation += "Les résultats obtenus sont fragiles sur cette période. ";
    } else if (moyenneUtilisee >= 0) {
      appreciation +=
        "Les résultats attendus n'ont pas été atteints sur cette période. ";
    } else {
      appreciation +=
        "Il y a peu d'évaluation pour juger réellement les résultats obtenus. ";
    }

    // Appréciations basées sur la moyenne TP
    if (moyenneActivite !== null) {
      if (moyenneActivite >= 18) {
        appreciation += "Excellentes performances dans les activités. ";
      } else if (moyenneActivite >= 14) {
        appreciation += "Bonnes performances dans les activités. ";
      } else if (moyenneActivite >= 12) {
        appreciation += "Performances moyennes dans les activités. ";
      } else if (moyenneActivite >= 8) {
        appreciation += "Performances fragiles dans les activités. ";
      } else if (moyenneActivite >= 0) {
        appreciation +=
          "Les attentes dans les activités n'ont pas été atteintes. ";
      }
    } else {
      appreciation += "";
    }

    // Conseils basés sur les moyennes
    if (moyennesEvaluations !== null && moyenneActivite !== null) {
      if (moyennesEvaluations >= 16 && moyenneActivite >= 16) {
        appreciation += "Félicitations pour ces résultats. ";
      } else if (moyennesEvaluations >= 16 && moyenneActivite >= 14) {
        appreciation +=
          "Investis un peu plus de temps dans les activités pour harmoniser tes résultats.";
      } else if (moyennesEvaluations >= 16 && moyenneActivite >= 12) {
        appreciation +=
          "Renforce tes compétences dans les activités pour équilibrer tes résultats et améliorer ton bilan global.";
      } else if (moyennesEvaluations >= 16 && moyenneActivite >= 10) {
        appreciation +=
          "Travaille davantage sur les activités pour équilibrer tes résultats.";
      } else if (moyennesEvaluations >= 16 && moyenneActivite < 10) {
        appreciation +=
          "Revois sérieusement les bases des activités pour éviter que cette faiblesse affecte tes résultats.";
      } else if (moyennesEvaluations >= 14 && moyenneActivite >= 16) {
        appreciation +=
          "Concentre-toi sur les concepts théoriques pour aligner ta moyenne générale avec tes performances en activité.";
      } else if (moyennesEvaluations >= 14 && moyenneActivite >= 14) {
        appreciation +=
          "Continue à travailler régulièrement pour maintenir et améliorer tes résultats.";
      } else if (moyennesEvaluations >= 14 && moyenneActivite >= 12) {
        appreciation +=
          "Consacre un peu plus de temps aux activités pour améliorer ton bilan global.";
      } else if (moyennesEvaluations >= 14 && moyenneActivite >= 10) {
        appreciation +=
          "Un effort supplémentaire en activité te permettra de mieux équilibrer tes résultats.";
      } else if (moyennesEvaluations >= 14 && moyenneActivite < 10) {
        appreciation +=
          "Il est important de renforcer tes compétences dans les activités pour éviter de creuser l'écart avec ta moyenne générale.";
      } else if (moyennesEvaluations >= 12 && moyenneActivite >= 16) {
        appreciation +=
          "Intéresse-toi davantage à la théorie pour équilibrer tes performances avec tes résultats en activité.";
      } else if (moyennesEvaluations >= 12 && moyenneActivite >= 14) {
        appreciation +=
          "Intensifie tes révisions théoriques pour améliorer ta moyenne générale et équilibrer tes résultats.";
      } else if (moyennesEvaluations >= 12 && moyenneActivite >= 12) {
        appreciation +=
          "Un travail plus régulier te permettra de progresser de manière équilibrée.";
      } else if (moyennesEvaluations >= 12 && moyenneActivite >= 10) {
        appreciation +=
          "Un renforcement des compétences en activité est nécessaire pour soutenir ta moyenne générale.";
      } else if (moyennesEvaluations >= 12 && moyenneActivite < 10) {
        appreciation +=
          "Consacre plus de temps à l'étude et à la pratique pour améliorer tes résultats.";
      } else if (moyennesEvaluations >= 10 && moyenneActivite >= 16) {
        appreciation +=
          "Revois tes bases théoriques pour aligner ta performance globale avec tes résultats en activité.";
      } else if (moyennesEvaluations >= 10 && moyenneActivite >= 14) {
        appreciation +=
          "Redouble d’efforts en théorie pour améliorer ta moyenne générale et équilibrer tes résultats.";
      } else if (moyennesEvaluations >= 10 && moyenneActivite >= 12) {
        appreciation +=
          "Revois les bases pour améliorer tes résultats globaux.";
      } else if (moyennesEvaluations >= 10 && moyenneActivite >= 10) {
        appreciation +=
          "Un travail plus régulier en théorie et en activité te permettra de surmonter tes difficultés.";
      } else if (moyennesEvaluations >= 10 && moyenneActivite < 10) {
        appreciation +=
          "Il est nécessaire de consolider les acquis théoriques et pratiques.";
      } else if (moyennesEvaluations < 10 && moyenneActivite >= 16) {
        appreciation +=
          "Il est essentiel de revoir tes bases théoriques pour équilibrer ta performance globale.";
      } else if (moyennesEvaluations < 10 && moyenneActivite >= 14) {
        appreciation +=
          "Concentre-toi sur la théorie pour améliorer ta moyenne générale et t’aligner sur tes bons résultats en activité.";
      } else if (moyennesEvaluations < 10 && moyenneActivite >= 12) {
        appreciation += "Renforce ton travail pour améliorer tes résultats.";
      } else if (moyennesEvaluations < 10 && moyenneActivite >= 10) {
        appreciation +=
          "Revois sérieusement tes bases théoriques et pratiques pour rattraper tes lacunes.";
      } else if (moyennesEvaluations < 10 && moyenneActivite < 10) {
        appreciation +=
          "Consacre plus de temps à l'étude et à la pratique pour surmonter ces difficultés et améliorer tes résultats.";
      }
    }

    // Ajouter une note sur le taux de présence si nécessaire
    if (attendancePercentage !== null && attendancePercentage < 55) {
      appreciation +=
        "Le bilan reste à nuancer compte tenu des évaluations signalées comme absentes.";
    }

    return appreciation;
  };

export function parseDelimited(input) {
  const clean=String(input??"").replace(/^\uFEFF/,"");
  const first=clean.split(/\r?\n/).find(l=>l.trim())||"";
  const delimiter=first.includes("\t")?"\t":first.includes(";")?";":",";
  const rows=[];let row=[],cell="",quoted=false;
  for(let i=0;i<clean.length;i++){
    const c=clean[i];
    if(c==='"'){if(quoted&&clean[i+1]==='"'){cell+='"';i++;}else if(quoted||cell==="")quoted=!quoted;else cell+=c;}
    else if(c===delimiter&&!quoted){row.push(cell.trim());cell="";}
    else if((c==="\n"||c==="\r")&&!quoted){if(c==="\r"&&clean[i+1]==="\n")i++;row.push(cell.trim());rows.push(row);row=[];cell="";}
    else cell+=c;
  }
  if(quoted)throw Error("Guillemets non fermés dans le fichier.");
  if(cell!==""||row.length){row.push(cell.trim());rows.push(row);}
  return rows.filter(r=>r.some(c=>c!==""));
}
export function normalizeNumber(value){
  const s=String(value??"").trim().replace(/\u00a0/g,"").replace(",",".");
  return /^\d+(?:\.\d+)?$/.test(s)?Number(s):null;
}
export function score(value,scale=20){
  const raw=String(value??"").trim();
  const match=raw.match(/^(\d+(?:[.,]\d+)?)\s*\/\s*(\d+(?:[.,]\d+)?)$/);
  const n=normalizeNumber(match?match[1]:raw),den=match?normalizeNumber(match[2]):Number(scale);
  return n!==null&&Number.isFinite(den)&&den>0&&n<=den?20*n/den:null;
}
export function weightedAverage(values){
  const valid=values.filter(x=>x.value!==null&&Number.isFinite(x.value)&&Number.isFinite(x.weight)&&x.weight>0);
  const weight=valid.reduce((sum,x)=>sum+x.weight,0);
  return weight?valid.reduce((sum,x)=>sum+x.value*x.weight,0)/weight:null;
}
export function inferConfig(headers){
  return headers.map((header,i)=>{
    const h=header.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"");
    let role="ignore";
    if(/^(nom|eleve|nom et prenom|nom prenom|nom, prenom|nom de l.eleve)$/.test(h))role="name";
    else if(/^prenom(s)?$/.test(h))role="firstname";
    else if(/\b(t1|trimestre\s*1|semestre\s*1|s1)\b/.test(h))role="t1";
    else if(/\b(t2|trimestre\s*2|semestre\s*2|s2)\b/.test(h))role="t2";
    else if(/\b(t3|trimestre\s*3)\b/.test(h))role="t3";
    else if(/\b(activite|activites|tp)\b/.test(h))role="activity";
    else if(/\b(evaluation|evaluations|devoir|ds)\b/.test(h))role="eval";
    return {role,scale:20,weight:1};
  }).map((c,i,all)=>i===0&&!all.some(x=>x.role==="name")?{...c,role:"name"}:c);
}

/** Recherche exclusivement dans les lignes d'en-tête (jamais dans les notes des élèves). */
export function detectColumnSettings(raw,index,firstDataIndex=1) {
  let scale=null,weight=null;
  const count=Math.max(1,Math.min(firstDataIndex,raw.length));
  for(let row=count-1;row>=0;row--){
    const cell=String(raw[row]?.[index]??"").trim();
    if(!cell)continue;
    // Un coefficient doit être explicite : 2-/30, coef 2 /30, coef 2.
    // Les dates 12/20, 12/12/2026, 12-12-2026 et nombres isolés sont ignorés.
    const explicit=cell.match(/^(\d+(?:[.,]\d+)?)\s*[-–—]\s*\/\s*(\d+(?:[.,]\d+)?)\s*$/);
    const labelled=cell.match(/\bcoef(?:ficient)?\.?\s*[:=]?\s*(\d+(?:[.,]\d+)?)\s*(?:[-–—]\s*)?(?:\/\s*(\d+(?:[.,]\d+)?))?\s*$/i);
    if(explicit||labelled){
      const m=explicit||labelled,w=normalizeNumber(m[1]),n=normalizeNumber(m[2]);
      if(weight===null&&w!==null&&w>0)weight=w;
      if(scale===null&&n!==null&&n>0)scale=n;
      continue;
    }
    if(/\d\s*\/\s*\d/.test(cell))continue;
    const slash=cell.match(/(?:^|\s)\/\s*(\d+(?:[.,]\d+)?)\s*(?:pts?\.?|points?)?\s*$/i);
    if(slash){const n=normalizeNumber(slash[1]);if(scale===null&&n!==null&&n>0)scale=n;}
  }
  return {scale:scale??20,weight:weight??1,detectedScale:scale!==null,detectedWeight:weight!==null};
}
export function applyColumnDetection(config, raw, index, firstDataIndex) {
  const d=detectColumnSettings(raw,index,firstDataIndex);
  return {...config,scale:config.manualScale?config.scale:d.scale,weight:config.manualWeight?config.weight:d.weight,detectedScale:d.detectedScale,detectedWeight:d.detectedWeight};
}

export function buildRows(rawRows, config, firstDataIndex=1) {
  const nameIndex=config.findIndex(c=>c.role==="name"), firstIndex=config.findIndex(c=>c.role==="firstname");
  if(nameIndex<0)throw Error("Sélectionnez une colonne Nom.");
  const output=[];
  for(const row of rawRows.slice(firstDataIndex)){
    const name=String(row[nameIndex]??"").trim();
    if(!name||/^(moyenne(?: de (?:la )?classe)?|minimum|maximum|médiane|effectif|classe)$/i.test(name))continue;
    const firstname=firstIndex<0?"":String(row[firstIndex]??"").trim();
    const periods=[null,null,null], evaluations=[], activities=[];
    let abs=0,noted=0;
    config.forEach((c,i)=>{
      const value=score(row[i],c.scale),weight=Number(c.weight);
      if(/^t[123]$/.test(c.role))periods[Number(c.role[1])-1]=value;
      else if(c.role==="eval"||c.role==="activity"){
        const target=c.role==="eval"?evaluations:activities;
        target.push({value,weight});
        if(/^abs(?:ent|ente)?\.?$/i.test(String(row[i]??"").trim()))abs++;
        else if(value!==null)noted++;
      }
    });
    const e=weightedAverage(evaluations),a=weightedAverage(activities),overall=weightedAverage([...evaluations,...activities]);
    const known=periods.filter(x=>x!==null),latest=known.length?known[known.length-1]:overall;
    const attendance=noted+abs?100*noted/(noted+abs):null;
    const display=x=>x===null?"—":x.toFixed(2).replace(".",",");
    const appreciation=generateAppreciation(latest,a,e,attendance,known).trim();
    output.push({Nom:[name,firstname].filter(Boolean).join(" "),"Moy. T1":display(periods[0]),"Moy. T2":display(periods[1]),"Moy. T3":display(periods[2]),"Moy Evaluation":display(e),"Moy Activités":display(a),"% Présence":attendance===null?"—":Math.round(attendance)+" %","Moyenne":display(latest),"Appréciation":appreciation});
  }
  if(!output.length)throw Error("Aucun élève trouvé. Vérifiez le nom et la première ligne.");
  return output;
}
