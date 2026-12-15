---
name: "Pinion — Calm Fintech Prediction Market"
description: "A trustworthy, dark-first prediction market design system built for Nigerian retail traders in Naira (₦), pairing cool cyan-teal and warm amber colour-blind-safe outcome signals with tabular numerals."
---

## Overview

Pinion is a calm, transparent consumer prediction market where people in Nigeria trade on the outcomes of real-world events in Naira (₦). The visual identity rejects casino flashiness—no neon, no confetti, no countdown pressure—in favour of modern, understated fintech clarity.

The system defaults to a deep slate-neutral dark theme (`#0F1416`) that reduces eye strain during live matches, paired with a full daylight-ready light theme (`#F6FAFD`). A single cyan-teal accent anchors navigation and primary actions, while YES and NO positions use a colour-blind-safe blue-teal and warm-amber pair always accompanied by check and cross icons and explicit instrument captions.

## Colors

Neutral slate surfaces step outward in subtle tonal layers rather than relying on heavy shadows or pure black. Semantic colours carry strict meaning:

- **Primary (Cyan-Teal):** Main interactive actions, active navigation, and **YES** outcome signals (paired with a check icon).
- **Tertiary (Warm Amber):** **NO** outcome signals (paired with a cross icon) and high-fee or caution states.
- **Success (Emerald):** Positive P&L, approved KYC, and filled/settled confirmations.
- **Error (Crimson):** Negative P&L, rejected states, and max-loss disclosures.

Never rely on colour alone to distinguish YES from NO, live status, or P&L direction; always pair colour with an icon, sign (`+` / `-`), or text label.

```yaml
colors:
  light:
    primary: "#00647C"
    on-primary: "#FFFFFF"
    primary-container: "#007F9D"
    on-primary-container: "#FAFDFF"
    secondary: "#406370"
    on-secondary: "#FFFFFF"
    secondary-container: "#C3E8F8"
    on-secondary-container: "#466977"
    tertiary: "#894E00"
    on-tertiary: "#FFFFFF"
    tertiary-container: "#FFDCBF"
    on-tertiary-container: "#4B2800"
    success: "#0D6E4E"
    on-success: "#FFFFFF"
    success-container: "#D1F5E6"
    on-success-container: "#053B29"
    warning: "#8C5000"
    on-warning: "#FFFFFF"
    warning-container: "#FFDCBF"
    on-warning-container: "#4B2800"
    error: "#BA1A1A"
    on-error: "#FFFFFF"
    error-container: "#FFDAD6"
    on-error-container: "#93000A"
    background: "#F6FAFD"
    on-background: "#171C1E"
    surface: "#F6FAFD"
    surface-dim: "#D6DBDD"
    surface-bright: "#F6FAFD"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#F0F4F7"
    surface-container: "#EAEEF1"
    surface-container-high: "#E5E9EB"
    surface-container-highest: "#DFE3E6"
    on-surface: "#171C1E"
    surface-variant: "#D9E4EA"
    on-surface-variant: "#3E484D"
    outline: "#6E797E"
    outline-variant: "#BDC8CE"
    inverse-surface: "#2C3133"
    inverse-on-surface: "#EDF1F4"
    inverse-primary: "#6CD3F7"
    shadow: "#000000"
    scrim: "#000000"
  dark:
    primary: "#6CD3F7"
    on-primary: "#003543"
    primary-container: "#004E61"
    on-primary-container: "#DDF4FF"
    secondary: "#A8CCDB"
    on-secondary: "#0D3541"
    secondary-container: "#2A4E5A"
    on-secondary-container: "#C3E8F8"
    tertiary: "#FFB873"
    on-tertiary: "#4B2800"
    tertiary-container: "#6A3B00"
    on-tertiary-container: "#FFEEE1"
    success: "#5CD6A8"
    on-success: "#003826"
    success-container: "#005138"
    on-success-container: "#D1F5E6"
    warning: "#FFB873"
    on-warning: "#4B2800"
    warning-container: "#6A3B00"
    on-warning-container: "#FFEEE1"
    error: "#FFB4AB"
    on-error: "#690005"
    error-container: "#93000A"
    on-error-container: "#FFDAD6"
    background: "#0F1416"
    on-background: "#DFE3E6"
    surface: "#0F1416"
    surface-dim: "#0A0F11"
    surface-bright: "#353A3C"
    surface-container-lowest: "#0A0F11"
    surface-container-low: "#171C1E"
    surface-container: "#1B2022"
    surface-container-high: "#262B2D"
    surface-container-highest: "#313538"
    on-surface: "#DFE3E6"
    surface-variant: "#3E484D"
    on-surface-variant: "#BDC8CE"
    outline: "#879298"
    outline-variant: "#3E484D"
    inverse-surface: "#DFE3E6"
    inverse-on-surface: "#2C3133"
    inverse-primary: "#006780"
    shadow: "#000000"
    scrim: "#000000"
```

## Typography

**Red Hat Display** anchors headings and large calm price/probability numerals with crisp geometric precision. **Commissioner** handles all UI labels, event descriptions, and body copy with high legibility at small mobile sizes. **Red Hat Mono** supports contract counts, order book depths, and fee breakdowns.

All prices (`₦780`), probabilities (`52%`), payouts (`₦1,500`), and timestamps MUST apply `tabular-nums` (`fontFeature: "tnum"`) so live updates never jitter horizontally.

```yaml
typography:
  display-lg:
    fontFamily: "Red Hat Display"
    fontSize: 40px
    fontWeight: 700
    lineHeight: 48px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Red Hat Display"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 38px
    letterSpacing: -0.25px
  numeric-lg:
    fontFamily: "Red Hat Display"
    fontSize: 36px
    fontWeight: 700
    lineHeight: 42px
    letterSpacing: -0.5px
    fontFeature: "tnum"
  numeric-lg-mobile:
    fontFamily: "Red Hat Display"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.25px
    fontFeature: "tnum"
  numeric-md:
    fontFamily: "Red Hat Display"
    fontSize: 20px
    fontWeight: 700
    lineHeight: 24px
    letterSpacing: -0.1px
    fontFeature: "tnum"
  headline-lg:
    fontFamily: "Red Hat Display"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.25px
  headline-md:
    fontFamily: "Red Hat Display"
    fontSize: 22px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: -0.15px
  headline-sm:
    fontFamily: "Red Hat Display"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  title-lg:
    fontFamily: "Commissioner"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  title-md:
    fontFamily: "Commissioner"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: 0px
  title-sm:
    fontFamily: "Commissioner"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0.1px
  body-lg:
    fontFamily: "Commissioner"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "Commissioner"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Commissioner"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 16px
    letterSpacing: 0.1px
  label-lg:
    fontFamily: "Commissioner"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0.1px
  label-md:
    fontFamily: "Commissioner"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.2px
  label-sm:
    fontFamily: "Commissioner"
    fontSize: 11px
    fontWeight: 600
    lineHeight: 14px
    letterSpacing: 0.25px
  mono-md:
    fontFamily: "Red Hat Mono"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
    letterSpacing: 0px
    fontFeature: "tnum"
  mono-sm:
    fontFamily: "Red Hat Mono"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0px
    fontFeature: "tnum"
```

## Layout & Spacing

Mobile-first (`390px` viewport) with one-hand ergonomics: primary navigation sits in a fixed bottom tab bar (`Home · Markets · Portfolio · Activity · Account`), and primary trade actions sit in the lower third or bottom sheet. All interactive targets meet a `44px` minimum height/touch target.

On desktop (`lg:` / `1280px+`), the layout expands into a 3-zone shell: a `240px` left navigation rail, a fluid central content column (`max-w-4xl`), and a persistent `360px` right-hand order ticket panel. A `4px` base grid (`8px` / `16px` / `24px` rhythm) keeps cards and data tables aligned.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 12px
  gutter-lg: 16px
  gutter-xl: 24px
  section: 32px
  page-margin: 16px
```

## Elevation & Depth

Pinion uses **tonal surface layering** paired with **1px low-contrast outline-variant borders** rather than drop shadows. Cards sit on `surface-container-low`, interactive sub-panels and order tickets sit on `surface-container`, and active/hover states step up to `surface-container-high`. Bottom sheets and desktop modals use a subtle `scrim` backdrop without heavy blur.

## Shapes

Generous, calm rounded corners reinforce approachability and clarity. Event and outcome cards use `lg` (`16px`), interactive buttons and inputs use `md` (`12px`), pills and status chips use `full` (`9999px`), and bottom sheets use `xl` (`24px`) on top corners.

```yaml
rounded:
  sm: 6px
  DEFAULT: 10px
  md: 12px
  lg: 16px
  xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

Motion is crisp, restrained, and strictly informative. Live price updates trigger a subtle `175ms` background tint flash (up or down) without layout shift. Bottom sheets and drawers decelerate smoothly on entry (`240ms`) and exit quickly (`160ms`). Nothing loops decoratively.

```yaml
motion:
  price-flash:
    duration: 175ms
    delay: 0ms
    timingFunction: ease-out
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 240ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 160ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Tone:** Calm, plain-spoken, honest, and educational. Never hype returns or imply guaranteed profit.
- **Capitalisation:** Sentence case across all headings, tabs, buttons, and captions.
- **Clarity rules:** Always pair price in Naira (`₦780`) with payout (`pays ₦1,500`) and probability (`52%`). Every `Buy NO` button must include a plain-English caption explaining what it actually buys (e.g., `"Buys Wojciech Iwasyszyn to win"`). Disabled controls must always state why.
- **Risk transparency:** Before any order confirmation, display cost, fee (in ₦ and % of stake), max loss, max payout, and profit if right. Warn visibly whenever the fee exceeds `5%` of the stake.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Banner** → `@components/banner.html` — `banner-info`, `banner-with-action`, `banner-dismissible`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Chip** → `@components/chip.html` — `chip-action`, `chip-input`, `chip-with-icon`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`
