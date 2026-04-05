/**
 * EXAMPLE: What a carousel content slide looks like in JSX form
 * This shows the actual React element structure that renderToPng() processes.
 *
 * NOTE: This is NOT actual code in the repo — it's an illustrative example
 * showing how the carousel-renderer.ts builds the element tree.
 */

// The input to renderCarousel():
const carouselInput = {
  title: "Understanding Grief",
  slides: [
    {
      heading: "Grief is not linear",
      body: "Some days feel harder than others. That's completely normal and expected.",
      slide_number: 1,
      total_slides: 2,
    },
    {
      heading: "You are not alone",
      body: "Millions of people are processing loss right now, just like you.",
      slide_number: 2,
      total_slides: 2,
    },
  ],
};

// ============================================================================
// SLIDE 1: COVER SLIDE
// ============================================================================
// This is what CoverSlide() generates via React.createElement():

export const CoverSlideExample = () => (
  <div
    style={{
      width: 1080,
      height: 1080,
      backgroundColor: "#faf8f5", // paper
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      padding: "80px",
      boxSizing: "border-box",
      position: "relative",
    }}
  >
    {/* Slide indicator (top-right) */}
    <div
      style={{
        position: "absolute",
        top: 40,
        right: 40,
        fontSize: 14,
        fontFamily: "Inter",
        fontWeight: 400,
        color: "#6b6459", // muted
      }}
    >
      1 / 4
    </div>

    {/* Large serif title (centred) */}
    <h1
      style={{
        fontFamily: "Lora",
        fontSize: 64,
        fontWeight: 600,
        color: "#1a1a1a", // ink
        textAlign: "center",
        margin: 0,
        lineHeight: 1.3,
        marginBottom: 80,
      }}
    >
      Understanding Grief
    </h1>

    {/* Dear Frank wordmark (bottom-left) */}
    <div
      style={{
        position: "absolute",
        bottom: 80,
        left: 80,
        fontSize: 12,
        fontFamily: "Lora",
        fontWeight: 600,
        color: "#c17b5c", // rust
        letterSpacing: "0.08em",
      }}
    >
      DEAR FRANK
    </div>
  </div>
);

// ============================================================================
// SLIDE 2: CONTENT SLIDE (Slide 1 of 2)
// ============================================================================
// This is what ContentSlide() generates:

export const ContentSlideExample = () => (
  <div
    style={{
      width: 1080,
      height: 1080,
      backgroundColor: "#faf8f5", // paper
      display: "flex",
      flexDirection: "column",
      padding: "80px",
      boxSizing: "border-box",
      position: "relative",
      borderBottom: "2px solid #8a9a8b", // sage bottom border
    }}
  >
    {/* Slide indicator (top-right) */}
    <div
      style={{
        position: "absolute",
        top: 40,
        right: 40,
        fontSize: 14,
        fontFamily: "Inter",
        fontWeight: 400,
        color: "#6b6459", // muted
      }}
    >
      2 / 4
    </div>

    {/* Small serif heading (top) */}
    <h2
      style={{
        fontFamily: "Lora",
        fontSize: 28,
        fontWeight: 600,
        color: "#1a1a1a", // ink
        textAlign: "center",
        margin: "0 0 40px 0",
        lineHeight: 1.4,
      }}
    >
      Grief is not linear
    </h2>

    {/* Centred body text container */}
    <div
      style={{
        flex: 1,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <p
        style={{
          fontFamily: "Inter",
          fontSize: 18,
          fontWeight: 400,
          color: "#1a1a1a", // ink
          textAlign: "center",
          margin: 0,
          lineHeight: 1.6,
          maxWidth: 920, // CAROUSEL_WIDTH - 2*MARGIN
        }}
      >
        Some days feel harder than others. That&apos;s completely normal and
        expected.
      </p>
    </div>
  </div>
);

// ============================================================================
// SLIDE 3: CONTENT SLIDE (Slide 2 of 2)
// ============================================================================

export const ContentSlideExample2 = () => (
  <div
    style={{
      width: 1080,
      height: 1080,
      backgroundColor: "#faf8f5", // paper
      display: "flex",
      flexDirection: "column",
      padding: "80px",
      boxSizing: "border-box",
      position: "relative",
      borderBottom: "2px solid #8a9a8b", // sage bottom border
    }}
  >
    {/* Slide indicator */}
    <div
      style={{
        position: "absolute",
        top: 40,
        right: 40,
        fontSize: 14,
        fontFamily: "Inter",
        fontWeight: 400,
        color: "#6b6459",
      }}
    >
      3 / 4
    </div>

    {/* Heading */}
    <h2
      style={{
        fontFamily: "Lora",
        fontSize: 28,
        fontWeight: 600,
        color: "#1a1a1a",
        textAlign: "center",
        margin: "0 0 40px 0",
        lineHeight: 1.4,
      }}
    >
      You are not alone
    </h2>

    {/* Body */}
    <div
      style={{
        flex: 1,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <p
        style={{
          fontFamily: "Inter",
          fontSize: 18,
          fontWeight: 400,
          color: "#1a1a1a",
          textAlign: "center",
          margin: 0,
          lineHeight: 1.6,
          maxWidth: 920,
        }}
      >
        Millions of people are processing loss right now, just like you.
      </p>
    </div>
  </div>
);

// ============================================================================
// SLIDE 4: CTA SLIDE (Final slide)
// ============================================================================
// This is what CTASlide() generates:

export const CTASlideExample = () => (
  <div
    style={{
      width: 1080,
      height: 1080,
      backgroundColor: "#faf8f5", // paper
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      padding: "80px",
      boxSizing: "border-box",
      position: "relative",
    }}
  >
    {/* Slide indicator */}
    <div
      style={{
        position: "absolute",
        top: 40,
        right: 40,
        fontSize: 14,
        fontFamily: "Inter",
        fontWeight: 400,
        color: "#6b6459", // muted
      }}
    >
      4 / 4
    </div>

    {/* CTA heading */}
    <h2
      style={{
        fontFamily: "Lora",
        fontSize: 48,
        fontWeight: 600,
        color: "#1a1a1a", // ink
        textAlign: "center",
        margin: 0,
        lineHeight: 1.3,
        marginBottom: 60,
      }}
    >
      Save this for later
    </h2>

    {/* CTA subheading */}
    <p
      style={{
        fontFamily: "Inter",
        fontSize: 16,
        fontWeight: 400,
        color: "#6b6459", // muted
        textAlign: "center",
        margin: 0,
        marginBottom: 80,
      }}
    >
      Your grief journey is unique. Return when you need it.
    </p>

    {/* Dear Frank wordmark */}
    <div
      style={{
        position: "absolute",
        bottom: 80,
        left: 80,
        fontSize: 12,
        fontFamily: "Lora",
        fontWeight: 600,
        color: "#c17b5c", // rust
        letterSpacing: "0.08em",
      }}
    >
      DEAR FRANK
    </div>
  </div>
);

// ============================================================================
// KEY PATTERNS & NOTES
// ============================================================================

/**
 * 1. No className — all styling via inline style objects
 *    Reason: Satori doesn't parse Tailwind classes, only inline styles
 *
 * 2. React.createElement() in actual code, but JSX shown here for clarity
 *    Both work, but createElement() is explicit about what's happening
 *
 * 3. Flexbox only — no CSS Grid, very limited CSS support
 *    Layout strategy: outer flex column, inner flex centre for content
 *
 * 4. Absolute positioning for overlays (indicators, wordmarks) works fine
 *    Position relative on parent, absolute on children
 *
 * 5. Brand colors are constants (defined in carousel-renderer.ts):
 *    - paper: #faf8f5 (background)
 *    - ink: #1a1a1a (text)
 *    - warmth: #e8d5c4 (accent)
 *    - sage: #8a9a8b (secondary)
 *    - rust: #c17b5c (CTA/emphasis)
 *    - muted: #6b6459 (subtext)
 *
 * 6. Fonts are Google Fonts (not system fonts):
 *    - Lora: serif, headlines (loaded in satori-base.ts)
 *    - Inter: sans, body (loaded in satori-base.ts)
 *    - Weights: Lora 400 & 600, Inter 400
 *
 * 7. Line-height matters for readability:
 *    - Headlines: 1.3-1.4 (tight)
 *    - Body: 1.6 (generous)
 *
 * 8. Max width on text prevents overflow:
 *    - Content area: 920px = 1080 - (2 * 80px margin)
 *
 * 9. Images: Not shown in carousel, but mockup uses <img src="" />
 *    Satori fetches the URL, so it must be publicly accessible CDN
 *
 * 10. Performance: Fonts loaded once (async) and cached in memory
 *     Subsequent renders use cached fonts (instant)
 */

// ============================================================================
// HOW THIS BECOMES A PNG
// ============================================================================

/**
 * Process:
 * 1. carousel-renderer.ts builds an array of React elements
 *    (CoverSlide, ContentSlide, ContentSlide, CTASlide)
 *
 * 2. For each element, renderToPng() is called:
 *    - satori() converts React JSX → SVG string
 *    - Resvg.render() converts SVG → PNG buffer
 *    - Buffer returned as RenderOutput
 *
 * 3. Result: Array of 4 RenderOutput objects
 *    Each has { buffer: Buffer, width: 1080, height: 1080, mimeType: "image/png" }
 *
 * 4. Upload to Blotato:
 *    for (const slide of outputs) {
 *      await blotato.uploadImage(slide.buffer);
 *    }
 *
 * 5. Blotato creates Instagram carousel post with all 4 images
 */
