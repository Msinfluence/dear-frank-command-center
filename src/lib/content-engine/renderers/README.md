# Visual Rendering Pipeline

The rendering pipeline converts structured content (carousels, quotes, mockups) into PNG buffers ready for upload to Blotato and Instagram.

## How it works

1. **Satori** (Vercel's React-to-SVG library) renders React JSX to SVG
2. **Resvg** (@resvg/resvg-js) converts SVG to PNG format
3. Google Fonts (Lora serif + Inter sans) are fetched once and cached in memory
4. Output is a Buffer (not base64) for direct file upload

## Using the renderers

### Carousel

Multi-slide visual stories with cover, content, and CTA slides.

```typescript
import { renderCarousel } from "@/lib/content-engine/renderers";

const output = await renderCarousel({
  title: "Understanding Grief",
  slides: [
    {
      heading: "Grief is not linear",
      body: "Some days feel harder than others. That's normal.",
      slide_number: 1,
      total_slides: 3,
    },
    {
      heading: "You are not alone",
      body: "Millions of people are processing loss right now, just like you.",
      slide_number: 2,
      total_slides: 3,
    },
  ],
  footer: "Save this carousel for support.",
});

// output is an array of RenderOutput
// output[0] = cover slide PNG
// output[1] = slide 1 PNG
// output[2] = slide 2 PNG
// output[3] = CTA slide PNG

for (const slide of output) {
  // slide.buffer is a Buffer
  // slide.width = 1080, slide.height = 1080
  // slide.mimeType = "image/png"
  await uploadToBlotato(slide.buffer);
}
```

### Quote Card

Single-slide inspirational quote with three themes.

```typescript
import { renderQuoteCard } from "@/lib/content-engine/renderers";

const card = await renderQuoteCard({
  quote: "Grief is the price we pay for love.",
  attribution: "Queen Elizabeth II",
  theme: "warm", // warm | cool | mono
});

// card.buffer is a PNG Buffer (1080×1080)
```

### Mockup

Product feature announcement with phone frame composite.

```typescript
import { renderMockup } from "@/lib/content-engine/renderers";

const mockup = await renderMockup({
  app_screenshot_url: "https://example.com/screenshot.png",
  caption: "New: Share memories with loved ones",
  feature_label: "Introducing memory sharing",
});

// mockup.buffer is a PNG Buffer (1080×1350)
```

## Design notes

- **Carousel**: 1080×1080 square, paper background, Lora serif + Inter sans, margins 80px
  - Cover slide: large centered title + Dear Frank wordmark
  - Content slides: small heading, centered body (max ~60 words), sage bottom border
  - CTA slide: "Save this for later" + wordmark
  - All slides show slide indicator top-right

- **Quote Card**: 1080×1080 square, three themes
  - Warm: paper bg, ink text, warmth accent
  - Cool: paper bg, ink text, sage accent
  - Mono: ink bg, paper text, muted accent
  - Large italic serif quote, small attribution below, decorative quote mark (rust), wordmark

- **Mockup**: 1080×1350 portrait, warmth-to-paper gradient
  - Optional feature label pill badge (rust bg, paper text)
  - Phone frame: 540×1170, 40px border radius, shadow
  - Caption below frame (serif, max 2 lines)
  - Dear Frank wordmark bottom

## Font loading and caching

`loadFonts()` fetches Lora (400 + 600 weight) and Inter (400) from Google Fonts CDN once at startup and caches buffers in memory. If a font fails to load, a warning is logged and rendering continues with undefined fonts (Satori will fall back to defaults).

```typescript
import { loadFonts } from "@/lib/content-engine/renderers/satori-base";

const fonts = await loadFonts();
// Fonts are now cached globally; subsequent calls are instant
```

## Satori limitations and workarounds

Satori supports a limited subset of CSS:
- **Flexbox only** — no CSS Grid, no absolute positioning (we use position absolute selectively and it works for overlays, but avoid complex layouts)
- **No animations** — static content only
- **No CSS classes** — style via inline style objects only
- **Limited pseudo-elements** — use decoration elements as children instead
- **Image fetch** — uses `<img src="" />`, Satori fetches the URL
- **No web fonts in className** — fonts passed via `fonts` prop to satori()

**Workarounds used:**
- Position absolute + relative works for slide indicators, wordmarks, and decorative elements
- Border-bottom instead of border-top for subtle lines
- Large decorative quote marks rendered as text, not CSS ::before
- Gradient backgrounds via inline style with background property (works in Satori)

## Return types

All renderers return `RenderOutput`:

```typescript
interface RenderOutput {
  buffer: Buffer;          // PNG binary data
  width: number;           // 1080
  height: number;          // 1080 (carousel/quote) or 1350 (mockup)
  mimeType: "image/png";   // Always PNG
}
```

Carousel returns `RenderOutput[]` (one per slide); quote and mockup return single output.

## Error handling

- Font fetch failures: Warning logged, rendering continues with undefined fonts
- Satori/Resvg render errors: Error thrown, propagated to caller
- Invalid input types: Dispatcher validates at runtime, throws TypeScript error

## Performance

- Font loading is cached (one-time cost per app lifetime)
- Rendering is async/parallel-safe (each render call is independent)
- Image compositing (mockup) depends on URL fetch speed; consider pre-caching or using CDN URLs
