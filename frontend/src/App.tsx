import React, { useEffect, useState } from "react";
import { analyzeText, fetchHealthz, fetchMetricsSummary, sendFeedback } from "./api";
import {
  AnalyzeRequest,
  AnalyzeResponse,
  FeedbackRequest,
  HealthzResponse,
  MetricsSummaryResponse,
  SeverityBand,
} from "./types";

type Page = "landing" | "check" | "results" | "metrics" | "guides";

type Locale = "en" | "fr";

type ComposerSeed = {
  page: Page;
  label: string;
  pastedText: string;
};

const MAX_PASTED_CHARS = 5000;
const MAX_LABEL_CHARS = 200;
const GITHUB_SPONSORS_URL = "https://github.com/sponsors/bhalla1993";

interface GuideLink {
  name: string;
  descriptionEn: string;
  descriptionFr: string;
  contact: string;
  url: string;
}

interface GuideCategory {
  titleEn: string;
  titleFr: string;
  links: GuideLink[];
}

// Curated, non-clinical, non-legal external resources. These are third-party
// services we do not run or control — kept as a static, zero-tracking list
// so this hub costs $0 and stores no data. Please review periodically for
// dead links or updated contact details.
const SUPPORT_GUIDES: GuideCategory[] = [
  {
    titleEn: "If you're in crisis right now",
    titleFr: "Si vous êtes en crise en ce moment",
    links: [
      {
        name: "988 Suicide Crisis Helpline",
        descriptionEn:
          "Free, confidential phone or text support for anyone thinking about suicide or in emotional crisis.",
        descriptionFr:
          "Soutien téléphonique ou par texto gratuit et confidentiel pour toute personne pensant au suicide ou en détresse émotionnelle.",
        contact: "Call or text 988 (Canada & US)",
        url: "https://988.ca/",
      },
      {
        name: "Kids Help Phone (Canada, youth)",
        descriptionEn:
          "Confidential support for young people dealing with overwhelming, unsafe, or distressing situations.",
        descriptionFr:
          "Soutien confidentiel pour les jeunes vivant des situations accablantes, dangereuses ou de détresse.",
        contact: "1-800-668-6868 · kidshelpphone.ca",
        url: "https://kidshelpphone.ca/",
      },
      {
        name: "Crisis Text Line",
        descriptionEn: "Free, 24/7 text-based support from a trained crisis counsellor.",
        descriptionFr: "Soutien gratuit par texto, 24 h/24 et 7 j/7, avec un intervenant de crise formé.",
        contact: "Text HOME to 741741 (Canada & US)",
        url: "https://www.crisistextline.org/",
      },
      {
        name: "Find A Helpline",
        descriptionEn:
          "A directory of crisis helplines in many countries — useful if you're outside Canada or the US.",
        descriptionFr:
          "Un répertoire de lignes d'aide en cas de crise dans de nombreux pays — utile si vous êtes hors du Canada ou des États-Unis.",
        contact: "findahelpline.com",
        url: "https://findahelpline.com/",
      },
    ],
  },
  {
    titleEn: "Online harassment & hate support",
    titleFr: "Soutien contre le harcèlement et la haine en ligne",
    links: [
      {
        name: "The Cybersmile Foundation",
        descriptionEn:
          "An international nonprofit offering guidance and support for people affected by online abuse, harassment, and hate.",
        descriptionFr:
          "Un organisme international à but non lucratif offrant des conseils et du soutien aux personnes touchées par les abus, le harcèlement ou la haine en ligne.",
        contact: "cybersmile.org",
        url: "https://www.cybersmile.org/",
      },
      {
        name: "Canadian Anti-Hate Network",
        descriptionEn:
          "A Canadian nonprofit tracking hate groups and offering resources for people affected by hate-motivated harassment.",
        descriptionFr:
          "Un organisme canadien à but non lucratif qui documente les groupes haineux et offre des ressources aux personnes touchées par le harcèlement motivé par la haine.",
        contact: "antihate.ca",
        url: "https://www.antihate.ca/",
      },
      {
        name: "PREVNet",
        descriptionEn:
          "A Canadian network focused on bullying prevention, with resources for youth, parents, and educators.",
        descriptionFr:
          "Un réseau canadien axé sur la prévention de l'intimidation, avec des ressources pour les jeunes, les parents et les éducateurs.",
        contact: "prevnet.ca",
        url: "https://www.prevnet.ca/",
      },
    ],
  },
  {
    titleEn: "General emotional support & wellbeing",
    titleFr: "Soutien émotionnel général et bien-être",
    links: [
      {
        name: "Wellness Together Canada",
        descriptionEn:
          "A free, federally funded portal offering mental health and substance-use support tools and counselling.",
        descriptionFr:
          "Un portail gratuit financé par le gouvernement fédéral offrant des outils de soutien en santé mentale et en consommation de substances, ainsi que du counseling.",
        contact: "wellnesstogether.ca",
        url: "https://www.wellnesstogether.ca/",
      },
      {
        name: "7 Cups",
        descriptionEn:
          "Free, anonymous peer-support chat with trained active listeners, available worldwide.",
        descriptionFr:
          "Clavardage de soutien par les pairs, gratuit et anonyme, avec des auditeurs actifs formés, disponible partout dans le monde.",
        contact: "7cups.com",
        url: "https://www.7cups.com/",
      },
      {
        name: "Befrienders Worldwide",
        descriptionEn: "An international directory of emotional-support helplines across many countries.",
        descriptionFr:
          "Un répertoire international de lignes d'aide au soutien émotionnel dans de nombreux pays.",
        contact: "befrienders.org",
        url: "https://www.befrienders.org/",
      },
    ],
  },
];

const getInitialComposerSeed = (): ComposerSeed => {
  if (typeof window === "undefined") {
    return {
      page: "landing",
      label: "",
      pastedText: "",
    };
  }

  if (window.location.pathname !== "/share") {
    return {
      page: "landing",
      label: "",
      pastedText: "",
    };
  }

  const params = new URLSearchParams(window.location.search);
  const title = params.get("title")?.trim() ?? "";
  const text = params.get("text")?.trim() ?? "";
  const url = params.get("url")?.trim() ?? "";
  const pieces = [title, text, url].filter(Boolean);

  return {
    page: pieces.length > 0 ? "check" : "landing",
    label: title || "",
    pastedText: pieces.join("\n\n"),
  };
};

const App: React.FC = () => {
  const initialComposerSeed = getInitialComposerSeed();
  const [page, setPage] = useState<Page>(initialComposerSeed.page);
  const [locale, setLocale] = useState<Locale>("en");

  const [label, setLabel] = useState(initialComposerSeed.label);
  const [pastedText, setPastedText] = useState(initialComposerSeed.pastedText);
  const [region, setRegion] = useState<"ca" | "other" | "unspecified">("unspecified");
  const [attested, setAttested] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [result, setResult] = useState<AnalyzeResponse | null>(null);
  const [feedbackSent, setFeedbackSent] = useState(false);
  const [showPwaPrompt, setShowPwaPrompt] = useState(false);
  const [serviceHealth, setServiceHealth] = useState<HealthzResponse | null>(null);
  const [serviceHealthState, setServiceHealthState] = useState<"loading" | "ok" | "degraded" | "unavailable">(
    "loading",
  );
  const [metricsTokenInput, setMetricsTokenInput] = useState("");
  const [metricsSummary, setMetricsSummary] = useState<MetricsSummaryResponse | null>(null);
  const [metricsLoading, setMetricsLoading] = useState(false);
  const [metricsError, setMetricsError] = useState<string | null>(null);
  const [metricsDays, setMetricsDays] = useState(7);
  const [sessionCheckCount, setSessionCheckCount] = useState<number>(() => {
    if (typeof window === "undefined") return 0;
    const raw = window.sessionStorage.getItem("ccc_session_check_count");
    const parsed = raw ? parseInt(raw, 10) : 0;
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  });
  const kofiUrl = (import.meta.env.VITE_KOFI_URL as string | undefined)?.trim();

  useEffect(() => {
    let isMounted = true;

    const loadHealth = async () => {
      try {
        const health = await fetchHealthz();
        if (!isMounted) return;

        setServiceHealth(health);
        setServiceHealthState(health.moderation_up ? "ok" : "degraded");
      } catch {
        if (!isMounted) return;

        setServiceHealth(null);
        setServiceHealthState("unavailable");
      }
    };

    loadHealth();

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const savedToken = window.sessionStorage.getItem("ccc_metrics_token");
    if (savedToken) {
      setMetricsTokenInput(savedToken);
    }
  }, []);

  useEffect(() => {
    // Once we've read the shared text into the composer, drop the /share
    // query string so a page refresh or back-navigation doesn't re-seed it.
    if (typeof window === "undefined") return;
    if (window.location.pathname === "/share") {
      window.history.replaceState({}, "", "/");
    }
  }, []);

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
        // Session-only counter (Track B): purely client-side, cleared on
        // tab/browser close, never sent to the backend.
        const nextCount = sessionCheckCount + 1;
        window.sessionStorage.setItem("ccc_session_check_count", String(nextCount));
        setSessionCheckCount(nextCount);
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

  const handleOpenMetrics = () => {
    setPage("metrics");
    setError(null);
    setFeedbackSent(false);
  };

  const handleOpenGuides = () => {
    setPage("guides");
    setError(null);
  };

  const handleLoadMetrics = async (overrideToken?: string, overrideDays?: number) => {
    const token = (overrideToken ?? metricsTokenInput).trim();
    const days = overrideDays ?? metricsDays;

    if (!token) {
      setMetricsError(locale === "fr" ? "Veuillez saisir le jeton du tableau de bord." : "Please enter the dashboard token.");
      return;
    }

    setMetricsLoading(true);
    setMetricsError(null);

    try {
      const summary = await fetchMetricsSummary(token, days);
      setMetricsSummary(summary);
      setMetricsDays(days);
      setMetricsTokenInput(token);
      if (typeof window !== "undefined") {
        window.sessionStorage.setItem("ccc_metrics_token", token);
      }
    } catch (e: any) {
      setMetricsSummary(null);
      setMetricsError(
        e?.message ??
          (locale === "fr"
            ? "Impossible de charger le tableau de bord pour le moment."
            : "We couldn’t load the dashboard right now."),
      );
    } finally {
      setMetricsLoading(false);
    }
  };

  // Never show the donation/support-the-project ask alongside crisis-tier
  // results (Track E, Blueprint Principle 5) — suppress it for that view only.
  const isCrisisResultsView = page === "results" && !!result?.crisis_tier;

  const serviceBanner =
    serviceHealthState === "degraded"
      ? locale === "fr"
        ? "La vérification de sécurité fonctionne, mais les réponses peuvent être plus lentes que d’habitude."
        : "The safety checker is up, but responses may be slower than usual."
      : serviceHealthState === "unavailable"
        ? locale === "fr"
          ? "Nous avons du mal à joindre la vérification de sécurité en ce moment. Réessayez dans un instant si quelque chose échoue."
          : "We’re having trouble reaching the safety checker right now. Try again in a moment if something fails."
        : null;

  return (
    <div className="app-root">
      <a className="skip-link" href="#app-main">
        {locale === "fr" ? "Aller au contenu principal" : "Skip to main content"}
      </a>
      <header className="app-header">
        <button
          type="button"
          className="app-header-titles app-header-home-button"
          onClick={() => setPage("landing")}
          aria-label={locale === "fr" ? "Aller à l’accueil" : "Go to home screen"}
        >
          <div className="app-title">Comment Climate Check</div>
          <div className="app-subtitle">
            {locale === "fr"
              ? "Outil de soutien basé sur l’IA · Ni avis juridique, ni affilié à Meta ou à un gouvernement"
              : "AI support tool · Not legal advice · Not affiliated with Meta or any government"}
          </div>
        </button>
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

      {serviceBanner && (
        <div className={`service-banner service-banner-${serviceHealthState}`} role="status" aria-live="polite">
          <span className="service-banner-label">
            {locale === "fr" ? "État du service" : "Service status"}
          </span>
          <span className="service-banner-copy">{serviceBanner}</span>
          {serviceHealth?.version && (
            <span className="service-banner-meta">
              {locale === "fr" ? "Version" : "Version"} {serviceHealth.version}
            </span>
          )}
        </div>
      )}

      <main className="app-main" id="app-main">
        {page === "landing" && (
          <LandingPage locale={locale} onGetStarted={handleNavigateToCheck} onOpenGuides={handleOpenGuides} />
        )}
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
            sessionCheckCount={sessionCheckCount}
            onFeedback={handleFeedback}
            onOpenGuides={handleOpenGuides}
            onCheckAnother={() => {
              setPastedText("");
              setLabel("");
              setAttested(false);
              setError(null);
              setPage("check");
            }}
          />
        )}
        {page === "guides" && <SupportGuidesHubPage locale={locale} onBack={() => setPage("landing")} />}
        {page === "metrics" && (
          <MetricsDashboard
            locale={locale}
            tokenInput={metricsTokenInput}
            days={metricsDays}
            summary={metricsSummary}
            loading={metricsLoading}
            error={metricsError}
            onTokenInputChange={setMetricsTokenInput}
            onDaysChange={setMetricsDays}
            onLoad={() => void handleLoadMetrics()}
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
        <div className="app-footer-actions">
          <button type="button" className="footer-link-button" onClick={handleOpenGuides}>
            {locale === "fr" ? "Centre de ressources de soutien" : "Support guides hub"}
          </button>
          {!isCrisisResultsView && (
            <button type="button" className="footer-link-button" onClick={handleOpenMetrics}>
              {locale === "fr" ? "Tableau de bord fondateur" : "Founder dashboard"}
            </button>
          )}
        </div>
        {!isCrisisResultsView && (
          <div className="support-links">
            <p className="support-links-title">
              {locale === "fr" ? "Soutenir le projet" : "Support the project"}
            </p>
            <div className="support-links-actions">
              <a
                className="support-link-button"
                href={GITHUB_SPONSORS_URL}
                target="_blank"
                rel="noreferrer"
              >
                GitHub Sponsors
              </a>
              {kofiUrl && (
                <a className="support-link-button" href={kofiUrl} target="_blank" rel="noreferrer">
                  Ko-fi
                </a>
              )}
            </div>
            <small>
              {locale === "fr"
                ? "Liens externes seulement. Aucun paiement ni suivi ne passe par cette application."
                : "External links only. No payments or tracking pass through this app."}
            </small>
          </div>
        )}
      </footer>

      {showPwaPrompt && <PwaPrompt locale={locale} onDismiss={handleDismissPwaPrompt} />}
    </div>
  );
};

export default App;


const LandingPage: React.FC<{ locale: Locale; onGetStarted: () => void; onOpenGuides: () => void }> = ({
  locale,
  onGetStarted,
  onOpenGuides,
}) => {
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
        <button type="button" className="secondary" onClick={onOpenGuides}>
          {t("Browse support guides", "Parcourir les guides de soutien")}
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
  const labelHelpId = "ccc-label-help";
  const pasteHelpId = "ccc-paste-help";
  const pasteDisclaimerId = "ccc-paste-disclaimer";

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
          aria-describedby={labelHelpId}
          placeholder={t("e.g., \"Instagram post about my immigration story\"", "ex. « Publication Instagram sur mon histoire d’immigration »")}
        />
        <small id={labelHelpId}>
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
          aria-describedby={`${pasteHelpId} ${pasteDisclaimerId}`}
          placeholder={t(
            "Paste the parts of the post and comments you want us to check. You don’t need to include names, like counts, or timestamps.",
            "Collez les parties de la publication et des commentaires que vous souhaitez analyser. Inutile d’inclure les noms, les mentions « J’aime » ou les horodatages.",
          )}
        />
        <small id={pasteHelpId}>
          {t(
            `Up to ${MAX_PASTED_CHARS} characters. You can paste a post and a few comments together.`,
            `Jusqu’à ${MAX_PASTED_CHARS} caractères. Vous pouvez coller une publication et quelques commentaires ensemble.`,
          )}{" "}
          ({remainingChars})
        </small>
        <small className="textarea-disclaimer" id={pasteDisclaimerId}>
          {t(
            "We never fetch or scrape this content for you — only the text pasted above is checked.",
            "Nous n’allons jamais chercher ni extraire ce contenu pour vous — seul le texte collé ci-dessus est vérifié.",
          )}
        </small>
      </label>

      {props.isSubmitting && (
        <div className="loading-panel" aria-live="polite">
          <div className="loading-dots" aria-hidden="true">
            <span />
            <span />
            <span />
          </div>
          <p>
            {t(
              "Reviewing your text gently. This usually takes just a moment.",
              "Analyse en douceur de votre texte. Cela prend généralement un instant.",
            )}
          </p>
        </div>
      )}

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

      {props.error && (
        <div className="error" role="alert">
          {props.error}
        </div>
      )}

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
  sessionCheckCount: number;
  onFeedback: (helpful: boolean, comment?: string) => void;
  onOpenGuides: () => void;
  onCheckAnother: () => void;
}

const ResultsPage: React.FC<ResultsPageProps> = ({
  locale,
  result,
  feedbackSent,
  sessionCheckCount,
  onFeedback,
  onOpenGuides,
  onCheckAnother,
}) => {
  const t = (en: string, fr: string) => (locale === "fr" ? fr : en);

  const [showDetails, setShowDetails] = useState(false);
  const [feedbackComment, setFeedbackComment] = useState("");

  const bandClass = `band-${result.severity_band}`;
  const explainerTone =
    result.severity_band === "low"
      ? t(
          "This text looks relatively calm, though a few parts may still feel uncomfortable.",
          "Ce texte semble plutôt calme, même si certaines parties peuvent rester inconfortables.",
        )
      : result.severity_band === "moderate"
        ? t(
            "This text has mixed signals. Some parts feel calmer, while others may feel dismissive or tiring.",
            "Ce texte présente des signaux mixtes. Certaines parties sont plus calmes, tandis que d’autres peuvent sembler dépréciatives ou fatigantes.",
          )
        : result.severity_band === "high"
          ? t(
              "This text reads as heavy and likely feels personally sharp or hostile.",
              "Ce texte paraît lourd et risque de sembler personnellement agressif ou hostile.",
            )
          : t(
              "This text appears very heavy and may feel deeply upsetting or unsafe to read.",
              "Ce texte paraît très lourd et peut être profondément perturbant ou inconfortable à lire.",
            );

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
          {result.mixed_signals && (
            <span className="mixed-signals-pill">
              {t("Multiple concerns", "Plusieurs préoccupations")}
            </span>
          )}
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

        <section className="results-explainer" aria-labelledby="results-explainer-title">
          <div className="results-explainer-header">
            <h4 id="results-explainer-title">
              {t("How this result is read", "Comment interpréter ce résultat")}
            </h4>
            <p>{explainerTone}</p>
          </div>
          <div className="explainer-grid">
            <article className="explainer-card">
              <h5>{t("What the band means", "Ce que signifie la bande")}</h5>
              <p>
                {t(
                  "We turn the internal 0–100 estimate into a calmer band so the result is easier to scan quickly.",
                  "Nous transformons l’estimation interne de 0 à 100 en une bande plus lisible pour faciliter la lecture rapide.",
                )}
              </p>
            </article>
            <article className="explainer-card">
              <h5>{t("What we look at", "Ce que nous examinons")}</h5>
              <p>
                {t(
                  "The model looks for language signals such as identity-based insults, harassment, violence, or self-harm cues.",
                  "Le modèle repère des signaux de langage comme les insultes liées à l’identité, le harcèlement, la violence ou des indices d’automutilation.",
                )}
              </p>
            </article>
            <article className="explainer-card">
              <h5>{t("What this is not", "Ce que cela n’est pas")}</h5>
              <p>
                {t(
                  "This is not a legal, clinical, or moderation judgment, and it never labels a person.",
                  "Ce n’est ni un jugement juridique, ni clinique, ni de modération, et cela n’étiquette jamais une personne.",
                )}
              </p>
            </article>
            {result.mixed_signals && (
              <article className="explainer-card">
                <h5>{t("Why “Multiple concerns”?", "Pourquoi « Plusieurs préoccupations » ?")}</h5>
                <p>
                  {t(
                    "This pasted text triggered more than one type of concerning signal (for example, both identity-based and harassment-related language). We score the whole pasted text as one unit, so this does not mean specific lines were separated out.",
                    "Ce texte collé a déclenché plus d’un type de signal préoccupant (par exemple, à la fois un langage lié à l’identité et un langage lié au harcèlement). Nous évaluons l’ensemble du texte collé comme une seule unité, donc cela ne signifie pas que des lignes précises ont été isolées.",
                  )}
                </p>
              </article>
            )}
          </div>
        </section>

        <button type="button" className="link-button" onClick={() => setShowDetails((v) => !v)}>
          {showDetails
            ? t("Hide technical details", "Masquer les détails techniques")
            : t("See technical details", "Voir les détails techniques")}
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
          <button type="button" className="link-button guides-link" onClick={onOpenGuides}>
            {t("See more support guides →", "Voir plus de guides de soutien →")}
          </button>
        </div>

        <p className="privacy-note">
          {t(
            "We don’t store what you paste long term — only an anonymized score and categories to help improve this tool.",
            "Nous ne conservons pas durablement ce que vous collez — seulement un score anonymisé et des catégories pour améliorer cet outil.",
          )}
        </p>
        <p className="session-counter">
          {t(
            `You’ve checked ${sessionCheckCount} text${sessionCheckCount === 1 ? "" : "s"} this session.`,
            `Vous avez vérifié ${sessionCheckCount} texte${sessionCheckCount === 1 ? "" : "s"} pendant cette session.`,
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


interface MetricsDashboardProps {
  locale: Locale;
  tokenInput: string;
  days: number;
  summary: MetricsSummaryResponse | null;
  loading: boolean;
  error: string | null;
  onTokenInputChange: (value: string) => void;
  onDaysChange: (value: number) => void;
  onLoad: () => void;
}

const MetricsDashboard: React.FC<MetricsDashboardProps> = ({
  locale,
  tokenInput,
  days,
  summary,
  loading,
  error,
  onTokenInputChange,
  onDaysChange,
  onLoad,
}) => {
  const t = (en: string, fr: string) => (locale === "fr" ? fr : en);

  const helpfulRate =
    summary && summary.feedback_count > 0
      ? Math.round((summary.helpful_feedback_count / summary.feedback_count) * 100)
      : null;

  const bandEntries = summary ? Object.entries(summary.band_counts) : [];
  const bandMax = Math.max(...bandEntries.map(([, value]) => value), 1);
  const categoryEntries = summary ? Object.entries(summary.category_counts) : [];

  return (
    <section className="metrics-dashboard">
      <h2>{t("Founder dashboard", "Tableau de bord fondateur")}</h2>
      <p className="page-disclaimer">
        {t(
          "This dashboard shows aggregate counts only. It is protected by a private bearer token and stores the token only in this browser session.",
          "Ce tableau de bord affiche uniquement des agrégats. Il est protégé par un jeton privé et ne le conserve que dans cette session du navigateur.",
        )}
      </p>

      <div className="metrics-auth-card">
        <label className="field">
          <span>{t("Dashboard token", "Jeton du tableau de bord")}</span>
          <input
            type="password"
            value={tokenInput}
            onChange={(e) => onTokenInputChange(e.target.value)}
            placeholder={t("Paste the founder token from env", "Collez le jeton fondateur depuis l’env")}
          />
          <small>
            {t(
              "The token stays only in session storage on this browser unless you clear it.",
              "Le jeton reste uniquement dans le stockage de session de ce navigateur, sauf si vous l’effacez.",
            )}
          </small>
        </label>

        <div className="metrics-controls">
          <label className="metrics-select">
            <span>{t("Window", "Fenêtre")}</span>
            <select value={days} onChange={(e) => onDaysChange(Number(e.target.value))}>
              <option value={7}>7 {t("days", "jours")}</option>
              <option value={14}>14 {t("days", "jours")}</option>
              <option value={30}>30 {t("days", "jours")}</option>
            </select>
          </label>
          <button type="button" className="primary" onClick={onLoad} disabled={loading}>
            {loading ? t("Loading...", "Chargement...") : t("Load metrics", "Charger les métriques")}
          </button>
        </div>

        {error && (
          <div className="error" role="alert">
            {error}
          </div>
        )}
      </div>

      {loading && (
        <div className="loading-panel" aria-live="polite">
          <div className="loading-dots" aria-hidden="true">
            <span />
            <span />
            <span />
          </div>
          <p>{t("Loading aggregate numbers...", "Chargement des agrégats...")}</p>
        </div>
      )}

      {summary && (
        <>
          <div className="metrics-summary-grid">
            <article className="metrics-card">
              <span>{t("Checks", "Vérifications")}</span>
              <strong>{summary.analysis_count}</strong>
            </article>
            <article className="metrics-card">
              <span>{t("Feedback entries", "Retours")}</span>
              <strong>{summary.feedback_count}</strong>
            </article>
            <article className="metrics-card">
              <span>{t("Helpful rate", "Taux utile")}</span>
              <strong>{helpfulRate === null ? "—" : `${helpfulRate}%`}</strong>
            </article>
            <article className="metrics-card">
              <span>{t("Window", "Fenêtre")}</span>
              <strong>{summary.window_days}d</strong>
            </article>
          </div>

          <div className="metrics-panels">
            <section className="metrics-panel">
              <h3>{t("Severity mix", "Répartition des niveaux")}</h3>
              <div className="metrics-bars">
                {bandEntries.map(([band, value]) => {
                  const width = `${Math.max(6, Math.round((value / bandMax) * 100))}%`;
                  return (
                    <div className="metrics-bar-row" key={band}>
                      <span className={`band-chip band-chip-${band}`}>{band}</span>
                      <div className="metrics-bar-track" aria-hidden="true">
                        <div className={`metrics-bar metrics-bar-${band}`} style={{ width }} />
                      </div>
                      <strong>{value}</strong>
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="metrics-panel">
              <h3>{t("Top categories", "Principales catégories")}</h3>
              <ul className="metrics-list">
                {categoryEntries.length === 0 ? (
                  <li>{t("No categories yet.", "Aucune catégorie pour le moment.")}</li>
                ) : (
                  categoryEntries.map(([category, value]) => <li key={category}>{category} · {value}</li>)
                )}
              </ul>
            </section>

            <section className="metrics-panel metrics-panel-wide">
              <h3>{t("Daily trend", "Tendance quotidienne")}</h3>
              <div className="metrics-days">
                {summary.daily_buckets.length === 0 ? (
                  <p>{t("No activity in this window.", "Aucune activité sur cette fenêtre.")}</p>
                ) : (
                  summary.daily_buckets.map((bucket) => {
                    const dayWidth = Math.max(
                      10,
                      Math.round(
                        (bucket.analyses / Math.max(...summary.daily_buckets.map((entry) => entry.analyses), 1)) *
                          100,
                      ),
                    );
                    return (
                      <div className="metrics-day-row" key={bucket.date}>
                        <span>{bucket.date}</span>
                        <div className="metrics-day-track" aria-hidden="true">
                          <div className="metrics-day-fill" style={{ width: `${dayWidth}%` }} />
                        </div>
                        <strong>
                          {bucket.analyses}/{bucket.feedback}
                        </strong>
                      </div>
                    );
                  })
                )}
              </div>
              <p className="metrics-note">
                {t(
                  "Daily trend shows checks/feedback as analyses/feedback counts for the selected window.",
                  "La tendance quotidienne montre les vérifications/retours sous forme de comptes analyses/retours pour la fenêtre choisie.",
                )}
              </p>
            </section>
          </div>
        </>
      )}
    </section>
  );
};


const SupportGuidesHubPage: React.FC<{ locale: Locale; onBack: () => void }> = ({ locale, onBack }) => {
  const t = (en: string, fr: string) => (locale === "fr" ? fr : en);

  return (
    <section className="guides-hub">
      <button type="button" className="link-button" onClick={onBack}>
        {t("← Back to home", "← Retour à l’accueil")}
      </button>
      <h2>{t("Support guides hub", "Centre de ressources de soutien")}</h2>
      <p className="page-disclaimer">
        {t(
          "This hub lists external, third-party resources that we did not create and do not control or monitor. It is not medical or legal advice, and it is not itself a crisis service. If you or someone else is in immediate danger, please contact local emergency services right away.",
          "Ce centre répertorie des ressources externes, tierces, que nous n’avons pas créées et que nous ne contrôlons ni ne surveillons. Il ne s’agit pas d’un avis médical ou juridique, ni d’un service de crise en soi. Si vous ou une autre personne êtes en danger immédiat, veuillez contacter les services d’urgence locaux sans attendre.",
        )}
      </p>

      {SUPPORT_GUIDES.map((category) => (
        <div className="guide-category" key={category.titleEn}>
          <h3>{t(category.titleEn, category.titleFr)}</h3>
          <ul className="guide-list">
            {category.links.map((link) => (
              <li className="guide-item" key={link.name}>
                <div className="guide-item-header">
                  <strong>{link.name}</strong>
                  <a href={link.url} target="_blank" rel="noreferrer">
                    {t("Visit", "Visiter")} →
                  </a>
                </div>
                <p>{t(link.descriptionEn, link.descriptionFr)}</p>
                <small>{link.contact}</small>
              </li>
            ))}
          </ul>
        </div>
      ))}

      <p className="page-disclaimer guides-footer-note">
        {t(
          "Know a resource that should be here? Reach out via the project's GitHub repository.",
          "Vous connaissez une ressource qui devrait figurer ici ? Contactez-nous via le dépôt GitHub du projet.",
        )}
      </p>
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

