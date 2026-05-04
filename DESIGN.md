# Design Brief — Travel Together

## Tone & Purpose
**Trust-forward, clarity-first:** Real-time trip tracking and emergency sharing require calm, purposeful UI. Earth-tone palette conveys groundedness; monospace data displays emphasize technical accuracy. No neon, no chaos — focus on confidence.

## Palette

| Token              | OKLCH Value      | Purpose                           |
|--------------------|------------------|-----------------------------------|
| Primary            | `0.65 0.18 45`   | Trip started, primary CTAs        |
| Secondary          | `0.94 0.04 80`   | Inactive states, cancel actions   |
| Accent             | `0.72 0.14 55`   | Manual updates, highlights        |
| Destructive        | `0.55 0.2 25`    | End trip, danger states           |
| Success            | `0.6 0.15 130`   | Trip confirmed, location updated  |
| Muted              | `0.95 0.02 80`   | Backgrounds, secondary info       |
| Background         | `0.98 0.005 80`  | Page canvas                       |

## Typography
- **Display:** Bricolage Grotesque (200–800), h1–h3 headings, trip status, action labels
- **Body:** Plus Jakarta Sans (300–700), descriptions, form labels, data
- **Mono:** GeistMono, GPS coordinates, technical timestamps

## Structural Zones

| Zone               | Surface              | Border & Depth           |
|--------------------|----------------------|--------------------------|
| Header/Nav         | `bg-card` with border-b | `border-border`; shadow-elevation-sm |
| Trip Card/Detail   | `bg-card`            | Subtle border-border; shadow-elevation-md on hover |
| Location Panel     | `bg-muted/10` grid bg | Monospace display; location-grid-bg pattern |
| Emergency Modal    | Modal backdrop + card | Dark backdrop blur; card centered |
| Action Buttons     | Semantic colors      | Hover opacity 90%; transition-smooth |
| Login Form         | Split layout: branding (left) + form (right) | Card on right with border |

## Component Patterns
- **Status Badges:** `badge-status-active` (primary, rounded-full) for "Trip Started"; `badge-status-inactive` (muted, rounded-full) for "Not Started"
- **Buttons:** Semantic — Start (primary), End (destructive), Cancel (secondary), Update Location (accent); all use `transition-smooth`
- **Location Updates:** Pulse indicator via `animate-location-pulse`; coords in `coords-display` monospace
- **Modals:** Dark backdrop with blur; card centered with `shadow-elevation-md`

## Motion & Animation
- `animation-location-pulse`: 2s cubic-bezier subtle pulse for live update indicators
- `animation-slide-in-up`: 0.3s ease-out for modal/form entrance
- `transition-smooth`: 0.3s all transitions on interactive elements
- Location panel updates fade-in new coordinates smoothly

## Spacing & Density
- Compact form fields (py-2, px-3) in modals; generous breathing room (gap-4, gap-6) in trip details
- Grid-based layout (4px base); multiples for consistency
- Data displays use monospace + tight leading for technical accuracy

## Signature Detail
**Monospace GPS Display with Grid Background:** Location panel renders coordinates in monospace font over a subtle grid pattern background (`location-grid-bg`), making live data feel grounded and technically precise without visual chaos. The grid pattern is a subtle visual cue that location is actively updating.

## Constraints
- No raw color literals; all tokens via OKLCH custom properties
- Maintain 0.75rem border-radius consistency
- Preserve Plus Jakarta Sans + Bricolage Grotesque pairing
- Dark mode support: apply `dark:` class overrides if needed (not yet implemented; ready for future toggle)

## Login/Signup Redesign
- **Split Layout:** Left side displays Travel Together branding + social proof (travelers count); right side contains tab-switcher (Sign In / Sign Up)
- **Form Fields:** Username + password inputs with focus-ring styling; validation indicators using accent color
- **CTAs:** Primary button for submit; link-style secondary action for password recovery
- **Dark Mode Ready:** Palette supports light mode; dark mode tokens prepared for future implementation

## Learnings
- Monospace data display + grid pattern creates trust without technical jargon
- Semantic button colors (start/end/cancel) improve user clarity in high-stakes scenarios
- Pulse animation signals real-time updates without being distracting (2s cycle, 80% opacity min)
