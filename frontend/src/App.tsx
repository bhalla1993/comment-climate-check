import React, { useState } from "react";
import { AnalyzeRequest, AnalyzeResponse, FeedbackRequest, SeverityBand } from "./types";
import { analyzeText, sendFeedback } from "./api";

type Page = "landing" | "check" | "results";

type Locale = "en" | "fr";

const MAX_PASTED_CHARS = 5000;
const MAX_LABEL_CHARS = 200;

const App: React.FC = () => {
  const [page, setPage] = useState<Page>("landing");
  const [locale, setLocale] = useState<Locale>("en");

  const [label, setLabel] = useState("");
  const [pastedText, setPastedText] = useState("");
  const [region, setRegion] = useState<"ca" | "other" | "unspecified">("unspecified");
  const [attested, setAttested] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [result, setResult] = useState<AnalyzeResponse | null>(null);
  const [feedbackSent, setFeedbackSent] = useState(false);
  const [showPwaPrompt, setShowPwaPrompt] = useState(false);

  const canSubmit =
    !isSubmitting &&
    attested &&
    pastedText.trim().length > 0 &&
    pastedText.length <= MAX_PASTED_CHARS &&
    label.length <= MAX_LABEL_CHARS;

  const handleNavigateToCheck = () => {
    setPage("check");
    setError(null);
  };

  const handleSubmit = async () => {
    if (!canSubmit) return;
    setIsSubmitting(true);
    setError(null);
    setFeedbackSent(false);

    const payload: AnalyzeRequest = {
      pasted_text: pastedText,
      label: label.length > 0 ? label : undefined,
      locale,
      region: region === "unspecified" ? undefined : region,
      attestation: { is_self_or_supported: attested },
    };

    try {
      const res = await analyzeText(payload);
      setResult(res);
      setPage("results");
      if (typeof window !== "undefined") {
        window.localStorage.setItem("ccc_has_seen_result", "1");
        const alreadyPrompted = window.localStorage.getItem("ccc_pwa_prompted") === "1";
        if (!alreadyPrompted) {
          setShowPwaPrompt(true);
        }
      }
    } catch (e: any) {
      setError(
        e?.message ??
          (locale === "fr"
            ? "Nous n’avons pas pu terminer la vérification. Réessayez dans un moment."
            : "We couldn’t complete the check right now. Please try again in a little while."),
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleFeedback = async (helpful: boolean, comment?: string) => {
    if (!result || feedbackSent) return;
    const payload: FeedbackRequest = {
      analysis_id: result.analysis_id,
      helpful,
      comment,
    };
    try {
      await sendFeedback(payload);
      setFeedbackSent(true);
    } catch {
      // Intentionally silent: feedback failures should not block usage.
    }
  };

  const handleDismissPwaPrompt = () => {
    if (typeof window !== "undefined") {
      window.localStorage.setItem("ccc_pwa_prompted", "1");
    }
    setShowPwaPrompt(false);
  };

  return (
    <div className="app-root">
      <header className="app-header">
        <div className="app-header-titles" onClick={() => setPage("landing")}>
          <div className="app-title">Comment Climate Check</div>
          <div className="app-subtitle">
            {locale === "fr"
              ? "Outil de soutien basé sur l’IA · Ni avis juridique, ni affilié à Meta ou à un gouvernement"
              : "AI support tool · Not legal advice · Not affiliated with Meta or any government"}
          </div>
        </div>
        <div className="locale-toggle">
          <button
            type="button"
            onClick={() => setLocale("en")}
            className={locale === "en" ? "locale-active" : ""}
          >
            EN
          </button>
          <button
            type="button"
            onClick={() => setLocale("fr")}
            className={locale === "fr" ? "locale-active" : ""}
          >
            FR
          </button>
        </div>
      </header>

      <main className="app-main">
        {page === "landing" && <LandingPage locale={locale} onGetStarted={handleNavigateToCheck} />}
        {page === "check" && (
          <CheckPage
            locale={locale}
            label={label}
            onLabelChange={setLabel}
            pastedText={pastedText}
            onPastedTextChange={setPastedText}
            region={region}
            onRegionChange={setRegion}
            attested={attested}
            onAttestedChange={setAttested}
            canSubmit={canSubmit}
            isSubmitting={isSubmitting}
            error={error}
            onSubmit={handleSubmit}
          />
        )}
        {page === "results" && result && (
          <ResultsPage
            locale={locale}
            result={result}
            feedbackSent={feedbackSent}
            onFeedback={handleFeedback}
            onCheckAnother={() => {
              setPastedText("");
              setLabel("");
              setAttested(false);
              setError(null);
              setPage("check");
            }}
          />
        )}
      </main>

      <footer className="app-footer">
        <p>
          {locale === "fr"
            ? "Projet indépendant. Non affilié au gouvernement du Canada, à Meta, Facebook ou Instagram."
            : "Independent project. Not affiliated with the Government of Canada, Meta, Facebook, or Instagram."}
        </p>
        <p>
          {locale === "fr"
            ? "Ceci n’est pas un avis juridique, un diagnostic médical, une thérapie ou un service de crise. Il ne s’agit pas d’un outil de détection de crime haineux ni d’un outil de modération. Les estimations sont générées par IA et peuvent être erronées."
            : "This is not legal advice, a medical diagnosis, therapy, or a crisis service. It is not a hate-crime detection tool or a moderation tool. Estimates are AI-generated and may be inaccurate."}
        </p>
        <p>
          {locale === "fr"
            ? "Nous n’allons jamais chercher ni extraire de contenu automatiquement sur Facebook ou Instagram. Vous seul décidez ce qui est analysé, en le collant vous-même."
            : "We never fetch or scrape content from Facebook or Instagram automatically. You control exactly what gets checked by pasting it yourself."}
        </p>
      </footer>

      {showPwaPrompt && <PwaPrompt locale={locale} onDismiss={handleDismissPwaPrompt} />}
    </div>
  );
};

export default App;


const LandingPage: React.FC<{ locale: Locale; onGetStarted: () => void }> = ({ locale, onGetStarted }) => {
  const t = (en: string, fr: string) => (locale === "fr" ? fr : en);
  return (
    <section className="landing">
      <div className="disclaimer-banner">
        <p>
          {t(
            "Comment Climate Check gives a private, AI-estimated signal of how emotionally heavy pasted text may feel. It is not legal advice, not therapy or a diagnosis, not a crisis service, not a hate-crime detector, and not a moderation or enforcement tool. It is not affiliated with Meta, Facebook, Instagram, or any government.",
            "Comment Climate Check offre un signal privé, estimé par IA, sur le poids émotionnel d’un texte collé. Ce n’est pas un avis juridique, ni une thérapie ou un diagnostic, ni un service de crise, ni un détecteur de crime haineux, ni un outil de modération ou d’application de la loi. L’outil n’est affilié ni à Meta, ni à Facebook, ni à Instagram, ni à aucun gouvernement.",
          )}
        </p>
        <p>
          {t(
            "We never fetch or scrape content from Facebook or Instagram. You control exactly what gets checked by pasting it yourself.",
            "Nous n’allons jamais chercher ni extraire de contenu automatiquement sur Facebook ou Instagram. Vous contrôlez exactement ce qui est vérifié en le collant vous-même.",
          )}
        </p>
      </div>

      <h1>{t("Understand the weight of your comments.", "Comprenez le poids de vos commentaires.")}</h1>
      <p>
        {t(
          "Paste the text of a post or comments you want to check. We give a calm, supportive estimate of how heavy the language may feel so you can protect yourself — not blame others.",
          "Collez le texte d’une publication ou de commentaires que vous souhaitez analyser. Nous donnons une estimation calme et bienveillante du poids émotionnel du langage afin de vous aider à vous protéger — pas à blâmer.",
        )}
      </p>
      <div className="landing-callouts">
        <div className="callout-pill">
          {t("Paste-only. No scraping.", "Collage uniquement. Pas de récupération automatique.")}
        </div>
        <div className="callout-pill">
          {t("Not a legal tool.", "Pas un outil juridique.")}
        </div>
        <div className="callout-pill">
          {t("Support first, blame never.", "Le soutien d’abord, jamais le blâme.")}
        </div>
      </div>

      <p className="ai-disclaimer">
        {t(
          "AI-generated estimate only. It may be wrong. Not legal advice.",
          "Estimation générée par IA uniquement. Elle peut être erronée. Pas un avis juridique.",
        )}
      </p>

      <div className="landing-cta">
        <button type="button" className="primary" onClick={onGetStarted}>
          {t("Paste text to check comments", "Coller du texte pour vérifier les commentaires")}
        </button>
      </div>
      <div className="landing-disclaimers">
        <p>
          {t(
            "Not a legal tool. Not a moderation tool. Not therapy or a crisis service. Not affiliated with Meta, Facebook, Instagram, or any government. We only analyze text you paste — nothing is fetched or scraped automatically.",
            "Ni outil juridique. Ni outil de modération. Ni thérapie ou service de crise. Non affilié à Meta, Facebook, Instagram ou à un gouvernement. Nous analysons uniquement le texte que vous collez — rien n’est récupéré ou extrait automatiquement.",
          )}
        </p>
      </div>

      <details className="landing-more">
        <summary>
          {t(
            "More about how this tool works and what it is / is not",
            "En savoir plus sur le fonctionnement de cet outil et sur ce qu’il est / n’est pas",
          )}
        </summary>
        <div className="landing-more-inner">
          <div className="what-is-box">
            <div className="what-is-col">
              <h2>{t("This tool is NOT", "Cet outil n’est PAS")}</h2>
              <ul>
                <li>{t("Legal advice", "Un avis juridique")}</li>
                <li>{t("Therapy or a diagnosis", "Une thérapie ou un diagnostic")}</li>
                <li>{t("A crisis service", "Un service de crise")}</li>
                <li>{t("A hate-crime detector", "Un détecteur de crime haineux")}</li>
                <li>{t("A moderation or enforcement tool", "Un outil de modération ou d’application")}</li>
                <li>{t("Affiliated with any government", "Affilié à un gouvernement")}</li>
                <li>{t("Affiliated with Meta, Facebook, or Instagram", "Affilié à Meta, Facebook ou Instagram")}</li>
                <li>{t("A way to judge or label people", "Un moyen de juger ou d’étiqueter des personnes")}</li>
                <li>{t("Able to fetch or scrape content for you", "Capable d’extraire du contenu pour vous")}</li>
              </ul>
            </div>
            <div className="what-is-col">
              <h2>{t("This tool IS", "Cet outil EST")}</h2>
              <ul>
                <li>{t("An AI-estimated emotional-risk signal", "Un signal de risque émotionnel estimé par IA")}</li>
                <li>{t("A supportive, wellbeing-focused companion", "Un compagnon de soutien axé sur le bien-être")}</li>
                <li>
                  {t(
                    "Based only on text you choose to paste",
                    "Basé uniquement sur le texte que vous choisissez de coller",
                  )}
                </li>
                <li>
                  {t(
                    "Focused on helping the person affected, not blaming anyone",
                    "Centré sur l’aide à la personne touchée, sans blâme",
                  )}
                </li>
                <li>{t("Neutral, non-political, and non-legal", "Neutre, non politique et non juridique")}</li>
                <li>
                  {t(
                    "A source of supportive content, not judgments",
                    "Une source de contenu de soutien, pas de jugements",
                  )}
                </li>
              </ul>
            </div>
          </div>

          <div className="intent-box">
            <h2>{t("How this works", "Comment ça fonctionne")}</h2>
            <ol className="how-it-works">
              <li>
                {t(
                  "You paste text from a post and/or its comments — nothing is fetched or scraped for you.",
                  "Vous collez le texte d’une publication et/ou de ses commentaires — rien n’est récupéré ou extrait pour vous.",
                )}
              </li>
              <li>
                {t(
                  "An AI moderation model and a fixed scoring rule set estimate how emotionally heavy the language may be.",
                  "Un modèle d’IA de modération et un ensemble de règles de calcul fixes estiment à quel point le langage peut être lourd émotionnellement.",
                )}
              </li>
              <li>
                {t(
                  "You see a calm severity band and plain-language summary describing the pasted text — never a judgment about any person.",
                  "Vous voyez une bande de gravité calme et un résumé en langage clair décrivant le texte collé — jamais un jugement sur une personne.",
                )}
              </li>
              <li>
                {t(
                  "You receive supportive suggestions, and crisis resources are shown only when signals are severe.",
                  "Vous recevez des suggestions de soutien, et des ressources de crise sont affichées uniquement lorsque les signaux sont sévères.",
                )}
              </li>
            </ol>
          </div>

          <div className="intent-box">
            <h2>{t("Why this exists", "Pourquoi cet outil existe")}</h2>
            <p>
              {t(
                "This tool was built to help people understand how heavy a comment thread may feel, so they can protect their wellbeing and decide what to do next.",
                "Cet outil a été conçu pour aider les gens à comprendre à quel point un fil de commentaires peut être lourd, afin de protéger leur bien-être et décider de la suite.",
              )}
            </p>
            <ul>
              <li>
                {t(
                  "Support the person reading the comments, not blame the person who posted them.",
                  "Soutenir la personne qui lit les commentaires, sans blâmer celle qui a publié.",
                )}
              </li>
              <li>
                {t(
                  "Keep the experience private, paste-only, and easy to understand.",
                  "Garder l’expérience privée, basée sur le collage de texte, et facile à comprendre.",
                )}
              </li>
              <li>
                {t(
                  "Make it clear when content may be emotionally harmful and when to step away.",
                  "Indiquer clairement quand un contenu peut être émotionnellement difficile et quand il vaut mieux prendre du recul.",
                )}
              </li>
            </ul>
          </div>

          <ul>
            <li>
              {t(
                "Estimate how emotionally heavy a comment thread might feel.",
                "Estimez à quel point un fil de commentaires peut être lourd émotionnellement.",
              )}
            </li>
            <li>
              {t(
                "Get gentle support, coping suggestions, and crisis resources when needed.",
                "Recevez un soutien bienveillant, des pistes pour faire face et des ressources de crise si nécessaire.",
              )}
            </li>
            <li>
              {t(
                "You control exactly what is analyzed — no accounts, no scraping, no platform API calls.",
                "Vous contrôlez exactement ce qui est analysé — pas de compte, pas de récupération automatique, pas d’appel d’API de plateforme.",
              )}
            </li>
          </ul>
        </div>
      </details>
    </section>
  );
};


interface CheckPageProps {
  locale: Locale;
  label: string;
  onLabelChange: (v: string) => void;
  pastedText: string;
  onPastedTextChange: (v: string) => void;
  region: "ca" | "other" | "unspecified";
  onRegionChange: (v: "ca" | "other" | "unspecified") => void;
  attested: boolean;
  onAttestedChange: (v: boolean) => void;
  canSubmit: boolean;
  isSubmitting: boolean;
  error: string | null;
  onSubmit: () => void;
}

const CheckPage: React.FC<CheckPageProps> = (props) => {
  const t = (en: string, fr: string) => (props.locale === "fr" ? fr : en);
  const remainingChars = MAX_PASTED_CHARS - props.pastedText.length;
  const labelRemaining = MAX_LABEL_CHARS - props.label.length;

  return (
    <section className="check">
      <h2>{t("Paste text to check the comment climate", "Collez le texte pour vérifier le climat des commentaires")}</h2>
      <p className="page-disclaimer">
        {t(
          "We only analyze the text you paste here. Nothing is fetched or scraped automatically, and this is not a legal or clinical assessment — it does not analyze or label any individual commenter.",
          "Nous analysons uniquement le texte que vous collez ici. Rien n’est récupéré ou extrait automatiquement, et il ne s’agit pas d’une évaluation juridique ou clinique — aucun commentateur individuel n’est analysé ou étiqueté.",
        )}
      </p>

      <label className="field">
        <span>{t("Optional note (for you)", "Note facultative (pour vous)")}</span>
        <input
          type="text"
          value={props.label}
          maxLength={MAX_LABEL_CHARS}
          onChange={(e) => props.onLabelChange(e.target.value)}
          placeholder={t("e.g., \"Instagram post about my immigration story\"", "ex. « Publication Instagram sur mon histoire d’immigration »")}
        />
        <small>
          {t(
            `Max ${MAX_LABEL_CHARS} characters. Please avoid naming specific people.`,
            `Maximum ${MAX_LABEL_CHARS} caractères. Merci d’éviter de nommer des personnes précises.`,
          )}{" "}
          ({labelRemaining})
        </small>
      </label>

      <label className="field">
        <span>{t("Pasted text (post and/or comments)", "Texte collé (publication et/ou commentaires)")}</span>
        <textarea
          value={props.pastedText}
          maxLength={MAX_PASTED_CHARS}
          onChange={(e) => props.onPastedTextChange(e.target.value)}
          rows={10}
          placeholder={t(
            "Paste the parts of the post and comments you want us to check. You don’t need to include names, like counts, or timestamps.",
            "Collez les parties de la publication et des commentaires que vous souhaitez analyser. Inutile d’inclure les noms, les mentions « J’aime » ou les horodatages.",
          )}
        />
        <small>
          {t(
            `Up to ${MAX_PASTED_CHARS} characters. You can paste a post and a few comments together.`,
            `Jusqu’à ${MAX_PASTED_CHARS} caractères. Vous pouvez coller une publication et quelques commentaires ensemble.`,
          )}{" "}
          ({remainingChars})
        </small>
        <small className="textarea-disclaimer">
          {t(
            "We never fetch or scrape this content for you — only the text pasted above is checked.",
            "Nous n’allons jamais chercher ni extraire ce contenu pour vous — seul le texte collé ci-dessus est vérifié.",
          )}
        </small>
      </label>

      <fieldset className="field">
        <legend>{t("Where are you located?", "Où êtes-vous situé·e ?")}</legend>
        <small>
          {t(
            "This is only used to show crisis lines that may be relevant to you. It is never used to track you.",
            "Ces informations servent uniquement à afficher des lignes d’aide pertinentes pour vous. Elles ne sont jamais utilisées pour vous suivre.",
          )}
        </small>
        <div className="radio-group">
          <label>
            <input
              type="radio"
              checked={props.region === "ca"}
              onChange={() => props.onRegionChange("ca")}
            />
            {t("Canada", "Canada")}
          </label>
          <label>
            <input
              type="radio"
              checked={props.region === "other"}
              onChange={() => props.onRegionChange("other")}
            />
            {t("Outside Canada", "Hors du Canada")}
          </label>
          <label>
            <input
              type="radio"
              checked={props.region === "unspecified"}
              onChange={() => props.onRegionChange("unspecified")}
            />
            {t("Prefer not to say", "Préfère ne pas préciser")}
          </label>
        </div>
      </fieldset>

      <label className="field checkbox">
        <input
          type="checkbox"
          checked={props.attested}
          onChange={(e) => props.onAttestedChange(e.target.checked)}
        />
        <span>
          {t(
            "This is my post, or I’m supporting someone directly affected by it.",
            "C’est ma publication, ou j’accompagne directement la personne concernée.",
          )}
        </span>
      </label>

      {props.error && <div className="error">{props.error}</div>}

      <button
        type="button"
        className="primary"
        disabled={!props.canSubmit}
        onClick={props.onSubmit}
      >
        {props.isSubmitting
          ? t("Gently reviewing your text...", "Analyse en douceur de votre texte...")
          : t("Check comment climate", "Vérifier le climat des commentaires")}
      </button>
      <p className="page-disclaimer submit-disclaimer">
        {t(
          "This produces an AI estimate only — not legal advice, not a diagnosis, and not a judgment about any person.",
          "Ceci produit uniquement une estimation par IA — ni avis juridique, ni diagnostic, ni jugement sur une personne.",
        )}
      </p>
    </section>
  );
};


interface ResultsPageProps {
  locale: Locale;
  result: AnalyzeResponse;
  feedbackSent: boolean;
  onFeedback: (helpful: boolean, comment?: string) => void;
  onCheckAnother: () => void;
}

const ResultsPage: React.FC<ResultsPageProps> = ({
  locale,
  result,
  feedbackSent,
  onFeedback,
  onCheckAnother,
}) => {
  const t = (en: string, fr: string) => (locale === "fr" ? fr : en);

  const [showDetails, setShowDetails] = useState(false);
  const [feedbackComment, setFeedbackComment] = useState("");

  const bandClass = `band-${result.severity_band}`;

  return (
    <section className="results">
      <header className={`results-header ${bandClass}`}>
        <div className="band-label">
          <span>{t("Comment climate", "Climat des commentaires")}</span>
          <span className={`band-chip band-chip-${result.severity_band}`}>
            {t(
              result.severity_band === "low"
                ? "Calm"
                : result.severity_band === "moderate"
                ? "Mixed"
                : result.severity_band === "high"
                ? "Heavy"
                : "Very heavy",
              result.severity_band === "low"
                ? "Calme"
                : result.severity_band === "moderate"
                ? "Mitigé"
                : result.severity_band === "high"
                ? "Lourd"
                : "Très lourd",
            )}
          </span>
        </div>
        <p>{result.summary_text}</p>
        {result.crisis_tier && (
          <div className="crisis-indicator">
            {t(
              "This text includes mentions of self-harm or very serious distress. Crisis resources are shown below.",
              "Ce texte inclut des mentions d’automutilation ou de détresse grave. Des ressources d’aide sont affichées ci-dessous.",
            )}
          </div>
        )}
      </header>

      <section className="results-body">
        <p className="page-disclaimer results-disclaimer">
          {t(
            "This is an AI-generated estimate, not a legal or clinical judgment. It describes the pasted text only — it does not identify, label, or judge any individual.",
            "Il s’agit d’une estimation générée par IA, non d’un jugement juridique ou clinique. Elle décrit uniquement le texte collé — elle n’identifie, n’étiquette ni ne juge aucune personne.",
          )}
        </p>

        <button
          type="button"
          className="link-button"
          onClick={() => setShowDetails((v) => !v)}
        >
          {showDetails
            ? t("Hide details and how this works", "Masquer les détails et le fonctionnement")
            : t("See score details and how this works", "Voir les détails du score et le fonctionnement")}
        </button>

        {showDetails && (
          <div className="score-details">
            <p>
              {t("Internal score:", "Score interne :")} <strong>{result.hate_score.toFixed(1)}</strong> / 100
            </p>
            <p>
              {t("Top contributing categories:", "Principales catégories contributrices :")}{" "}
              {result.top_categories.join(", ") || t("none", "aucune")}
            </p>
            <p className="explanation">
              {t(
                `This estimate is based on an AI moderation model and a deterministic scoring rule set (version ${result.scoring_version}). It can make mistakes and is not a legal judgment.`,
                `Cette estimation est basée sur un modèle d’IA de modération et un ensemble de règles de calcul déterministe (version ${result.scoring_version}). Elle peut se tromper et ne constitue pas un avis juridique.`,
              )}
            </p>
          </div>
        )}

        <div className="support-block">
          <h3>{result.support_content.title}</h3>
          {result.support_content.body_paragraphs.map((p, idx) => (
            <p key={idx}>{p}</p>
          ))}
          {result.support_content.suggested_actions.length > 0 && (
            <>
              <h4>{t("You might consider:", "Vous pouvez envisager :")}</h4>
              <ul>
                {result.support_content.suggested_actions.map((a, idx) => (
                  <li key={idx}>{a}</li>
                ))}
              </ul>
            </>
          )}
          {result.support_content.crisis_resources.length > 0 && (
            <>
              <h4>{t("If you feel in crisis:", "Si vous êtes en situation de crise :")}</h4>
              <ul className="crisis-list">
                {result.support_content.crisis_resources.map((r, idx) => (
                  <li key={idx}>
                    <strong>{r.name}</strong> — {r.description} ({r.contact})
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>

        <p className="privacy-note">
          {t(
            "We don’t store what you paste long term — only an anonymized score and categories to help improve this tool.",
            "Nous ne conservons pas durablement ce que vous collez — seulement un score anonymisé et des catégories pour améliorer cet outil.",
          )}
        </p>

        <div className="feedback-section">
          <h4>{t("Was this helpful?", "Était-ce utile ?")}</h4>
          {feedbackSent ? (
            <p>{t("Thank you for your feedback.", "Merci pour votre retour.")}</p>
          ) : (
            <>
              <div className="feedback-buttons">
                <button
                  type="button"
                  onClick={() => onFeedback(true, feedbackComment || undefined)}
                >
                  👍 {t("Helpful", "Utile")}
                </button>
                <button
                  type="button"
                  onClick={() => onFeedback(false, feedbackComment || undefined)}
                >
                  👎 {t("Not quite right", "Pas tout à fait")}
                </button>
              </div>
              <textarea
                rows={3}
                value={feedbackComment}
                maxLength={500}
                onChange={(e) => setFeedbackComment(e.target.value)}
                placeholder={t(
                  "Optional: anything you’d like to tell us?",
                  "Facultatif : quelque chose que vous souhaitez nous dire ?",
                )}
              />
              <small className="feedback-hint">
                {t(
                  `Up to 500 characters. Please avoid sharing names or private details.`,
                  `Jusqu’à 500 caractères. Merci d’éviter de partager des noms ou des détails privés.`,
                )}{" "}
                ({500 - feedbackComment.length})
              </small>
            </>
          )}
        </div>

        <button type="button" className="secondary" onClick={onCheckAnother}>
          {t("Check another text", "Analyser un autre texte")}
        </button>
      </section>
    </section>
  );
};


const PwaPrompt: React.FC<{ locale: Locale; onDismiss: () => void }> = ({ locale, onDismiss }) => {
  const t = (en: string, fr: string) => (locale === "fr" ? fr : en);

  const handleAdd = () => {
    // We cannot reliably trigger browser-native add-to-home-screen here;
    // this banner is mainly a gentle nudge. Dismiss it regardless.
    onDismiss();
  };

  return (
    <div className="pwa-prompt">
      <div className="pwa-content">
        <p>
          {t(
            "Use this tool like an app? Add Comment Climate Check to your home screen.",
            "Utiliser cet outil comme une app ? Ajoutez Comment Climate Check à votre écran d’accueil.",
          )}
        </p>
        <div className="pwa-actions">
          <button type="button" onClick={onDismiss}>
            {t("Not now", "Pas maintenant")}
          </button>
          <button type="button" onClick={handleAdd}>
            {t("OK", "OK")}
          </button>
        </div>
      </div>
    </div>
  );
};

