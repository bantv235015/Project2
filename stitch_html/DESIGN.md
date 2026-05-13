---
name: EduConnect
colors:
  surface: '#f8f9ff'
  surface-dim: '#d8dae1'
  surface-bright: '#f8f9ff'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f2f3fb'
  surface-container: '#ecedf5'
  surface-container-high: '#e6e8ef'
  surface-container-highest: '#e1e2e9'
  on-surface: '#191c21'
  on-surface-variant: '#414751'
  inverse-surface: '#2e3036'
  inverse-on-surface: '#eff0f8'
  outline: '#717783'
  outline-variant: '#c1c7d3'
  surface-tint: '#0060ac'
  primary: '#005da7'
  on-primary: '#ffffff'
  primary-container: '#2976c7'
  on-primary-container: '#fdfcff'
  inverse-primary: '#a4c9ff'
  secondary: '#006b58'
  on-secondary: '#ffffff'
  secondary-container: '#67f7d5'
  on-secondary-container: '#00705c'
  tertiary: '#7f5300'
  on-tertiary: '#ffffff'
  tertiary-container: '#a06900'
  on-tertiary-container: '#fffbff'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#d4e3ff'
  primary-fixed-dim: '#a4c9ff'
  on-primary-fixed: '#001c39'
  on-primary-fixed-variant: '#004883'
  secondary-fixed: '#6bfad8'
  secondary-fixed-dim: '#48ddbc'
  on-secondary-fixed: '#002019'
  on-secondary-fixed-variant: '#005142'
  tertiary-fixed: '#ffddb4'
  tertiary-fixed-dim: '#ffb953'
  on-tertiary-fixed: '#291800'
  on-tertiary-fixed-variant: '#633f00'
  background: '#f8f9ff'
  on-background: '#191c21'
  surface-variant: '#e1e2e9'
typography:
  h1:
    fontFamily: Lexend
    fontSize: 40px
    fontWeight: '600'
    lineHeight: '1.2'
    letterSpacing: -0.02em
  h2:
    fontFamily: Lexend
    fontSize: 32px
    fontWeight: '600'
    lineHeight: '1.2'
    letterSpacing: -0.01em
  h3:
    fontFamily: Lexend
    fontSize: 24px
    fontWeight: '500'
    lineHeight: '1.3'
  body-lg:
    fontFamily: Lexend
    fontSize: 18px
    fontWeight: '400'
    lineHeight: '1.6'
  body-md:
    fontFamily: Lexend
    fontSize: 16px
    fontWeight: '400'
    lineHeight: '1.6'
  label-md:
    fontFamily: Lexend
    fontSize: 14px
    fontWeight: '500'
    lineHeight: '1.4'
    letterSpacing: 0.01em
  label-sm:
    fontFamily: Lexend
    fontSize: 12px
    fontWeight: '600'
    lineHeight: '1.4'
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  base: 8px
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
  gutter: 24px
  container-max: 1280px
---

## Brand & Style

The brand personality of this design system is built on the pillars of clarity, encouragement, and professional reliability. It is designed to bridge the gap between a high-utility academic tool and a friendly social space. The target audience includes students seeking a focused learning environment and teachers requiring an organized, stress-free management interface.

The design style is **Soft UI Minimalism**. It avoids the starkness of traditional flat design by utilizing gentle depth and organic rounding, evoking a sense of calm and approachability. By emphasizing generous whitespace and a restricted color palette, the system ensures that educational content remains the primary focus while the interface provides a supportive, tactile "safety net" for digital interaction.

## Colors

The palette is anchored by a trustworthy Primary Blue, symbolizing intelligence and stability. This is complemented by a Secondary Teal that adds a fresh, energetic spark—ideal for success states, progress indicators, and call-to-action elements.

The background uses a cool-toned off-white to reduce eye strain during long study sessions. Surface elements are pure white, creating a subtle contrast that allows containers to "lift" off the page without requiring heavy borders. Text colors are kept in deep charcoals rather than pure black to maintain the "soft" aesthetic while ensuring AA/AAA accessibility standards are met.

## Typography

This design system utilizes **Lexend**, a typeface specifically designed to reduce visual stress and improve reading proficiency. Its open counters and generous spacing make it exceptionally legible for both younger students and educators.

Headlines use a tighter letter-spacing and heavier weights to provide clear structural hierarchy. Body text is optimized with a 1.6 line-height to ensure comfort during extended reading of educational materials or long message threads. Label styles use medium and semi-bold weights to remain legible at smaller scales, such as in metadata or timestamp contexts.

## Layout & Spacing

The layout follows a **Fluid-Fixed Hybrid Grid**. Content is housed within a 12-column grid system that stretches to fill the viewport until it hits a maximum container width of 1280px, ensuring readability is maintained on large desktop monitors.

The spacing rhythm is built on a strictly enforced 8px base unit. This ensures vertical rhythm across various components. Generous outer margins (32px) and gutters (24px) are used to prevent the UI from feeling cramped, reinforcing the minimalist and modern aesthetic. Use "xl" (32px) spacing for separating major sections and "md" (16px) for internal component padding.

## Elevation & Depth

Depth is communicated through **Ambient Shadows** and tonal layering. This design system avoids harsh, dark shadows in favor of light, diffused blurs that use a hint of the Primary Blue color in the shadow's tint to maintain harmony with the background.

- **Level 0 (Flat):** Used for the main background.
- **Level 1 (Low Elevation):** Applied to cards and input fields. Features a subtle 4px blur with 5% opacity.
- **Level 2 (Active/Hover):** Applied to interactive buttons and active states. Features an 8px blur with 10% opacity.
- **Level 3 (Floating):** Reserved for modals, dropdowns, and notifications. Features a 16px blur with 12% opacity.

Surfaces use "tonal layers" where a container might be slightly darker or lighter than the background to denote hierarchy without a shadow, particularly useful for sidebar navigation or message thread backgrounds.

## Shapes

The shape language is defined by significant roundedness to evoke friendliness and safety. All standard UI components, such as buttons and input fields, utilize a default radius of **8px (0.5rem)**. 

Larger structural elements like cards, modal containers, and feature panels use a **16px (1.0rem)** radius to soften the overall appearance of the screen. Message bubbles utilize asymmetrical rounding: 16px on three corners and 4px on the anchor corner to provide a distinct "speech" visual without losing the system's soft aesthetic.

## Components

### Buttons
Buttons are the primary interaction point. The "Primary" variant is solid #4A90E2 with white text and a soft shadow. The "Secondary" variant uses a #50E3C2 fill for positive actions (e.g., "Submit Assignment"). Use a pill-shape for small utility tags but maintain the standard rounded-lg for main actions.

### Input Fields
Inputs feature a white background with a subtle 1px border in a light neutral tone. Upon focus, the border transitions to Primary Blue with a soft outer glow. Labels should always sit above the field for maximum clarity.

### Cards
Cards are the backbone of the learning dashboard. They must be pure white (#FFFFFF) with a 16px corner radius and a Level 1 ambient shadow. Padding inside cards should be at least 24px (lg) to ensure content breathes.

### Messaging Bubbles
For the messaging platform, use soft-colored bubbles. Student messages use a light Primary Blue tint, and Teacher messages use a light Secondary Teal tint. This color-coding allows for instant recognition of roles in a thread.

### Progress Indicators
Utilize the Secondary Teal for progress bars. These should have a height of 8px and fully rounded ends (pill-shaped) to match the friendly tone of the platform.