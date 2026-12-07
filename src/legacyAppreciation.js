// Moteur historique SOPHIE : appréciations générées uniquement à partir de valeurs numériques.
export const legacyAppreciation = (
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

