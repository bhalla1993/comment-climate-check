"""Support content templates — bilingual EN/FR (MVP3.4 content depth)."""

from typing import List, Optional

from .schemas import CrisisResource, Region, SeverityBand, SupportContent


def _is_fr(locale: str) -> bool:
    return (locale or "en").lower().startswith("fr")


def _base_support_paragraphs(band: SeverityBand, fr: bool) -> List[str]:
    if band == SeverityBand.LOW:
        if fr:
            return [
                "Ce texte ne montre pas de signes forts de haine ou de harcèlement selon nos vérifications.",
                "Si certaines parties restent tout de même inconfortables, il est valide de faire confiance à vos sentiments et de faire une pause.",
            ]
        return [
            "This text does not show strong signs of hate or harassment based on our checks.",
            "If any parts still feel uncomfortable to you, it’s valid to trust your feelings and take a break.",
        ]
    if band == SeverityBand.MODERATE:
        if fr:
            return [
                "Certaines parties de ce texte peuvent sembler dépréciatives, impolies ou fatigantes à lire.",
                "Il peut aider de faire une pause, de décider jusqu’où vous voulez vous engager, et de vous concentrer sur les commentaires plus respectueux.",
            ]
        return [
            "Some parts of this text may feel dismissive, rude, or tiring to read.",
            "It can help to pause, decide how much you want to engage, and focus on comments that feel more respectful.",
        ]
    if band == SeverityBand.HIGH:
        if fr:
            return [
                "Ce texte inclut des commentaires qui peuvent sembler hostiles ou personnellement attaquants.",
                "Il est acceptable de vous éloigner, de couper les notifications, ou d’éviter de lire davantage pour protéger votre énergie.",
            ]
        return [
            "This text includes comments that may feel hostile or personally attacking.",
            "It is okay to step away, mute notifications, or avoid reading more right now to protect your energy.",
        ]
    if fr:
        return [
            "Ce texte inclut des commentaires qui peuvent sembler très hostiles ou profondément bouleversants.",
            "Vous avez le droit de vous protéger en vous éloignant, en masquant ou en limitant les réponses, et en contactant des personnes de confiance.",
        ]
    return [
        "This text includes comments that may feel very hostile or deeply upsetting.",
        "You are allowed to protect yourself by stepping away, muting or hiding replies, and reaching out to people you trust.",
    ]


def _suggested_actions(band: SeverityBand, fr: bool) -> List[str]:
    if fr:
        actions = [
            "Remarquez comment votre corps et votre esprit se sentent avant de lire davantage.",
            "Faites des pauses dans la consultation des commentaires s’ils deviennent lourds.",
        ]
        if band in {SeverityBand.MODERATE, SeverityBand.HIGH, SeverityBand.SEVERE}:
            actions.append(
                "Parlez à une personne de confiance, à un membre de votre famille ou à votre communauté de ce que cela vous fait ressentir."
            )
        if band in {SeverityBand.HIGH, SeverityBand.SEVERE}:
            actions.extend(
                [
                    "Envisagez de mettre en sourdine, de masquer ou de limiter les réponses qui semblent particulièrement nuisibles.",
                    "Si possible, ajustez vos notifications pour ne pas être surpris·e par de nouveaux commentaires.",
                ]
            )
        return actions

    actions = [
        "Notice how your body and mind feel before reading more.",
        "Take breaks from checking comments if they start to feel heavy.",
    ]
    if band in {SeverityBand.MODERATE, SeverityBand.HIGH, SeverityBand.SEVERE}:
        actions.append("Talk to a trusted friend, family member, or community about how this makes you feel.")
    if band in {SeverityBand.HIGH, SeverityBand.SEVERE}:
        actions.extend(
            [
                "Consider muting, hiding, or limiting replies that feel especially harmful.",
                "If possible, adjust your notification settings so you are not surprised by new comments.",
            ]
        )
    return actions


def _crisis_resources(region: Optional[Region], crisis_tier: bool, fr: bool) -> List[CrisisResource]:
    if not crisis_tier:
        return []

    resources: List[CrisisResource] = []

    if region == Region.CA:
        resources.append(
            CrisisResource(
                name="988 Suicide Crisis Helpline (Canada)"
                if not fr
                else "Ligne d’aide en cas de suicide 988 (Canada)",
                description=(
                    "Free, confidential support if you’re thinking about self-harm or feel in crisis."
                    if not fr
                    else "Soutien gratuit et confidentiel si vous pensez à l’automutilation ou êtes en crise."
                ),
                contact="Call or text 988" if not fr else "Appelez ou textez le 988",
            )
        )
        resources.append(
            CrisisResource(
                name="Kids Help Phone (Canada, youth)" if not fr else "Jeunesse, J’écoute (Canada, jeunes)",
                description=(
                    "Support for young people if you’re feeling overwhelmed, unsafe, or in distress."
                    if not fr
                    else "Soutien pour les jeunes si vous vous sentez dépassé·e, en danger ou en détresse."
                ),
                contact=(
                    "Visit kidshelpphone.ca or call 1-800-668-6868"
                    if not fr
                    else "Visitez kidshelpphone.ca ou composez le 1-800-668-6868"
                ),
            )
        )
    else:
        resources.append(
            CrisisResource(
                name="International crisis support directory"
                if not fr
                else "Répertoire international de soutien en cas de crise",
                description=(
                    "Find helplines and resources in many countries."
                    if not fr
                    else "Trouvez des lignes d’aide et des ressources dans de nombreux pays."
                ),
                contact="Visit findahelpline.com" if not fr else "Visitez findahelpline.com",
            )
        )

    return resources


def _category_opening(top_categories: list[str], band: SeverityBand, fr: bool) -> str | None:
    """Category-aware validation line (EN/FR)."""
    if not top_categories:
        return None
    primary = top_categories[0]
    if "identity" in primary:
        return (
            "Quand les commentaires ciblent qui vous êtes — pas seulement ce que vous avez dit — cela peut blesser particulièrement. "
            "Vous avez le droit de vous protéger en évitant d’en lire davantage."
            if fr
            else "When comments target who you are — not just what you said — that can cut especially deep. "
            "You're allowed to protect yourself from reading more of that."
        )
    if "self-harm" in primary:
        return (
            "Les mentions d’automutilation ou de crise peuvent être effrayantes à lire, même lorsqu’elles ne vous visent pas. "
            "Il est acceptable de faire une pause et de demander du soutien."
            if fr
            else "Mentions of self-harm or crisis can be frightening to read, even when they're not directed at you. "
            "It's okay to pause and reach out for support."
        )
    if "harassment" in primary:
        return (
            "Les attaques personnelles et les réponses dépréciatives peuvent vous user avec le temps, même sans mentionner l’identité. "
            "S’éloigner est un choix valide."
            if fr
            else "Personal attacks and dismissive replies can wear you down over time, even if they don't mention identity. "
            "Stepping away is a valid choice."
        )
    if "violence" in primary and band in {SeverityBand.HIGH, SeverityBand.SEVERE}:
        return (
            "Un langage violent peut sembler inquiétant ou dangereux à lire. "
            "Vous n’êtes pas obligé·e de continuer à vous exposer à un contenu qui vous secoue."
            if fr
            else "Violent language can feel unsettling or unsafe to read. "
            "You don't have to keep engaging with content that shakes you."
        )
    return None


def _title_for(band: SeverityBand, fr: bool) -> str:
    if fr:
        if band == SeverityBand.LOW:
            return "Ce fil semble plutôt calme. Vos sentiments restent valides."
        if band == SeverityBand.MODERATE:
            return "Ce fil peut être un peu lourd. Vos sentiments sont valides."
        if band == SeverityBand.HIGH:
            return "Ce fil peut être lourd. Vos sentiments sont valides."
        return "Ce fil peut être très lourd. Vos sentiments sont valides."
    if band == SeverityBand.LOW:
        return "This thread looks relatively calm. Your feelings are still valid."
    if band == SeverityBand.MODERATE:
        return "This thread may feel a bit heavy. Your feelings are valid."
    if band == SeverityBand.HIGH:
        return "This thread may feel heavy. Your feelings are valid."
    return "This thread may feel very heavy. Your feelings are valid."


def build_support_content(
    band: SeverityBand,
    top_categories: list[str],
    locale: str,
    region: Optional[Region],
    crisis_tier: bool,
) -> SupportContent:
    fr = _is_fr(locale)
    paragraphs = _base_support_paragraphs(band, fr)
    category_line = _category_opening(top_categories, band, fr)
    if category_line:
        paragraphs = [category_line] + paragraphs
    actions = _suggested_actions(band, fr)
    resources = _crisis_resources(region, crisis_tier, fr)

    return SupportContent(
        title=_title_for(band, fr),
        body_paragraphs=paragraphs,
        suggested_actions=actions,
        crisis_resources=resources,
    )
