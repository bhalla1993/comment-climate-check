# Founder checklist — Support Guides Hub link review

Static links in `frontend/src/App.tsx` (`SUPPORT_GUIDES`) should be spot-checked periodically.

**Last reviewed in product copy:** see `GUIDES_LAST_REVIEWED` in `App.tsx`.

## Review steps

1. Open the Support Guides Hub in EN and FR.
2. Click every external link; note 404s, redirects to unrelated pages, or changed phone numbers.
3. Confirm crisis numbers (988, Kids Help Phone, Crisis Text Line) still match official sites.
4. Update `GUIDES_LAST_REVIEWED` to today’s date when the pass is complete.
5. Optionally note findings in a GitHub issue.

No automated crawler is in scope for MVP3 (privacy/cost). Manual review is enough at this scale.
