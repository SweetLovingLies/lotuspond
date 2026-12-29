# Lotus Pond Creative design system

The source of truth is `assets/Branding/Lotus Pond Creative Brand Guidelines.pdf`. This file restates it as rules for building the site. Read it before any design work, including previews, icons and small tweaks.

**Motto:** Accessible first. Fun always. When fun and accessibility pull apart, accessibility wins, and the fun finds another way (a different color, a bigger shape, an extra sentence).

## Color

| Token | Hex | Use |
| --- | --- | --- |
| Paper | `#FFF6E5` | Page background. Never pure white as a page. |
| Ink | `#111111` | All text, outlines and hard shadows. |
| Pink | `#FF6FB1` | Main accent: buttons, highlights. |
| Green | `#3FCB82` | Success, accessibility moments. |
| Sun | `#FFD84D` | Warnings, callouts, focus rings, active toggles. |
| Pond | `#5CC8E8` | Cool background panels, hero cards. |
| White | `#FFFFFF` | Cards and fields (not the page). |

Dark companion: Ground `#14181A` (page), Panel `#1E2528` (cards, sections), Cream `#FFF6E5` (text and outlines).

**Text rules**
- Ink on every fill (paper, white, pink, green, sun, pond). All pass AA at 7.3:1 or better.
- Pink, green and sun are fills. Never set text in them on a light ground.
- In dark mode, pink and green may be text on Ground (6.9:1 and 8.6:1).
- Body text needs 4.5:1, large text 3:1.

## Type

- Headings: **Bricolage Grotesque 800**, always. Tight tracking.
- Body: **Space Grotesk** 400, 500, 700. Never below 400, never below 16px.
- Capitals only for small labels and tags, never headings or sentences.
- Lines 45 to 75 characters. Paragraphs left-aligned.

| Role | Font | Size / line height / tracking |
| --- | --- | --- |
| Display | Bricolage 800 | 72px · 0.98 · -0.035em |
| H1 | Bricolage 800 | 48px · 1.0 · -0.03em |
| H2 | Bricolage 800 | 32px · 1.1 · -0.025em |
| H3 | Bricolage 800 | 22px · 1.15 · -0.02em |
| Body | Space Grotesk 400 | 18px / 1.55 |
| Small | Space Grotesk 500 | 14px / 1.45 (captions, helper text, never smaller) |
| Label | Space Grotesk 700 | 12px · caps · +0.1em (buttons labels, tags) |

Display and H1 scale down on phones with `clamp()`; the others stay put.

## Shape: 3 · 6 · 8

- **3px** ink outline on everything (cream in dark mode).
- **6px** hard shadow, zero blur, down and right. Never a soft shadow or a gradient.
- **8px** radius for cards, buttons, fields and pictures.
- **999px** pills, for tags and chips only.

## Motion: lift, then drop

- Hover: lift up-left 2px, shadow grows to 8px.
- Press: drop 6px down-right, shadow disappears.
- Focus: 3px ink outline, 4px offset, always visible.
- Anything that moves has a pause control and stops under `prefers-reduced-motion` (transitions become instant).

## Components

- **Buttons:** primary (pink), secondary (white), highlight (sun). At least 48px tall. Lift/drop as above.
- **Card:** white, outlined, shadowed. Tags on top, short heading, one clear action at the bottom.
- **Tags:** pills in pink, green, sun or pond, ink text and outline.
- **Form field:** visible label above, never a placeholder alone. White field, outline and shadow.
- **Segmented switch:** joined toggle, active side sun yellow, also marked with `aria-pressed`.
- **Filter sentence:** a two-line sentence in the heading font ("Show me [everything] / made for [any platform]") where the picks are sun yellow dropdowns (`.filter-sentence`, `.pick`). The list is our own listbox, since Firefox can't style a real select: current pick sun yellow with a check, active row pond blue with an outline. Options come from the card tags: first tag is the category, the rest are platforms. Cards glide to their new spots.
- **Light/dark switch:** pill with both icons visible; the knob covers the current mode's icon. Track sun yellow in light, Ground with cream outline in dark. `role="switch"`, `aria-checked` and `aria-label="Dark mode"` (no visible label), at least 48px tall, knob slides in 0.2s. Follows the system setting first, then remembers the visitor's choice.
- **Accessibility panel:** pond-blue icon button (`mdi:human`) beside the light/dark switch; opens "Make it comfy" (`css/a11y.css`, settings in localStorage `lpc-a11y`). Size steppers for text (90-150%) and cursor; color tiles (Default, Deutan, Protan, Tritan palettes built by simulation so the four fills stay far apart for that eye, plus Gray); font tiles (Default, Atkinson Hyperlegible, Lexend, OpenDyslexic); comfort toggles (high contrast, reduce motion, hide the pond). Panel icons come from `mdi` on Iconify, never drawn by hand. High contrast = pure black and white, color blocks drop to the page color, no patterns, outlines on everything including nav links, thick link underlines.
- **Header on two lines (64rem and up, when one line doesn't fit, or with bigger text):** stacked logo at the left, links over buttons, both centered in the card. It goes back to one line with the horizontal logo once everything fits.
- **Header below 64rem:** logo and Menu button on one line. The open menu is a wrapping grid of outlined, shadowed rectangles (2 per row, 4 on tablets); the current page is sun yellow and pressed in. The light/dark switch becomes a wall switch (plate, screws, frame, rocker; `.rocker`): the current mode's half is pressed in, the other end is raised and shows a lip. The rocker never moves or resizes, and it casts no shadow. The desktop header keeps the pill.
- **Bottom sheet (accessibility panel below 64rem):** a modal `<dialog>`, full width, up to 88% of the screen tall, rising from the bottom in 0.4s with a soft start and end over a Ground scrim. Its header stays put while the body scrolls. Closes with X, Escape, the back gesture or a tap above it.
- **Icons:** always solid (filled shapes), never outline-only. 24px grid, rounded joins, one palette fill each. Meaningful icons get a label or accessible name; decorative ones are hidden from screen readers.
- **Links that leave the site:** `mdi:open-in-new` after the words, added automatically by `css/components.css` to every `http` link. Website cards show it in the window's title bar, and linked pictures get a small white corner tile. Links in the same site and gallery pictures don't get one.
- **Bullets:** petal for general lists, sun half-circle for highlights or steps, plain dots only when both are too busy.
- **Photo frames:** 3px outline and 8px radius, plus either the standard hard shadow behind (`.frame-block`) or a corner sticker. Never both on one picture.
- **Dividers:** one style per page. Wave for big breaks, dashed line for small ones (the dashed line may sit at 20% behind illustrations as a ground line).
- **Scrolling word columns:** decorative, fade at top and bottom, ink edges, always with a pause button. Words: fun, colorful, playful, welcome, yours, clear, accessible, easy.

## Patterns

- **Site patterns** live in `css/patterns.css`, built by `devStuff/siteTools/patterns.mjs` (edit tiles there, then rerun). Add one `.pattern-*` class beside a `.fill-*` class. Kept set: waves, dots, sparkles, flowers, hearts, scales, stripes, pluses, rings (Hana picked them in patterns v1). Goal: a different pattern on each page.
- **Pond waves** on the site are bigger than the guidelines: 48px tile, 5px line (Hana asked for thicker, roomier waves). Dots repeat every 56px, stripes are 48px apart.
- **Dark mode on the site:** big full-width color blocks (`.block` and `.page-hero` with a fill) turn Panel, and their pattern stays, drawn in the block's fill color instead of ink (pink dots on Panel, pond waves on Panel); cards, tags and other small fills keep their color. Outlines and hard shadows turn cream.
- Ink on one palette fill (pink, green, sun or pond). Never ink on paper alone, never two bright colors together.
- 3px lines, the outline weight (waves and rings are the exception at 5px). Icon patterns (sparkles, flowers, hearts) are solid shapes, not outlines. Keep them big and roomy; never shrink them into texture.
- Never put text straight on a pattern. Text sits on a white or paper card.
- Patterns fill backgrounds, bands and packaging. Never behind small icons, forms or the mark.

## The mark

- Flat fills, ink outlines, exactly as drawn. Never stretched, recolored, tilted, given soft shadows or gradients.
- Grounds: paper, white or pond for full color; the dark version (cream outlines) on dark grounds. Never on green or its own colors.
- Clear space: x = a quarter of the mark's height on every side.
- Minimums: horizontal lockup 120px, stacked 80px, mark alone 24px.
- "Creative" sits on a pink pill, 6px radius. Never recolor it.
- Site header: horizontal lockup left, plain links, light/dark switch and one pink button right.

## Kotonoha: inspiration only

Kotonoha (`../../Japanese Learning Dashboard`, read-only) inspired this brand. It is not a guideline. The guidelines always win; Kotonoha only fills gaps they leave, and anything borrowed is rebuilt in LPC's palette, type and rules (no pastels, no all-caps headings). Its styles are in `src/index.css` and `src/App.css`.

Ideas worth borrowing:
- **The brutal helper trio:** `.brutal-border`, `.brutal-shadow`, `.brutal-pressable` (lift/drop on hover and press). This is the model for our helper classes.
- **Color variant classes** (`.color-pink`, `.color-blue`...) that swap a card's fill.
- **Card grid pop-in:** cards cascade in with increasing delays (`card-pop-in`).
- **Floating header card** (`header-float`) and **twinkling sparkle** (`header-twinkle`).
- **Character marquee:** the scrolling columns the guidelines adapt into word columns.
- **Sparkle burst** on modals, with ink-outlined icon paths.
- **Active tab = pressed state:** the active tab sits in the dropped position with no shadow (`.sidebar-tab-active`, `.subject-tab.active`).
- **Pill buttons, mode switch, settings toggle, filter lists, flashcard flip, slide-in reference drawer, progress/mastery bars.**
- Scroll areas get padding so the cards' shadows aren't clipped.

## Site art

New art follows the brand: flat palette fills, 3px ink outlines, hard offset shadows. No gradients, no soft glows, no faked textures.

## Voice (for any UI text we write)

Plain first, then play. Be specific about access ("works with a keyboard" beats "accessible"). No jargon without a plain explanation. Explain, never scold. Sound like Hana: friendly, personal, exclamation points welcome.
