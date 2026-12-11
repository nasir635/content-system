# Content OS redesign: tokens, route matrix and audit

Reference: "Content OS Master Redesign Brief" (Cosmos-first, Apple HIG for gaps). Product, routes, order, data and APIs are unchanged.

## Design tokens (app/globals.css `:root`, per-profile overrides in lib/theme.ts)
| Token | Value | Use |
|---|---|---|
| canvas `--bg` | #F7F7F5 (lightly tinted per profile) | page |
| surface `--card` | #FFFFFF | cards, controls |
| ink `--text` / `--text-2` / `--muted` | #20211F / ~#4D504B / ~#585B56 | text, all >= 4.5:1 |
| stroke `--border` / `--border-strong` / `--control-border` | #E4E5E0 / #DADDD6 / #8E928A | hairlines, 3:1 control edges |
| accent `--primary` | profile colour, auto-darkened to >= 5.6:1 on white | actions, selection, focus |
| semantic | success #18794E, error #B42318, warning #8A5A00 | status (always with a text cue) |
| spacing | 4 8 12 16 24 32 40 48 64 | `--s1..--s9` |
| shape | 10px controls, 14px cards | `--radius`, `--radius-lg` |
| elevation | `--shadow-1/2/3` | cards / menus / dialogs only |
| motion | 140ms / 200ms, ease-out `cubic-bezier(.2,.7,.2,1)` | `--t-fast`, `--t-base`, `--ease-out`; disabled under prefers-reduced-motion |
| type | Inter; title 28 (22 mobile) 600, card title 16 600, body 14-16, metadata >= 12, KPI 30 600 tabular | |

## Interaction
- Pointer-following soft highlight on cards, KPIs, calendar days (`PointerFx`, one passive listener, off for touch/reduced motion).
- Hover/press 140ms, pressed scale .98, no layout shift, no card enlarging.
- Hover-only actions are reachable by touch and keyboard (`:focus-within`, `(hover:none)` override).
- Dialogs: focus moves in, Tab is trapped, Escape closes, focus restored to opener.

## iOS / responsive
- viewport-fit=cover, safe-area insets on bars, content, dialogs and toasts; theme-color; web manifest + apple-touch icon (Add to Home Screen, standalone).
- < 1024px: sidebar becomes a drawer behind a top bar (Escape, backdrop and link tap close it).
- Inputs are 16px on touch (no iOS zoom); buttons, tabs, nav links and checks are >= 44px; month calendars become day lists below 1280px; wide tables scroll inside their card.

## Route matrix (390px phone width unless noted)
Measured in a Chromium browser pane (not a physical iPhone): page-wide horizontal overflow = none on all 21 routes; text contrast (own script, computed against real backgrounds) = 0 failures on all audited routes after fixes; every button/input has an accessible name; one h1 per page.

| Route | Overflow | Contrast | Visually reviewed |
|---|---|---|---|
| / (landing) | none | pass | phone + desktop |
| /login (log in / sign up) | none | n/a (not audited) | phone |
| /profiles | none | n/a | phone + desktop |
| /strategy | none | pass | phone + desktop |
| /research /overview /shooting /today | none | pass | not viewed |
| /calendar /posting | none | pass | phone + 1440 desktop |
| /inspirations /references | none | pass | not viewed |
| /scripts, script editor | none | pass | phone |
| /moodboard /categories /connections | none | pass (after fix) | phone |
| /before-script /before-post /after-post /settings /planner | none | pass | before-post only |
| /account /admin /demo /locked | none | not audited | admin phone |

## Known gaps (not hidden)
- Not tested on a physical iPhone or Safari; WebKit-specific rendering is unverified.
- Not run: automated axe-core (blocked in this environment), screen-reader pass, 200% zoom, 320px, slow-network/Core Web Vitals measurements, before/after screenshot set.
- Pages not individually re-composed beyond shared tokens: research, shooting, today, references, inspirations, planner, after-post (they inherit the new surfaces, type and controls; some still use the older in-page layouts).
- Existing 11-12px helper text in a few components was raised only where the global floor applies.


## Final pass (320px)
- 18 in-app routes loaded at 320px: no horizontal overflow.
- Own contrast audit (text vs. solid background): 0 failures; the Scripts card title is white on a cover image (not measurable by the script).
- Moodboard swatch labels now pick dark or white text by computed contrast.
- Still not done: physical iPhone test, screen reader pass, automated axe, 200% zoom, Core Web Vitals.
