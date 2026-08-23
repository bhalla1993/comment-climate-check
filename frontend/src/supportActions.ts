import { SeverityBand } from "./types";

export type Situation = "targeted" | "supporting" | "unsure";

export interface ActionCard {
  titleEn: string;
  titleFr: string;
  bodyEn: string;
  bodyFr: string;
}

export function getActionCards(
  situation: Situation,
  band: SeverityBand,
  topCategories: string[],
  crisisTier: boolean,
): ActionCard[] {
  const cards: ActionCard[] = [];
  const primary = topCategories[0] ?? "";
  const heavy = band === "high" || band === "severe" || crisisTier;

  if (situation === "targeted") {
    cards.push({
      titleEn: "Protect your energy first",
      titleFr: "Protégez d’abord votre énergie",
      bodyEn: heavy
        ? "You don’t owe anyone a response. Stepping away, muting notifications, or hiding replies is a valid way to care for yourself."
        : "Even lighter comments can add up. Notice how your body feels and give yourself permission to pause.",
      bodyFr: heavy
        ? "Vous ne devez rien à personne comme réponse. S’éloigner, couper les notifications ou masquer les réponses est une façon valide de prendre soin de vous."
        : "Même des commentaires plus légers peuvent s’accumuler. Observez ce que ressent votre corps et autorisez-vous à faire une pause.",
    });
  }

  if (situation === "supporting") {
    cards.push({
      titleEn: "Support without fixing everything",
      titleFr: "Soutenir sans tout réparer",
      bodyEn:
        "You can validate how heavy this feels without re-reading every comment aloud. Ask what kind of support they want — listening, distraction, or help finding resources.",
      bodyFr:
        "Vous pouvez valider à quel point c’est lourd sans relire chaque commentaire à voix haute. Demandez quel type de soutien est souhaité — écoute, distraction ou aide pour trouver des ressources.",
    });
  }

  if (situation === "unsure") {
    cards.push({
      titleEn: "Trust your reaction",
      titleFr: "Faites confiance à votre réaction",
      bodyEn:
        "You don’t need a perfect label for what you’re feeling. If the text feels uncomfortable, that is enough reason to step back.",
      bodyFr:
        "Vous n’avez pas besoin d’une étiquette parfaite pour ce que vous ressentez. Si le texte est inconfortable, c’est une raison suffisante pour prendre du recul.",
    });
  }

  if (primary.includes("identity")) {
    cards.push({
      titleEn: "Identity-targeted comments hit differently",
      titleFr: "Les commentaires visant l’identité touchent autrement",
      bodyEn:
        "When hate targets who someone is, not just what they said, the impact can linger. Connecting with communities or people who understand that experience can help.",
      bodyFr:
        "Quand la haine vise qui quelqu’un est, et non seulement ce qu’il a dit, l’impact peut durer. Se connecter à des communautés ou à des personnes qui comprennent cette expérience peut aider.",
    });
  }

  if (crisisTier || primary.includes("self-harm")) {
    cards.push({
      titleEn: "Reach out if you feel unsafe",
      titleFr: "Demandez de l’aide si vous ne vous sentez pas en sécurité",
      bodyEn:
        "If reading this brought up thoughts of self-harm or crisis, please contact a crisis line below or someone you trust before reading more comments.",
      bodyFr:
        "Si la lecture a fait remonter des pensées d’automutilation ou de crise, contactez une ligne d’aide ci-dessous ou une personne de confiance avant de lire d’autres commentaires.",
    });
  } else if (heavy) {
    cards.push({
      titleEn: "Change what you can control",
      titleFr: "Changez ce que vous pouvez contrôler",
      bodyEn:
        "Notification settings, muting keywords, and limiting when you open comment threads are practical steps that don’t require confronting anyone directly.",
      bodyFr:
        "Les paramètres de notification, le masquage de mots-clés et la limitation des moments où vous ouvrez les fils de commentaires sont des gestes concrets qui ne nécessitent pas de confrontation directe.",
    });
  }

  return cards.slice(0, 3);
}

export function buildSupportSummary(
  band: SeverityBand,
  locale: "en" | "fr",
  crisisTier: boolean,
): string {
  const bandWord =
    locale === "fr"
      ? band === "low"
        ? "plutôt calme"
        : band === "moderate"
          ? "mitigée"
          : band === "high"
            ? "lourde"
            : "très lourde"
      : band === "low"
        ? "relatively calm"
        : band === "moderate"
          ? "mixed"
          : band === "high"
            ? "heavy"
            : "very heavy";

  if (locale === "fr") {
    if (crisisTier) {
      return "Je viens de vérifier des commentaires qui m’ont semblé très difficiles à lire. Je fais une pause et je cherche du soutien si j’en ai besoin.";
    }
    return `Je viens de vérifier des commentaires qui m’ont semblé ${bandWord} à lire. Je fais une pause avant d’en lire davantage.`;
  }

  if (crisisTier) {
    return "I checked some comments that felt very difficult to read. I'm stepping away and reaching out for support if I need it.";
  }
  return `I checked some comments that felt ${bandWord} to read. I'm taking a break before reading more.`;
}
