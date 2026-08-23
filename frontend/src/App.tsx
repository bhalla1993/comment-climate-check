import React, { useEffect, useMemo, useState } from "react";
import { analyzeText, fetchHealthz, fetchMetricsSummary, sendFeedback } from "./api";
import { analyzePasteQuality, combineSplitPaste } from "./pasteQuality";
import { loadSessionRecap, pushSessionRecap, SessionRecapEntry } from "./sessionRecap";
import {
  buildSupportSummary,
  getActionCards,
  Situation,
} from "./supportActions";
import {
  AnalyzeRequest,
  AnalyzeResponse,
  FeedbackRequest,
  HealthzResponse,
  MetricsSummaryResponse,
  SeverityBand,
} from "./types";

type Page = "landing" | "check" | "results" | "metrics" | "guides" | "terms" | "privacy";

type Locale = "en" | "fr";

type InputMode = "single" | "split";

type ComposerSeed = {
  page: Page;
  label: string;
  pastedText: string;
};

const MAX_PASTED_CHARS = 5000;
const MAX_LABEL_CHARS = 200;
const GITHUB_SPONSORS_URL = "https://github.com/sponsors/bhalla1993";

const localizeCategoryLabel = (label: string, locale: Locale): string => {
  if (locale !== "fr") return label;
  const map: Record<string, string> = {
    "self-harm / crisis signals": "automutilation / signaux de crise",
    "identity-based insults": "insultes liées à l’identité",
    "harassment/abuse": "harcèlement / abus",
    violence: "violence",
  };
  return map[label] ?? label;
};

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
      {
        name: "Egale Canada",
        descriptionEn:
          "National organization supporting 2SLGBTQI communities, including resources related to safety, wellbeing, and online harm.",
        descriptionFr:
          "Organisme national soutenant les communautés 2SLGBTQI, y compris des ressources liées à la sécurité, au bien-être et aux préjudices en ligne.",
        contact: "egale.ca",
        url: "https://egale.ca/",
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
        name: "Talk Suicide Canada",
        descriptionEn:
          "24/7 bilingual suicide prevention support by phone or text for people in Canada.",
        descriptionFr:
          "Soutien bilingue 24 h/24 et 7 j/7 en prévention du suicide par téléphone ou texto pour les personnes au Canada.",
        contact: "1-833-456-4566 · talksuicide.ca",
        url: "https://talksuicide.ca/",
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

/** Manual review stamp for static guide links (founder checklist). */
const GUIDES_LAST_REVIEWED = "2026-08-23";
const getInitialComposerSeed = (): ComposerSeed => {
  if (typeof window === "undefined") {
    return {
      page: "landing",
      label: "",
      pastedText: "",
    };
  }

  const path = window.location.pathname;
  const isShareOrCheck = path === "/share" || path === "/check";
  if (!isShareOrCheck) {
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
  // Extension / share-target seed: prefer selected text; ignore bare URLs as
  // primary content so we never look like we're fetching remote pages.
  const pieces = path === "/check" ? [text].filter(Boolean) : [title, text, url].filter(Boolean);
  const clipped = pieces.join("\n\n").slice(0, MAX_PASTED_CHARS);

  return {
    page: clipped.length > 0 ? "check" : path === "/check" ? "check" : "landing",
    label: title.slice(0, MAX_LABEL_CHARS) || "",
    pastedText: clipped,
  };
};

const App: React.FC = () => {
  const initialComposerSeed = getInitialComposerSeed();
  const [page, setPage] = useState<Page>(initialComposerSeed.page);
  const [locale, setLocale] = useState<Locale>(() => {
    if (typeof window === "undefined") return "en";
    const saved = window.localStorage.getItem("ccc_locale");
    return saved === "fr" || saved === "en" ? saved : "en";
  });

  const [label, setLabel] = useState(initialComposerSeed.label);
  const [pastedText, setPastedText] = useState(initialComposerSeed.pastedText);
  const [inputMode, setInputMode] = useState<InputMode>("single");
  const [postText, setPostText] = useState("");
  const [commentsText, setCommentsText] = useState("");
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
  const [sessionRecap, setSessionRecap] = useState<SessionRecapEntry[]>(() => loadSessionRecap());
  const kofiUrl = (import.meta.env.VITE_KOFI_URL as string | undefined)?.trim();

  const effectivePastedText = useMemo(
    () => (inputMode === "split" ? combineSplitPaste(postText, commentsText) : pastedText),
    [inputMode, postText, commentsText, pastedText],
  );

  useEffect(() => {
    if (typeof window === "undefined") return;
    window.localStorage.setItem("ccc_locale", locale);
    document.documentElement.lang = locale === "fr" ? "fr" : "en";
  }, [locale]);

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
    // Once we've read shared/extension text into the composer, drop the
    // query string so a refresh doesn't silently re-seed the same paste.
    if (typeof window === "undefined") return;
    if (window.location.pathname === "/share" || window.location.pathname === "/check") {
      window.history.replaceState({}, "", "/");
    }
  }, []);

  useEffect(() => {
    if (page !== "results" || !result) return;
    const heading = document.getElementById("results-main-heading");
    if (heading) {
      heading.focus();
    }
  }, [page, result?.analysis_id]);

  const canSubmit =
    !isSubmitting &&
    attested &&
    effectivePastedText.trim().length > 0 &&
    effectivePastedText.length <= MAX_PASTED_CHARS &&
    label.length <= MAX_LABEL_CHARS;

  const handleInputModeChange = (mode: InputMode) => {
    if (mode === inputMode) {
      return;
    }
    if (mode === "split") {
      const trimmed = pastedText.trim();
      if (trimmed.includes("\n\n")) {
        const [first, ...rest] = trimmed.split("\n\n");
        setPostText(first.trim());
        setCommentsText(rest.join("\n\n").trim());
      } else {
        setPostText("");
        setCommentsText(trimmed);
      }
    } else {
      setPastedText(combineSplitPaste(postText, commentsText));
      setPostText("");
      setCommentsText("");
    }
    setInputMode(mode);
  };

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
      pasted_text: effectivePastedText,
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
        setSessionRecap(
          pushSessionRecap({
            band: res.severity_band,
            checkedAt: new Date().toISOString(),
            label: label.length > 0 ? label : undefined,
          }),
        );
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

  const handleOpenTerms = () => {
    setPage("terms");
    setError(null);
  };

  const handleOpenPrivacy = () => {
    setPage("privacy");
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
            inputMode={inputMode}
            onInputModeChange={handleInputModeChange}
            pastedText={pastedText}
            onPastedTextChange={setPastedText}
            postText={postText}
            onPostTextChange={setPostText}
            commentsText={commentsText}
            onCommentsTextChange={setCommentsText}
            effectivePastedText={effectivePastedText}
            sessionRecap={sessionRecap}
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
              setPostText("");
              setCommentsText("");
              setLabel("");
              setAttested(false);
              setError(null);
              setPage("check");
            }}
          />
        )}
        {page === "guides" && <SupportGuidesHubPage locale={locale} onBack={() => setPage("landing")} />}
        {page === "terms" && <LegalPage kind="terms" locale={locale} onBack={() => setPage("landing")} />}
        {page === "privacy" && <LegalPage kind="privacy" locale={locale} onBack={() => setPage("landing")} />}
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
          <button type="button" className="footer-link-button" onClick={handleOpenTerms}>
            {locale === "fr" ? "Conditions d’utilisation" : "Terms of use"}
          </button>
          <button type="button" className="footer-link-button" onClick={handleOpenPrivacy}>
            {locale === "fr" ? "Politique de confidentialité" : "Privacy policy"}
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
        <div className="callout-pill">
          {t("Optional browser extension.", "Extension de navigateur facultative.")}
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
  inputMode: InputMode;
  onInputModeChange: (mode: InputMode) => void;
  pastedText: string;
  onPastedTextChange: (v: string) => void;
  postText: string;
  onPostTextChange: (v: string) => void;
  commentsText: string;
  onCommentsTextChange: (v: string) => void;
  effectivePastedText: string;
  sessionRecap: SessionRecapEntry[];
  region: "ca" | "other" | "unspecified";
  onRegionChange: (v: "ca" | "other" | "unspecified") => void;
  attested: boolean;
  onAttestedChange: (v: boolean) => void;
  canSubmit: boolean;
  isSubmitting: boolean;
  error: string | null;
  onSubmit: () => void;
}

const recapBandLabel = (band: SeverityBand, locale: Locale) => {
  const fr = locale === "fr";
  if (band === "low") return fr ? "Calme" : "Calm";
  if (band === "moderate") return fr ? "Mitigé" : "Mixed";
  if (band === "high") return fr ? "Lourd" : "Heavy";
  return fr ? "Très lourd" : "Very heavy";
};

const CheckPage: React.FC<CheckPageProps> = (props) => {
  const t = (en: string, fr: string) => (props.locale === "fr" ? fr : en);
  const remainingChars = MAX_PASTED_CHARS - props.effectivePastedText.length;
  const usedChars = props.effectivePastedText.length;
  const labelRemaining = MAX_LABEL_CHARS - props.label.length;
  const labelHelpId = "ccc-label-help";
  const pasteHelpId = "ccc-paste-help";
  const pasteDisclaimerId = "ccc-paste-disclaimer";
  const pasteQuality = analyzePasteQuality(props.effectivePastedText);
  const [showOnboarding, setShowOnboarding] = useState(() => {
    if (typeof window === "undefined") return false;
    return window.localStorage.getItem("ccc_onboarding_dismissed") !== "1";
  });

  const dismissOnboarding = () => {
    if (typeof window !== "undefined") {
      window.localStorage.setItem("ccc_onboarding_dismissed", "1");
    }
    setShowOnboarding(false);
  };

  const handlePasteFromClipboard = async () => {
    if (!navigator.clipboard?.readText) {
      return;
    }
    try {
      const clip = await navigator.clipboard.readText();
      if (!clip.trim()) {
        return;
      }
      if (props.inputMode === "split") {
        props.onCommentsTextChange(
          props.commentsText ? `${props.commentsText.trim()}\n${clip.trim()}` : clip.trim(),
        );
      } else {
        props.onPastedTextChange(
          props.pastedText ? `${props.pastedText.trim()}\n${clip.trim()}` : clip.trim(),
        );
      }
    } catch {
      // Clipboard access may be denied — fail silently.
    }
  };

  return (
    <section className="check">
      <h2>{t("Paste text to check the comment climate", "Collez le texte pour vérifier le climat des commentaires")}</h2>
      <p className="page-disclaimer">
        {t(
          "We only analyze the text you paste here. Nothing is fetched or scraped automatically, and this is not a legal or clinical assessment — it does not analyze or label any individual commenter.",
          "Nous analysons uniquement le texte que vous collez ici. Rien n’est récupéré ou extrait automatiquement, et il ne s’agit pas d’une évaluation juridique ou clinique — aucun commentateur individuel n’est analysé ou étiqueté.",
        )}
      </p>

      {showOnboarding && (
        <aside className="onboarding-tip" role="note">
          <div className="onboarding-tip-body">
            <p>
              {t(
                "Paste only what you want checked — we never fetch from social platforms. You stay in control of every character.",
                "Collez uniquement ce que vous voulez vérifier — nous n’allons jamais chercher de contenu sur les plateformes. Vous contrôlez chaque caractère.",
              )}
            </p>
            <button type="button" className="link-button" onClick={dismissOnboarding}>
              {t("Got it", "Compris")}
            </button>
          </div>
        </aside>
      )}

      {props.sessionRecap.length > 0 && (
        <aside className="session-recap" aria-label={t("Recent checks this session", "Vérifications récentes cette session")}>
          <h3>{t("Recent checks this session", "Vérifications récentes cette session")}</h3>
          <ul>
            {props.sessionRecap.map((entry, idx) => (
              <li key={`${entry.checkedAt}-${idx}`}>
                <span className={`band-chip band-chip-${entry.band}`}>
                  {recapBandLabel(entry.band, props.locale)}
                </span>
                {entry.label && <span className="session-recap-label">{entry.label}</span>}
                <span className="session-recap-time">
                  {new Date(entry.checkedAt).toLocaleTimeString(props.locale === "fr" ? "fr-CA" : "en-CA", {
                    hour: "numeric",
                    minute: "2-digit",
                  })}
                </span>
              </li>
            ))}
          </ul>
        </aside>
      )}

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

      <fieldset className="field input-mode-toggle">
        <legend>{t("How do you want to paste?", "Comment souhaitez-vous coller ?")}</legend>
        <div className="radio-group">
          <label>
            <input
              type="radio"
              checked={props.inputMode === "single"}
              onChange={() => props.onInputModeChange("single")}
            />
            {t("One combined box", "Une seule zone")}
          </label>
          <label>
            <input
              type="radio"
              checked={props.inputMode === "split"}
              onChange={() => props.onInputModeChange("split")}
            />
            {t("Separate post & comments", "Publication et commentaires séparés")}
          </label>
        </div>
      </fieldset>

      {props.inputMode === "single" ? (
        <label className="field">
          <span className="field-label-row">
            <span>{t("Pasted text (post and/or comments)", "Texte collé (publication et/ou commentaires)")}</span>
            <span
              className={`char-count-badge${remainingChars < 200 ? " char-count-badge-warn" : ""}`}
              aria-live="polite"
            >
              {usedChars}/{MAX_PASTED_CHARS}
            </span>
          </span>
          <textarea
            value={props.pastedText}
            maxLength={MAX_PASTED_CHARS}
            onChange={(e) => props.onPastedTextChange(e.target.value)}
            rows={10}
            aria-describedby={`${pasteHelpId} ${pasteDisclaimerId} ccc-paste-quality`}
            placeholder={t(
              "Paste the parts of the post and comments you want us to check. You don’t need to include names, like counts, or timestamps.",
              "Collez les parties de la publication et des commentaires que vous souhaitez analyser. Inutile d’inclure les noms, les mentions « J’aime » ou les horodatages.",
            )}
          />
        </label>
      ) : (
        <div className="split-input">
          <div className="field-label-row split-char-count">
            <span className="visually-hidden">
              {t("Total characters across both fields", "Caractères totaux pour les deux zones")}
            </span>
            <span
              className={`char-count-badge${remainingChars < 200 ? " char-count-badge-warn" : ""}`}
              aria-live="polite"
            >
              {usedChars}/{MAX_PASTED_CHARS}
            </span>
          </div>
          <label className="field">
            <span>{t("Post text (optional)", "Texte de la publication (facultatif)")}</span>
            <textarea
              value={props.postText}
              onChange={(e) => props.onPostTextChange(e.target.value)}
              rows={4}
              aria-describedby={pasteHelpId}
              placeholder={t(
                "Paste the original post caption or text, if you have it.",
                "Collez la légende ou le texte de la publication originale, si vous l’avez.",
              )}
            />
          </label>
          <label className="field">
            <span>{t("Comments to check", "Commentaires à vérifier")}</span>
            <textarea
              value={props.commentsText}
              onChange={(e) => props.onCommentsTextChange(e.target.value)}
              rows={6}
              aria-describedby={`${pasteHelpId} ccc-paste-quality`}
              placeholder={t(
                "Paste the comments you want checked — one per line works well.",
                "Collez les commentaires à vérifier — un par ligne fonctionne bien.",
              )}
            />
          </label>
        </div>
      )}

      <div className="composer-tools">
        <button type="button" className="secondary composer-tool-button" onClick={() => void handlePasteFromClipboard()}>
          {t("Paste from clipboard", "Coller depuis le presse-papiers")}
        </button>
        <small id={pasteHelpId}>
          {t(
            `Up to ${MAX_PASTED_CHARS} characters total. You can paste a post and comments together.`,
            `Jusqu’à ${MAX_PASTED_CHARS} caractères au total. Vous pouvez coller une publication et des commentaires ensemble.`,
          )}{" "}
          ({remainingChars} {t("left", "restants")})
        </small>
      </div>

      {pasteQuality.issues.length > 0 && props.effectivePastedText.trim().length > 0 && (
        <div className="paste-quality-tips" id="ccc-paste-quality" role="note">
          <h4>{t("Paste tips", "Conseils de collage")}</h4>
          <ul>
            {pasteQuality.issues.includes("ui_chrome") && (
              <li>
                {t(
                  "This looks like it may include UI labels (Like, Reply, timestamps). You can remove those — we only need the actual words.",
                  "Cela semble inclure des libellés d’interface (J’aime, Répondre, horodatages). Vous pouvez les retirer — nous n’avons besoin que des mots réels.",
                )}
              </li>
            )}
            {pasteQuality.issues.includes("very_short") && (
              <li>
                {t(
                  "This paste is quite short. If there are more comments, try including a few so the check reflects the full thread.",
                  "Ce collage est assez court. S’il y a d’autres commentaires, essayez d’en inclure plusieurs pour que la vérification reflète l’ensemble du fil.",
                )}
              </li>
            )}
            {pasteQuality.issues.includes("non_en_fr") && (
              <li>
                {t(
                  "This text may not be in English or French. Our UI is bilingual, but the AI estimate may be less reliable for other languages.",
                  "Ce texte n’est peut-être pas en anglais ou en français. Notre interface est bilingue, mais l’estimation par IA peut être moins fiable pour d’autres langues.",
                )}
              </li>
            )}
          </ul>
        </div>
      )}

      <small className="textarea-disclaimer" id={pasteDisclaimerId}>
        {t(
          "We never fetch or scrape this content for you — only the text pasted above is checked.",
          "Nous n’allons jamais chercher ni extraire ce contenu pour vous — seul le texte collé ci-dessus est vérifié.",
        )}
      </small>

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

      <div className="check-submit-bar">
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
      </div>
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
  const [showSegmentBreakdown, setShowSegmentBreakdown] = useState(false);
  const [showDetectedSignals, setShowDetectedSignals] = useState(
    () => result.severity_band !== "severe" && !result.crisis_tier,
  );
  const [situation, setSituation] = useState<Situation>("unsure");
  const [copySummaryState, setCopySummaryState] = useState<"idle" | "copied" | "failed">("idle");
  const [feedbackComment, setFeedbackComment] = useState("");

  const bandLabel = (band: SeverityBand) =>
    t(
      band === "low" ? "Calm" : band === "moderate" ? "Mixed" : band === "high" ? "Heavy" : "Very heavy",
      band === "low" ? "Calme" : band === "moderate" ? "Mitigé" : band === "high" ? "Lourd" : "Très lourd",
    );

  const bandClass = `band-${result.severity_band}`;
  const segmentBreakdown = result.segment_breakdown;
  const hasSegmentBreakdown = !!segmentBreakdown?.available && (segmentBreakdown.segments?.length ?? 0) >= 2;
  const actionCards = getActionCards(
    situation,
    result.severity_band,
    result.top_categories,
    result.crisis_tier,
  );

  const handleCopySupportSummary = async () => {
    const summary = buildSupportSummary(result.severity_band, locale, result.crisis_tier);
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(summary);
        setCopySummaryState("copied");
      } else {
        setCopySummaryState("failed");
      }
    } catch {
      setCopySummaryState("failed");
    }
  };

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
    <section className="results" aria-labelledby="results-main-heading">
      <header className={`results-header ${bandClass}`}>
        <div className="band-label">
          <span
            id="results-main-heading"
            tabIndex={-1}
            className="results-main-heading"
          >
            {t("Comment climate", "Climat des commentaires")}
          </span>
          <span className={`band-chip band-chip-${result.severity_band}`}>{bandLabel(result.severity_band)}</span>
          {result.mixed_signals && (
            <span className="mixed-signals-pill">
              {t("Multiple concerns", "Plusieurs préoccupations")}
            </span>
          )}
          {result.near_boundary && (
            <span className="near-boundary-pill">
              {t("Close to the line", "Proche de la limite")}
            </span>
          )}
        </div>
        <p>{result.summary_text}</p>
        {result.near_boundary && (
          <p className="near-boundary-note">
            {t(
              "This result sits near a severity boundary — our estimate could reasonably land either side. Trust your own reaction to the text.",
              "Ce résultat se situe près d’une limite de gravité — notre estimation pourrait raisonnablement se situer de l’autre côté. Faites confiance à votre propre réaction face au texte.",
            )}
          </p>
        )}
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
                  {hasSegmentBreakdown
                    ? t(
                        "This pasted text triggered more than one type of concerning signal (for example, both identity-based and harassment-related language). You can expand the part-by-part breakdown below to see which sections feel heavier.",
                        "Ce texte collé a déclenché plus d’un type de signal préoccupant (par exemple, à la fois un langage lié à l’identité et un langage lié au harcèlement). Vous pouvez développer la ventilation partie par partie ci-dessous pour voir quelles sections semblent plus lourdes.",
                      )
                    : t(
                        "This pasted text triggered more than one type of concerning signal (for example, both identity-based and harassment-related language). We score the whole pasted text as one unit when we cannot split it cleanly into parts.",
                        "Ce texte collé a déclenché plus d’un type de signal préoccupant (par exemple, à la fois un langage lié à l’identité et un langage lié au harcèlement). Nous évaluons l’ensemble du texte collé comme une seule unité lorsque nous ne pouvons pas le diviser proprement en parties.",
                      )}
                </p>
              </article>
            )}
          </div>
        </section>

        {(result.severity_band === "severe" || result.crisis_tier) && !showDetectedSignals && (
          <button
            type="button"
            className="link-button detected-signals-toggle"
            onClick={() => setShowDetectedSignals(true)}
          >
            {t("Show what we detected (optional)", "Afficher ce que nous avons détecté (facultatif)")}
          </button>
        )}

        {showDetectedSignals && result.top_categories.length > 0 && (
          <div className="detected-signals" aria-label={t("Detected signal types", "Types de signaux détectés")}>
            <h4>{t("Signal types in this paste", "Types de signaux dans ce texte")}</h4>
            <ul className="category-chips">
              {result.top_categories.map((cat) => (
                <li key={cat} className="category-chip">
                  {localizeCategoryLabel(cat, locale)}
                </li>
              ))}
            </ul>
          </div>
        )}

        {hasSegmentBreakdown && (
          <section className="segment-breakdown" aria-labelledby="segment-breakdown-title">
            <button
              type="button"
              className="link-button segment-breakdown-toggle"
              aria-expanded={showSegmentBreakdown}
              onClick={() => setShowSegmentBreakdown((v) => !v)}
            >
              {showSegmentBreakdown
                ? t("Hide part-by-part breakdown", "Masquer la ventilation partie par partie")
                : t(
                    `See part-by-part breakdown (${segmentBreakdown!.part_count} parts)`,
                    `Voir la ventilation partie par partie (${segmentBreakdown!.part_count} parties)`,
                  )}
            </button>
            {showSegmentBreakdown && (
              <div className="segment-breakdown-list">
                <p id="segment-breakdown-title" className="segment-breakdown-intro">
                  {t(
                    "Each part is labeled neutrally — we never identify or rank individuals. The overall band above reflects the full paste.",
                    "Chaque partie est étiquetée de façon neutre — nous n’identifions ni ne classons jamais des personnes. La bande globale ci-dessus reflète l’ensemble du texte collé.",
                  )}
                </p>
                <ol>
                  {segmentBreakdown!.segments.map((segment) => (
                    <li key={segment.part_index} className="segment-item">
                      <div className="segment-item-header">
                        <span className="segment-part-label">
                          {t(
                            `Part ${segment.part_index} of ${segment.part_count}`,
                            `Partie ${segment.part_index} sur ${segment.part_count}`,
                          )}
                        </span>
                        <span className={`band-chip band-chip-${segment.severity_band}`}>
                          {bandLabel(segment.severity_band)}
                        </span>
                      </div>
                      <p className="segment-preview">{segment.preview}</p>
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </section>
        )}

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
            {(result.severity_band !== "severe" && !result.crisis_tier) && (
              <p>
                {t("Top contributing categories:", "Principales catégories contributrices :")}{" "}
                {result.top_categories.map((c) => localizeCategoryLabel(c, locale)).join(", ") ||
                  t("none", "aucune")}
              </p>
            )}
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

          <fieldset className="situation-prompts">
            <legend>{t("Which best describes you right now?", "Quelle option vous décrit le mieux en ce moment ?")}</legend>
            <div className="situation-prompt-buttons" role="radiogroup">
              {(
                [
                  ["targeted", "I'm the person being targeted", "Je suis la personne visée"],
                  ["supporting", "I'm supporting someone", "J’accompagne quelqu’un"],
                  ["unsure", "I'm not sure / just checking", "Je ne suis pas sûr·e / je vérifie"],
                ] as const
              ).map(([value, en, fr]) => (
                <button
                  key={value}
                  type="button"
                  className={`situation-prompt-button${situation === value ? " is-active" : ""}`}
                  aria-pressed={situation === value}
                  onClick={() => setSituation(value)}
                >
                  {t(en, fr)}
                </button>
              ))}
            </div>
          </fieldset>

          {actionCards.length > 0 && (
            <div className="action-cards" aria-label={t("Suggested next steps", "Prochaines étapes suggérées")}>
              {actionCards.map((card) => (
                <article key={card.titleEn} className="action-card">
                  <h4>{t(card.titleEn, card.titleFr)}</h4>
                  <p>{t(card.bodyEn, card.bodyFr)}</p>
                </article>
              ))}
            </div>
          )}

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
          <div className="copy-summary-row">
            <button type="button" className="secondary copy-summary-button" onClick={() => void handleCopySupportSummary()}>
              {t("Copy a calm summary for someone you trust", "Copier un résumé calme pour une personne de confiance")}
            </button>
            {copySummaryState === "copied" && (
              <span className="copy-summary-status" role="status">
                {t("Copied.", "Copié.")}
              </span>
            )}
            {copySummaryState === "failed" && (
              <span className="copy-summary-status copy-summary-status-error" role="status">
                {t("Could not copy — try selecting the text manually.", "Impossible de copier — essayez de sélectionner le texte manuellement.")}
              </span>
            )}
          </div>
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
  const [isOffline, setIsOffline] = useState(() =>
    typeof navigator !== "undefined" ? !navigator.onLine : false,
  );

  useEffect(() => {
    const onOnline = () => setIsOffline(false);
    const onOffline = () => setIsOffline(true);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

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

      {isOffline && (
        <aside className="guides-offline-banner" role="status">
          {t(
            "You’re offline. This guide list is available from your device cache. External links need a connection to open.",
            "Vous êtes hors ligne. Cette liste de guides est disponible depuis le cache de votre appareil. Les liens externes nécessitent une connexion pour s’ouvrir.",
          )}
        </aside>
      )}

      {!isOffline && (
        <p className="guides-offline-hint">
          {t(
            "After you visit this page once online, the guide list stays available offline via the app shell. External helpline sites still need a network connection.",
            "Après une visite en ligne, cette liste de guides reste disponible hors ligne via l’application. Les sites d’aide externes nécessitent toujours une connexion.",
          )}
        </p>
      )}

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
          `Links last reviewed: ${GUIDES_LAST_REVIEWED}. Know a resource that should be here? Reach out via the project's GitHub repository.`,
          `Liens vérifiés le : ${GUIDES_LAST_REVIEWED}. Vous connaissez une ressource qui devrait figurer ici ? Contactez-nous via le dépôt GitHub du projet.`,
        )}
      </p>
    </section>
  );
};

const LegalPage: React.FC<{ kind: "terms" | "privacy"; locale: Locale; onBack: () => void }> = ({
  kind,
  locale,
  onBack,
}) => {
  const t = (en: string, fr: string) => (locale === "fr" ? fr : en);
  const isTerms = kind === "terms";

  return (
    <section className="legal-page">
      <button type="button" className="link-button" onClick={onBack}>
        {t("← Back to home", "← Retour à l’accueil")}
      </button>
      <h2>{isTerms ? t("Terms of use", "Conditions d’utilisation") : t("Privacy policy", "Politique de confidentialité")}</h2>
      <p className="legal-draft-banner" role="note">
        {t(
          "Draft placeholder for closed beta. This is not lawyer-reviewed legal advice. A formal review is planned before any broad public launch.",
          "Ébauche provisoire pour la bêta fermée. Ceci n’est pas un avis juridique révisé par un avocat. Une revue formelle est prévue avant tout lancement public élargi.",
        )}
      </p>

      {isTerms ? (
        <>
          <p>
            {t(
              "Comment Climate Check provides an AI-estimated emotional-weight signal for text you choose to paste, plus supportive suggestions. It is not a legal tool, not a hate-crime detector, not a moderation or enforcement service, and not therapy, diagnosis, or a crisis service.",
              "Comment Climate Check fournit un signal estimé par IA du poids émotionnel du texte que vous choisissez de coller, ainsi que des suggestions de soutien. Ce n’est pas un outil juridique, ni un détecteur de crime haineux, ni un service de modération ou d’application, ni une thérapie, un diagnostic ou un service de crise.",
            )}
          </p>
          <p>
            {t(
              "You agree to paste only content you own or are supporting someone directly affected by, and not to use this tool to harass, shame, or profile other people.",
              "Vous acceptez de coller uniquement du contenu qui vous appartient ou concernant une personne que vous soutenez directement, et de ne pas utiliser cet outil pour harceler, blâmer ou profiler d’autres personnes.",
            )}
          </p>
          <p>
            {t(
              "Estimates can be wrong. Always trust your own judgment and seek professional or emergency help when needed.",
              "Les estimations peuvent être erronées. Faites toujours confiance à votre jugement et cherchez une aide professionnelle ou d’urgence au besoin.",
            )}
          </p>
        </>
      ) : (
        <>
          <p>
            {t(
              "We do not require accounts and we do not intentionally track you across sessions. Raw pasted text is not stored long-term on our servers. We retain anonymized analysis metadata such as severity band, score, categories, locale, optional label, and feedback — without the original pasted content.",
              "Nous n’exigeons pas de comptes et nous ne cherchons pas à vous suivre d’une session à l’autre. Le texte collé brut n’est pas conservé durablement sur nos serveurs. Nous retenons des métadonnées d’analyse anonymisées (bande de gravité, score, catégories, locale, note facultative et commentaires) — sans le contenu collé original.",
            )}
          </p>
          <p>
            {t(
              "Optional region selection is used only to choose relevant crisis resource listings and is not used for advertising or behavioral profiling. The browser extension only opens our web app with text you selected; it does not scrape sites or monitor your browsing.",
              "Le choix facultatif de région sert uniquement à afficher des ressources de crise pertinentes et n’est pas utilisé pour de la publicité ou un profilage comportemental. L’extension de navigateur ouvre seulement notre application web avec le texte que vous avez sélectionné; elle n’extrait pas de sites ni ne surveille votre navigation.",
            )}
          </p>
          <p>
            {t(
              "Hosting may be outside Canada. This draft aims to reflect a Canada-first privacy baseline (including Quebec Law 25–aligned disclosure intent) and will be finalized with legal review before public launch.",
              "L’hébergement peut être situé hors du Canada. Cette ébauche vise une base de confidentialité Canada d’abord (y compris une intention d’alignement avec la Loi 25 du Québec) et sera finalisée avec une revue juridique avant le lancement public.",
            )}
          </p>
        </>
      )}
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

