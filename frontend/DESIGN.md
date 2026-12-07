# TrustChain UI — "Night Ledger" design brief

TrustChain is a Stellar testnet app: peers vouch for each other in trust circles, that
becomes a 0–1000 credit score, and the score unlocks micro-loans from community lending
pools. The UI should read like a cyberpunk trading terminal: dark, precise and data-first.
It should not look like a generic purple AI-made "Web3 landing page".

The source of truth is `src/app/globals.css`. Read it before you touch a page.

## Palette (CSS variables, names kept from v1)

| Token | Value | Use |
|---|---|---|
| `--c-bg` / `--c-bg-alt` | #07080B / #0B0D11 | page ground |
| `--c-surface` / `--c-surface-2` | #0F1217 / #161A21 | panels, hovered rows |
| `--c-border` / `--c-border-hover` | #232832 / #3A4250 | 1px hairlines |
| `--c-primary` | #F3E600 acid yellow | the ONE action colour, the score number, active nav |
| `--c-secondary` | #00E1FF cyan | data, links, addresses, "live" state |
| `--c-accent` | #FF2E63 hot red | risk and emphasis, sparingly |
| `--c-success` / `--c-warning` / `--c-danger` | #2BFF88 / #FFB020 / #FF3B4E | status only |
| `--c-text` / `-2` / `-3` / `--c-muted` | #ECEEF1 / #B3BAC5 / #8A929E / #6B7380 | text levels |

Never use violet, purple or lavender. Do not use gradients, and that includes gradient text.
`.gradient-text` now renders flat yellow.

Tier colours (use the same map everywhere; export it from `src/lib/tiers.ts`):
establishing #FF3B4E · building #FF7A1A · bronze #FFB020 · silver #B3BAC5 · gold #F3E600 · platinum #00E1FF.

## Type

- Headings: Chakra Petch (`--font-heading`). h1/h2 are uppercase.
- Body: IBM Plex Sans (`--font-body`).
- **Every number, address, hash, amount, date and score**: JetBrains Mono (`--font-mono`, or `.num`).
- Labels and eyebrows: `.eyebrow` (mono, uppercase, `//` prefix in yellow).

## Shape and surfaces

- Corners are hard (2px). Buttons have a notched bottom-right corner (already in `.btn`).
- Panels use `.glass-card` (or `.panel`). The class name is legacy: it is now a flat surface
  with a 1px border and HUD corner ticks. Use no blur, glass or glow shadows.
- A panel moves on hover (-2px) **only if it is a link** (`a.glass-card` or `.is-link`).
- Prefer hairline dividers and tables to nesting cards inside cards. Two boxes deep at most.

## Components available

`.btn .btn-primary | .btn-secondary | .btn-ghost | .btn-danger` · `.input` · `.badge-*`
(mono tags) · `.alert-error|warning|success` · `.data-table` · `.progress-bar/.progress-fill` ·
`.skeleton` · `.loader-line` (terminal "LOADING ▮" loader) · `.page-header` (eyebrow + h1 + p,
bottom hairline) · `.eyebrow` · `.num` · `.mono` · `.link` (cyan, underline draws on hover) ·
`.grid-2/3/4`.

## Kill list (remove wherever you find it)

1. Icons in tinted rounded squares above every card title (`width:48, borderRadius:14,
   background: ${color}18`). Drop them, or use a bare 16px lucide icon inline with the label.
2. `${cssVar}18`-style hex-alpha concatenation on CSS variables. It produces invalid CSS.
   Use `color-mix(in srgb, var(--x) 12%, transparent)` or plain tokens.
3. Inline `onMouseEnter`/`onMouseLeave` style swapping for hover. Use CSS classes.
4. Bouncing coins, pulsing glow blobs, floating icons, splash screens and count-up gimmicks
   longer than about 800ms.
5. Buzzword copy such as "Credit Architecture", "Endpoint Secured", "decrypt your verified credit
   parameters", "Evaluative Hierarchies", "Protocol Initialization", "Synchronizing Chain Data",
   "multi-chain ecosystems". Write plain words that say what the screen does. Example: "Your
   score", "Connect a wallet to see your score", "Loading your account".
6. Hardcoded invented figures presented as real (user counts, volumes). Show data from the API,
   or "—" while it loads or if the request fails.
7. Emoji used as icons, and the `☰ ✕` characters used as buttons (use lucide `Menu`/`X`).
8. `borderRadius: 'var(--radius-full)'`, 999 and 50% on anything except true dots or avatars.

## Page anatomy (app pages)

```
<Navbar />
<main id="main" className="container page-content">
  <header className="page-header">
    <div><span className="eyebrow">Loans</span><h1>Borrow</h1><p>one plain sentence</p></div>
    <div>{primary action button}</div>
  </header>
  ...sections: <section> with an h2 (uppercase, ~1.1rem) + eyebrow, panels / tables
</main>
```

- Loading: `.loader-line` text ("Loading your loans") or skeleton rows. Do not use spinners
  dressed as coins.
- Empty state: one line saying what is missing and one button that fixes it.
- Error: `.alert-error` with the actual message.
- Not connected: a panel stating "Connect a Stellar wallet to …" with a `.btn-primary`
  "Connect wallet". Clicking it must trigger the navbar's connect flow: dispatch
  `window.dispatchEvent(new Event('tc:connect'))`. Navbar listens for it. Do not use DOM
  querySelector hacks.

## Rules for implementers

- Keep all data fetching, API calls, state, auth and wallet logic **exactly** as it is. This
  is a visual and copy pass only. Do not change endpoints, store shape or business rules.
- Do not edit `globals.css`, `Navbar.tsx`, `Footer.tsx`, `layout.tsx` or `page.tsx` (home).
  The orchestrator owns them. If you need a new shared class, report it instead.
- Accessibility: every icon-only button has an `aria-label`; inputs have visible `<label>`s;
  headings go one level at a time; tap targets are at least 44px; text contrast meets WCAG AA.
- Responsive: check 1440, 768 and 390 mentally. Nothing may overflow sideways, and tables need
  `overflow-x:auto` wrappers.
- `npx tsc --noEmit` must pass for your files when you finish.
