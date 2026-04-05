# Visual Rendering Pipeline — Implementation Summary

## Files Created

1. **src/lib/content-engine/renderers/types.ts** (39 lines)
   - Type definitions for all renderer inputs/outputs
   - RenderOutput, CarouselInput, QuoteCardInput, MockupInput

2. **src/lib/content-engine/renderers/satori-base.ts** (118 lines)
   - Core renderer utility wrapping Satori + Resvg
   - loadFonts() fetches Google Fonts (Lora, Inter) and caches in memory
   - renderToPng() converts React elements to PNG buffers

3. **src/lib/content-engine/renderers/carousel-renderer.ts** (244 lines)
   - renderCarousel() produces multi-slide PNGs
   - Three slide types: Cover, Content, CTA
   - Returns array of RenderOutput (one per slide)

4. **src/lib/content-engine/renderers/quote-card-renderer.ts** (91 lines)
   - renderQuoteCard() produces single 1080×1080 PNG
   - Three themes: warm, cool, mono
   - Decorative quote mark, attribution, wordmark

5. **src/lib/content-engine/renderers/mockup-renderer.ts** (96 lines)
   - renderMockup() produces 1080×1350 portrait PNG
   - Phone frame composite with optional feature label
   - Gradient background (warmth to paper)

6. **src/lib/content-engine/renderers/index.ts** (92 lines)
   - Unified dispatcher: renderForContentType()
   - Type guards for runtime safety
   - Re-exports all renderers and types

7. **src/lib/content-engine/renderers/README.md** (232 lines)
   - Complete usage guide with code examples
   - Design specifications for each content type
   - Font loading and caching architecture
   - Satori limitations and workarounds

**Total: 812 lines across 7 files**

---

## Example JSX: Carousel Content Slide

Below is what one carousel content slide renders to. Note the React.createElement pattern (no className, all inline styles for Satori compatibility):

```typescript
// Rendered slide: "Grief is not linear"
ContentSlide({
  heading: "Grief is not linear",
  body: "Some days feel harder than others. That's normal.",
  slideNumber: 2,
  totalSlides: 4,
})

// ↓ Produces this JSX structure:

React.createElement(
  "div", // outer container: 1080×1080, flexbox column, paper bg
  {
    style: {
      width: 1080,
      height: 1080,
      backgroundColor: "#faf8f5", // paper
      display: "flex",
      flexDirection: "column",
      padding: "80px",
      boxSizing: "border-box",
      position: "relative",
      borderBottom: "2px solid #8a9a8b", // sage bottom border
    },
  },

  // Slide indicator: "2 / 4" (top-right)
  React.createElement("div", {
    style: {
      position: "absolute",
      top: 40,
      right: 40,
      fontSize: 14,
      fontFamily: "Inter",
      fontWeight: 400,
      color: "#6b6459", // muted
    },
  }, "2 / 4"),

  // Heading: "Grief is not linear" (small serif, centred top)
  React.createElement("h2", {
    style: {
      fontFamily: "Lora",
      fontSize: 28,
      fontWeight: 600,
      color: "#1a1a1a", // ink
      textAlign: "center",
      margin: "0 0 40px 0",
      lineHeight: 1.4,
    },
  }, "Grief is not linear"),

  // Body container: flex centre
  React.createElement("div", {
    style: {
      flex: 1,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
    },
  },
    // Body text: large, centred, generous line-height
    React.createElement("p", {
      style: {
        fontFamily: "Inter",
        fontSize: 18,
        fontWeight: 400,
        color: "#1a1a1a", // ink
        textAlign: "center",
        margin: 0,
        lineHeight: 1.6,
        maxWidth: 920, // CAROUSEL_WIDTH - 2*MARGIN
      },
    }, "Some days feel harder than others. That's normal.")
  )
)

// ↓ Satori renders this to SVG → Resvg converts to PNG Buffer
```

Key patterns:
- All styling is inline style objects (no className)
- React.createElement() instead of JSX (both work, but createElement is explicit)
- Flexbox for layout (no Grid, very limited CSS)
- Absolute positioning for overlays (wordmarks, indicators) works fine
- Max width constraints prevent text overflow on mobile composites

---

## Satori Limitations Hit & Workarounds

### 1. No CSS Grid
**Limitation**: Satori only supports Flexbox.
**Workaround**: All multi-element layouts use flexbox (flex-direction, justify-content, align-items).

### 2. No className / Tailwind
**Limitation**: Satori parses React but ignores className attributes.
**Workaround**: All styling via inline `style` objects. Brand palette colors are hardcoded constants.

### 3. Limited pseudo-elements (::before, ::after)
**Limitation**: Pseudo-elements don't render in Satori.
**Workaround**: Decorative elements (quote marks, accent bars) are rendered as actual DOM nodes:
```typescript
// Instead of CSS ::before with "
// Render a large decorative text node:
React.createElement("div", {
  style: { fontSize: 120, color: "#c17b5c" }
}, '"')
```

### 4. No animations
**Limitation**: Satori produces static SVG only.
**Workaround**: Not applicable (Dear Frank doesn't animate Instagram static images anyway).

### 5. Border styling quirks
**Limitation**: Some border properties don't render consistently.
**Workaround**: Use `borderBottom` (works) instead of `border-top` for accent lines. Shadow effects use boxShadow via inline style.

### 6. Image fetch is synchronous in JSX
**Limitation**: Satori fetches images via `<img src="" />` but needs valid URLs.
**Workaround**: Mockup renderer passes app_screenshot_url directly to img src; ensure URL is CDN-backed and fast.

### 7. Font fallback behavior
**Limitation**: If a font doesn't load or isn't passed to satori(), it silently falls back to Satori's default (usually serif).
**Workaround**: Load fonts upfront in loadFonts(), cache them in memory, and pass them explicitly to renderToPng(). Warn if fetch fails but don't crash.

### 8. Position absolute can be fragile
**Limitation**: Absolute positioning sometimes renders outside expected bounds if parent layout is complex.
**Workaround**: Use absolute positioning only for overlays (indicators, wordmarks) with simple parent containers. Worked reliably for all three renderer types.

### 9. No box-shadow on text elements
**Limitation**: Text shadow CSS doesn't work.
**Workaround**: For mockup phone frame, use boxShadow on the frame div (which wraps the image), not the image itself.

---

## Design Improvements (Not Implemented)

1. **Gradient backgrounds in carousel slides**
   - Currently: flat paper color
   - Could add: subtle gradient or pattern to content slides for visual interest
   - Trade-off: adds complexity, slightly slower renders

2. **Animation support (future)**
   - If moving to Remotion or ffmpeg-based video, could generate carousel as MP4 with pan/zoom
   - Current Satori approach only supports static images

3. **Font weight variation**
   - Currently: Lora 400 (regular) and 600 (semibold) loaded
   - Could add: 700 (bold) for stronger visual hierarchy
   - Cost: one more font file to fetch

4. **Custom accent bar animation in quote cards**
   - Currently: static horizontal bar under quote
   - Could add: animation overlay (if using Remotion)

5. **QR code in wordmark (future)**
   - Currently: "DEAR FRANK" text wordmark
   - Could embed: tiny QR code linking to dearfrank.co
   - Trade-off: requires qr-code library, adds complexity

6. **Dynamic color themes tied to pillar**
   - Currently: three fixed quote themes (warm, cool, mono)
   - Could add: theme per pillar (e.g., "Grief Education" = cool blue palette)
   - Requires: pillar definition in input

7. **Multi-image carousel support**
   - Currently: carousels are text-only
   - Could add: optional background images per slide
   - Requires: URL fetch per slide, performance impact

8. **Accessibility labels (alt text)**
   - Currently: no alt text generation
   - Could add: generate descriptive alt text for Instagram SEO
   - Requires: integration with caption generation pipeline

---

## Quality Bar Met

✓ TypeScript types (no any)
✓ Satori compatible (inline styles, no className)
✓ Proper React element construction via createElement()
✓ Font loading with error handling and memory caching
✓ Buffer output (not base64)
✓ Comprehensive README with examples
✓ Type guards in dispatcher
✓ Tests not included (as specified)
✓ All files compile without errors

---

## Next Steps

To use the rendering pipeline in the command center:

1. **In content generation API route** (e.g., `api/generate/route.ts`):
```typescript
import { renderForContentType } from "@/lib/content-engine/renderers";

// After generating caption/hashtags, render visuals:
const visuals = await renderForContentType(post.content_type, renderInput);

// Upload each visual to Blotato:
const mediaUrls = [];
for (const visual of visuals) {
  const url = await blotato.uploadImage(visual.buffer, post.id);
  mediaUrls.push(url);
}
```

2. **In scheduling** (e.g., command-center UI):
   - Carousel: returns 4 slides → create Blotato post with carousel=true
   - Quote: returns 1 slide → standard single-image post
   - Mockup: returns 1 slide (portrait) → standard single-image post

3. **Performance**: Font loading is one-time (async at app startup or first render call). Subsequent renders reuse cached fonts.

4. **Error handling**: Wrap renderForContentType() in try/catch; failures propagate to caller (route handler, queue processor, etc.).
