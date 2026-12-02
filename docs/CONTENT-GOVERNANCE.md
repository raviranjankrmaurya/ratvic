# Content governance

The rules below are enforced in code and in review. They exist because the failure mode
for an enterprise website is not ugly design — it is a claim you cannot defend in a
meeting.

## What is published

| Claim type | Policy | Enforced by |
| --- | --- | --- |
| Client names, logos | Only with written permission. None are published today. | `footerStatement` in `content/site.ts`; review |
| Performance figures | Only when measured and attributable. No figure is published today. | `outcome.measured: false` on every case study; test in `content.test.ts` |
| Case studies | Labelled `Concept Project` or `Product Demonstration`. | Type union in `content/caseStudies.ts`; test asserts the label |
| Vendor partnerships | Never claimed. Technology lists state "no partnership is implied". | Copy on `/` and `/terms` |
| Awards | None claimed. | — |
| Testimonials | `TestimonialCard` ships in the UI library but is **not used on the site** until a quote is verified and cleared for publication. | Component comment; this document |

## Why `TestimonialCard` is unused

The brief requires the component; it does not require invented quotes. Publishing a
fabricated quote — even attributed to a plausible-sounding company — would break the
rule above and is the single easiest way to lose an enterprise buyer's trust. The
component is complete, typed, and carries a `verified` flag that renders an
"Unverified" badge if used prematurely.

## Statistics on the homepage

`StatsSection` shows facts about how RATVIC is structured (number of service lines,
number of applications, "0 automated payment releases"). It is labelled *"Product design
facts — not client performance data"* in the UI, because a number like "0 automated
payment releases" is a design guarantee, not a customer outcome.

## Adding a case study

1. Write it with `status: "Concept Project"` unless it is a real, signed engagement.
2. Set `outcome.measured: false` and describe design targets as hypotheses.
3. List limitations explicitly — the page renders them in a warning panel.
4. Run `npx vitest run`; the content test fails if the label or the limitations are missing.
