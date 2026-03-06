---
name: frontend-design
description: Produces distinctive, non-generic UIs for web apps. Use when building landing pages, dashboards, or component UIs. Avoids AI slop aesthetics; applies typography, color, motion, and layout best practices. Use when the user asks for frontend, UI, landing page, or design work.
---

# Frontend Design

## Core Principle

Treat design as intentional, not default. AI-generated UIs suffer from "distributional convergence"—purple-blue gradients, Inter font, three-column grids, generic copy. Produce interfaces that feel crafted and brand-specific.

## Avoid (AI Slop Red Flags)

- Purple-to-blue gradients, perfect uniform spacing
- Inter, Roboto, or generic system fonts as primary display
- Card grids with identical styling, alternating gray/white sections
- Stock-photo illustrations, generic "Unlock your potential" copy
- Centered hero + three feature columns (unless deliberately subverted)

## Apply Instead

### Typography

- Use a **distinctive** headline font: Bricolage Grotesque, Space Grotesk, Outfit, Syne, Clash Display
- Pair with a readable body font: same family or a contrasting choice (e.g. Syne + Inter for contrast)
- Vary weight and size for hierarchy; avoid uniform text blocks

### Color

- Define a **semantic palette** (primary, accent, muted, destructive) via CSS variables
- Use the user's brand color as primary; derive hover/active states from it
- Ensure accessible contrast (WCAG AA minimum for body text)
- Dark themes: use deep backgrounds (zinc-950, slate-950) with high-contrast accents

### Layout & Spacing

- Use **asymmetric or bento-style** grids where appropriate instead of uniform three-column
- Vary section backgrounds (subtle gradients, glassmorphism, noise textures)
- Allow breathing room; avoid cramming every pixel

### Motion

- Add **purposeful micro-interactions**: hover states, subtle transitions, scroll-based reveals
- Respect `prefers-reduced-motion` for accessibility
- Use motion to guide attention, not distract

### Backgrounds

- Layered gradients with subtle patterns, grain, or mesh effects
- Avoid flat solid fills unless intentional
- Consider radial/conic gradients for hero sections

## Crypto / Meme Coin Platform Conventions

- Dark theme preferred (trust, focus, modern)
- Strong accent color for CTAs (brand primary)
- Hero with bold headline + gradient text
- Navbar: logo, minimal nav links, prominent wallet/connect CTA
- Optional: token cards, bonding curve visual, stats counters

## When User Provides Reference (e.g. pump.fun)

- Extract layout structure: hero, nav, CTA placement
- Reinterpret color and typography with user's brand (e.g. #E72076 instead of green)
- Preserve vibe and information hierarchy; don't clone pixel-for-pixel

## Prompting Tips for This Skill

If generating designs, use **expressive prompts**:
- "retro-futurist with neon accents" vs "make it cool"
- "bento grid with varied card sizes" vs "card layout"
- Specify: font names, exact hex colors, layout pattern
