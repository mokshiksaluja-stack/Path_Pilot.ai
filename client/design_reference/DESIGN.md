---
name: Tactile Modern EdTech
colors:
  surface: '#faf8ff'
  surface-dim: '#d9d9e5'
  surface-bright: '#faf8ff'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f3f3fe'
  surface-container: '#ededf9'
  surface-container-high: '#e7e7f3'
  surface-container-highest: '#e1e2ed'
  on-surface: '#191b23'
  on-surface-variant: '#434655'
  inverse-surface: '#2e3039'
  inverse-on-surface: '#f0f0fb'
  outline: '#737686'
  outline-variant: '#c3c6d7'
  surface-tint: '#0053db'
  primary: '#004ac6'
  on-primary: '#ffffff'
  primary-container: '#2563eb'
  on-primary-container: '#eeefff'
  inverse-primary: '#b4c5ff'
  secondary: '#006c49'
  on-secondary: '#ffffff'
  secondary-container: '#6cf8bb'
  on-secondary-container: '#00714d'
  tertiary: '#943700'
  on-tertiary: '#ffffff'
  tertiary-container: '#bc4800'
  on-tertiary-container: '#ffede6'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#dbe1ff'
  primary-fixed-dim: '#b4c5ff'
  on-primary-fixed: '#00174b'
  on-primary-fixed-variant: '#003ea8'
  secondary-fixed: '#6ffbbe'
  secondary-fixed-dim: '#4edea3'
  on-secondary-fixed: '#002113'
  on-secondary-fixed-variant: '#005236'
  tertiary-fixed: '#ffdbcd'
  tertiary-fixed-dim: '#ffb596'
  on-tertiary-fixed: '#360f00'
  on-tertiary-fixed-variant: '#7d2d00'
  background: '#faf8ff'
  on-background: '#191b23'
  surface-variant: '#e1e2ed'
typography:
  display-hero:
    fontFamily: Plus Jakarta Sans
    fontSize: 56px
    fontWeight: '700'
    lineHeight: 64px
    letterSpacing: -0.03em
  display-hero-mobile:
    fontFamily: Plus Jakarta Sans
    fontSize: 36px
    fontWeight: '700'
    lineHeight: 44px
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 40px
    fontWeight: '700'
    lineHeight: 48px
    letterSpacing: -0.025em
  headline-lg-mobile:
    fontFamily: Plus Jakarta Sans
    fontSize: 28px
    fontWeight: '700'
    lineHeight: 36px
    letterSpacing: -0.02em
  headline-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 28px
    fontWeight: '600'
    lineHeight: 36px
    letterSpacing: -0.02em
  headline-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 20px
    fontWeight: '600'
    lineHeight: 28px
    letterSpacing: -0.01em
  body-lg:
    fontFamily: Inter
    fontSize: 18px
    fontWeight: '400'
    lineHeight: 28px
  body-md:
    fontFamily: Inter
    fontSize: 15px
    fontWeight: '400'
    lineHeight: 24px
  body-sm:
    fontFamily: Inter
    fontSize: 13px
    fontWeight: '400'
    lineHeight: 20px
  label-md:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '500'
    lineHeight: 20px
  label-sm:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '600'
    lineHeight: 16px
    letterSpacing: 0.02em
  code-sm:
    fontFamily: Inter
    fontSize: 13px
    fontWeight: '500'
    lineHeight: 20px
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  gutter: 1.5rem
  gutter-mobile: 1rem
  margin: 2.5rem
  margin-mobile: 1.25rem
  space-xs: 0.25rem
  space-sm: 0.5rem
  space-md: 1rem
  space-lg: 1.5rem
  space-xl: 2.5rem
---

## Brand & Style

This design system delivers an intelligent, tactile, and deeply encouraging educational workspace. Merging high-utility productivity design with responsive, tactile physical metaphors, the visual language establishes a focused atmosphere where complex learning paths feel structured, clear, and tangible.

The visual style blends modern corporate clarity with tactile physical layering:
- **Atmosphere:** Clean, breathable off-white backdrops with micro-dot grid patterns evoking physical desk pads and engineering notebooks.
- **Physicality:** Elevated 3D-feeling cards, soft dual-stage ambient drops, and crisp micro-borders that simulate matte paper and acrylic modules.
- **Tone:** Focused, optimistic, and precise. The interface removes cognitive clutter so learners can enter deep focus states while feeling rewarded through glowing streak accents and crisp tactile micro-interactions.

## Colors

The palette balances a sterile, clean canvas with energetic, hyper-focused accents:

- **Canvas & Surfaces:**
  - Base canvas uses subtle warm off-whites (`#F8FAFC` to `#F1F5F9`) layered with micro-patterned dot grids.
  - Card and elevated module surfaces sit on pure white (`#FFFFFF`) to pop cleanly against the canvas.
- **Primary Accent (`#2563EB`):**
  - An electric royal blue powering core navigation, primary actions, progress cursors, and active focus boundaries.
- **Secondary Accent (`#10B981`):**
  - A vibrant emerald mint indicating mastery, completed streaks, successful checkpoints, and AI-guided suggestions.
- **Neutrals:**
  - Crisp slate values ranging from deep charcoal (`#0F172A`) for punchy display headers down to cool slate (`#64748B` and `#94A3B8`) for metadata, sub-labels, and hairline borders (`#E2E8F0`).

## Typography

Typography establishes an immediate hierarchy between welcoming, rounded modern display typography and utilitarian readability:

- **Headlines (Plus Jakarta Sans):** Generates approachable confidence. Tight negative tracking gives titles structural solidity and presence.
- **Body & Controls (Inter):** Highly legible, neutral, and balanced for learning dashboards, instructional content, assessment rubrics, and data grids.
- **Scaling & Rhythms:** Fluid font scaling ensures heroes drop gracefully on viewport boundaries below 768px, maintaining vertical cadence and preventing awkward line wraps.

## Layout & Spacing

The layout system is built upon a 12-column responsive grid anchored by generous empty gutters and consistent micro-spacing increments:

- **Desktop (>= 1024px):** 12 columns with 24px (`1.5rem`) gutters and a max-width container of 1280px. Ample margins allow tactile cards to float freely over background micro-textures.
- **Tablet (768px - 1023px):** 8 columns with 20px gutters, adjusting multi-column task modules into two-up stacked layouts.
- **Mobile (< 768px):** 4 columns with 16px (`1rem`) gutters and 20px (`1.25rem`) lateral margins. Stacked modules span full width with horizontal touch carousels for metrics and badges.
- **Rhythm:** Internal component paddings strictly follow multiples of 4px and 8px, prioritizing open breathing room (`space-lg`) inside modular cards to reinforce a clutter-free study environment.

## Elevation & Depth

Visual depth is achieved through tactile ambient layering rather than abrupt drop shadows, giving surfaces the quality of precision-cut physical cards:

- **Ambient Elevation 1 (Resting Cards):**
  - Combined box-shadow: `0 1px 3px rgba(15, 23, 42, 0.04), 0 6px 16px -2px rgba(15, 23, 42, 0.05)`.
  - Reinforced by a crisp hairline border: `1px solid rgba(226, 232, 240, 0.8)`.
- **Ambient Elevation 2 (Floating Action & Hover):**
  - Combined box-shadow: `0 4px 6px rgba(15, 23, 42, 0.03), 0 12px 28px -4px rgba(37, 99, 235, 0.08)`.
  - Surface lifts subtly via `-2px` transform on hover to simulate physical buoyancy.
- **Tactile Pop Modules (3D Tiles & App Icons):**
  - Top highlight: `inset 0 1px 0 rgba(255, 255, 255, 0.9)`.
  - Bottom bevel shadow: `0 8px 20px rgba(15, 23, 42, 0.08), 0 2px 4px rgba(15, 23, 42, 0.04)`.
- **Streak & Mastery Glow:**
  - Mint glow effect: `0 0 16px -2px rgba(16, 185, 129, 0.25)`.

## Shapes

The geometric personality features friendly rounded corners with crisp internal geometry:

- **Rounded Scale (Level 2):**
  - Standard interactive elements (inputs, normal buttons, badges) adopt `rounded-md` (`0.5rem` / 8px).
  - Cards, content tiles, and module containers use `rounded-lg` (`1rem` / 16px) up to `rounded-xl` (`1.5rem` / 24px) for prominent dashboards.
  - Floating status pills and metric tags utilize full pill radiuses (`9999px`).
- **Internal Nesting:**
  - Sub-elements inside cards conform to concentric radius principles (parent radius minus padding) to maintain visual cohesion.

## Components

### Buttons
- **Primary:** Filled royal blue (`#2563EB`) with white text, `rounded-md` (8px), subtle top highlight border (`inset 0 1px 0 rgba(255,255,255,0.2)`), and ambient shadow. Subtle depressed scale (`0.98`) on active tap.
- **Secondary / Ghost:** White background, `1px solid #E2E8F0`, slate text (`#0F172A`). On hover, gains an off-white tint (`#F8FAFC`) with enhanced border contrast (`#CBD5E1`).

### Cards & Modules
- Pure white background resting on the off-white dotted canvas.
- Crisp boundary line (`1px solid #E2E8F0`) with 16px to 24px border radius.
- Optional tab-folder header visual or subtle status micro-badge top-right.

### Chips & Streak Badges
- Pill-shaped (`rounded-full`) tags.
- Streak counters feature mint-tinted fill (`#ECFDF5`), emerald text (`#065F46`), and a soft glowing mint border.
- Category filters use neutral slate-100 fills, transitioning to royal blue accents when active.

### Form Inputs
- 44px minimum touch targets with 8px radius.
- Resting state: white fill, `#E2E8F0` border.
- Focus state: border shifts to royal blue (`#2563EB`) with a diffuse outer focus ring: `0 0 0 3px rgba(37, 99, 235, 0.15)`.

### Checkboxes & Progress Radio
- Tactile squircle checkboxes with rounded corners (4px).
- Checked state fills with `#2563EB` displaying a crisp white micro-check, surrounded by an ambient soft glow.

### AI Learning Pathway Trackers
- Segmented progress bars with 6px height, rounded capsule caps, alternating between completed emerald segments and active pulsing blue indicators.