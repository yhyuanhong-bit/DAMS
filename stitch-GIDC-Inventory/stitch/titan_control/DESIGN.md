# Design System Specification: Industrial Command & Control

## 1. Overview & Creative North Star
**The Creative North Star: "The Kinetic Monolith"**

This design system is not a standard SaaS dashboard; it is a high-precision instrument. It draws inspiration from the brutalist reliability of server rack architecture and the sophisticated data density of aerospace command centers. To move beyond the "template" look, we embrace **Hard-Edge Precision**. 

We reject the "soft and bubbly" web. By utilizing a **0px radius scale**, we create a sense of structural integrity and industrial permanence. The system breaks traditional layouts through **Intentional Asymmetry**—where heavy data blocks are offset by expansive, airy "glass" terminals—creating an editorial experience that feels both rugged and elite.

---

## 2. Colors: Tonal Depth & The "No-Line" Rule

The palette is rooted in `surface` (#111316), a deep, non-pure black that provides a foundation for light-emitting accents.

### The "No-Line" Rule
Traditional 1px borders are prohibited for sectioning. They clutter technical interfaces. Boundaries must be defined through **Background Color Shifts**. 
- To separate a sidebar from a main feed, transition from `surface` to `surface-container-low`.
- To highlight a nested data module, use `surface-container-high` against a `surface-container` backdrop.

### Surface Hierarchy & Nesting
Treat the UI as a physical stack of machined components.
*   **Base Level:** `surface` (#111316) – The motherboard.
*   **Sectioning:** `surface-container-low` (#1a1c1f) – Sub-panels.
*   **Interactions:** `surface-container-highest` (#333538) – Active states.

### The "Glass & Gradient" Rule
To prevent the dark mode from feeling "flat," use **Glassmorphism** for floating overlays (modals, command bars). 
- Use `surface-container` at 70% opacity with a `24px` backdrop blur.
- **Signature Textures:** For primary CTAs, apply a subtle linear gradient from `primary` (#c3f5ff) to `primary_container` (#00e5ff) at a 135-degree angle. This mimics the glow of a high-end LED indicator.

---

## 3. Typography: Technical Authority

The typography pairs the architectural stability of **Space Grotesk** with the utilitarian clarity of **Inter**.

*   **Display & Headlines (Space Grotesk):** Used for high-level telemetry and page titles. The geometric nature of Space Grotesk mirrors the 0px corner radius of the UI, feeling "constructed."
*   **Body & Labels (Inter):** Optimized for high-density asset tables. Inter provides the legibility required for global financial and industrial data.
*   **Editorial Scaling:** Use high contrast between `display-lg` (3.5rem) and `label-sm` (0.6875rem) to create a sense of "Information Hierarchy"—making the most critical status numbers impossible to miss.

---

## 4. Elevation & Depth: Tonal Layering

We do not use drop shadows to represent elevation; we use **Luminance**.

### The Layering Principle
Higher priority elements are "brighter" (more slate/gray), while background elements are "darker" (deep charcoal). 
- **Example:** A telemetry card (`surface-container-high`) sits on a workspace (`surface-container-low`). This 2-step tonal jump creates a natural "lift."

### Ambient Glow (Shadow Alternative)
When an element must float (e.g., a critical alert), use an **Ambient Glow** instead of a shadow. Use the `surface_tint` (#00daf3) at 5% opacity with a `40px` blur. It should look like light leaking from behind a panel, not a shadow cast on a wall.

### The "Ghost Border"
If accessibility requires a container boundary, use a **Ghost Border**: `outline-variant` (#3b494c) at **15% opacity**. It should be felt, not seen.

---

## 5. Components: Machined Precision

### Buttons
*   **Primary:** Solid `primary` (#c3f5ff) with `on_primary` text. 0px border-radius. High-gloss finish using a subtle top-down gradient.
*   **Secondary:** `outline` (#849396) Ghost Border with no fill. On hover, fill with `surface-container-high`.
*   **Tertiary (The "Industrial Orange"):** Use `secondary` (#ffb77a) exclusively for destructive actions or critical system overrides.

### Data Tables (The Core)
*   **Header:** `surface-container-highest` background, `label-md` uppercase text.
*   **Rows:** No horizontal dividers. Use a 4px `surface` gap between rows to let the background bleed through, creating a "slotted" appearance.
*   **Cells:** Monospaced-style Inter for numerical values to ensure decimal alignment.

### Input Fields
*   **Base:** `surface-container-lowest`. Bottom-only border using `outline` at 30% opacity.
*   **Focus State:** Border color shifts to `primary_fixed` (#9cf0ff) with a subtle `2px` inner glow.

### Status Chips
*   **Operational:** `primary_container` background with `on_primary_container` text.
*   **Warning:** `tertiary_container` (Industrial Yellow/Orange).
*   **Critical:** `error_container` background with `on_error_container` text.

---

## 6. Do's and Don'ts

### Do
*   **DO** use 0px border radius for everything. The system relies on "The Monolith" aesthetic.
*   **DO** lean into high-density layouts. This is a tool for experts; don't be afraid of data.
*   **DO** use "Cyber Blue" (`primary`) for active data streams and "Industrial Orange" (`secondary`) for manual interventions.

### Don't
*   **DON'T** use soft drop shadows. They look "consumer" and "organic."
*   **DON'T** use 1px dividers. Use `8px` or `16px` of negative space or a background color shift to separate content blocks.
*   **DON'T** use rounded icons. Use sharp, linear iconography that matches the `outline` weight.
*   **DON'T** use centered layouts. Use left-aligned, asymmetrical grids to evoke a custom-built terminal feel.

---

## 7. Signature Interaction: The "Power-On" Sequence
When loading data modules, elements should not "fade" in. They should "wipe" in vertically or horizontally, mimicking a CRT monitor or a system boot sequence. Use a `cubic-bezier(0.2, 1, 0.3, 1)` transition for all state changes to ensure the UI feels responsive and mechanical.