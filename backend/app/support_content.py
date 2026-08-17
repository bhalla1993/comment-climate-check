from typing import List, Optional

from .schemas import CrisisResource, Region, SeverityBand, SupportContent


def _base_support_paragraphs(band: SeverityBand) -> List[str]:
    if band == SeverityBand.LOW:
        return [
            "This text does not show strong signs of hate or harassment based on our checks.",
            "If any parts still feel uncomfortable to you, it’s valid to trust your feelings and take a break.",
        ]
    if band == SeverityBand.MODERATE:
        return [
            "Some parts of this text may feel dismissive, rude, or tiring to read.",
            "It can help to pause, decide how much you want to engage, and focus on comments that feel more respectful.",
        ]
    if band == SeverityBand.HIGH:
        return [
            "This text includes comments that may feel hostile or personally attacking.",
            "It is okay to step away, mute notifications, or avoid reading more right now to protect your energy.",
        ]
    # Severe
    return [
        "This text includes comments that may feel very hostile or deeply upsetting.",
        "You are allowed to protect yourself by stepping away, muting or hiding replies, and reaching out to people you trust.",
    ]


def _suggested_actions(band: SeverityBand) -> List[str]:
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


def _crisis_resources(region: Optional[Region], crisis_tier: bool) -> List[CrisisResource]:
    if not crisis_tier:
        return []

    # If user explicitly indicated Canada, show Canada-specific lines. Otherwise default to international directory.
    resources: List[CrisisResource] = []

    if region == Region.CA:
        resources.append(
            CrisisResource(
                name="988 Suicide Crisis Helpline (Canada)",
                description="Free, confidential support if you’re thinking about self-harm or feel in crisis.",
                contact="Call or text 988",
            )
        )
        resources.append(
            CrisisResource(
                name="Kids Help Phone (Canada, youth)",
                description="Support for young people if you’re feeling overwhelmed, unsafe, or in distress.",
                contact="Visit kidshelpphone.ca or call 1-800-668-6868",
            )
        )
    else:
        resources.append(
            CrisisResource(
                name="International crisis support directory",
                description="Find helplines and resources in many countries.",
                contact="Visit findahelpline.com",
            )
        )

    return resources


def build_support_content(
    band: SeverityBand,
    top_categories: list[str],
    locale: str,
    region: Optional[Region],
    crisis_tier: bool,
) -> SupportContent:
    # For MVP1, keep language handling simple: English as default,
    # light French variant with equivalent content where feasible.
    # The UI copy layer is responsible for localizing headings; this
    # block focuses on core supportive text.
    # Locale handling can be refined later with a proper i18n system.
    paragraphs = _base_support_paragraphs(band)
    actions = _suggested_actions(band)
    resources = _crisis_resources(region, crisis_tier)

    if locale.startswith("fr"):
        # Very simple French approximations for MVP1.
        title = "Ce fil peut être lourd. Vos sentiments sont valides."
    else:
        title = "This thread may feel heavy. Your feelings are valid."

    return SupportContent(
        title=title,
        body_paragraphs=paragraphs,
        suggested_actions=actions,
        crisis_resources=resources,
    )

