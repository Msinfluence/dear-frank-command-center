import React from "react";
import { renderToPng, loadFonts } from "./satori-base";
import type { RenderOutput, CarouselInput, CarouselSlideInput } from "./types";

const CAROUSEL_WIDTH = 1080;
const CAROUSEL_HEIGHT = 1080;
const MARGIN = 80;
const CONTENT_WIDTH = CAROUSEL_WIDTH - MARGIN * 2;

// Color palette
const COLORS = {
  paper: "#faf8f5",
  ink: "#1a1a1a",
  warmth: "#e8d5c4",
  sage: "#8a9a8b",
  rust: "#c17b5c",
  muted: "#6b6459",
};

/**
 * Render cover slide (slide 1).
 */
function CoverSlide({
  title,
  slideNumber,
  totalSlides,
}: {
  title: string;
  slideNumber: number;
  totalSlides: number;
}): React.ReactElement {
  return React.createElement(
    "div",
    {
      style: {
        width: CAROUSEL_WIDTH,
        height: CAROUSEL_HEIGHT,
        backgroundColor: COLORS.paper,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: `${MARGIN}px`,
        boxSizing: "border-box",
        position: "relative",
      },
    },
    // Slide indicator (top-right)
    React.createElement(
      "div",
      {
        style: {
          position: "absolute",
          top: 40,
          right: 40,
          fontSize: 14,
          fontFamily: "Inter",
          fontWeight: 400,
          color: COLORS.muted,
        },
      },
      `${slideNumber} / ${totalSlides}`
    ),
    // Large serif title
    React.createElement(
      "h1",
      {
        style: {
          fontFamily: "Lora",
          fontSize: 64,
          fontWeight: 600,
          color: COLORS.ink,
          textAlign: "center",
          margin: 0,
          lineHeight: 1.3,
          marginBottom: 80,
        },
      },
      title
    ),
    // Dear Frank wordmark (bottom)
    React.createElement(
      "div",
      {
        style: {
          position: "absolute",
          bottom: MARGIN,
          left: MARGIN,
          fontSize: 12,
          fontFamily: "Lora",
          fontWeight: 600,
          color: COLORS.rust,
          letterSpacing: "0.08em",
        },
      },
      "DEAR FRANK"
    )
  );
}

/**
 * Render content slide (slides 2-N).
 */
function ContentSlide({
  heading,
  body,
  slide_number: slideNumber,
  total_slides: totalSlides,
}: CarouselSlideInput): React.ReactElement {
  return React.createElement(
    "div",
    {
      style: {
        width: CAROUSEL_WIDTH,
        height: CAROUSEL_HEIGHT,
        backgroundColor: COLORS.paper,
        display: "flex",
        flexDirection: "column",
        padding: `${MARGIN}px`,
        boxSizing: "border-box",
        position: "relative",
        borderBottom: `2px solid ${COLORS.sage}`,
      },
    },
    // Slide indicator (top-right)
    React.createElement(
      "div",
      {
        style: {
          position: "absolute",
          top: 40,
          right: 40,
          fontSize: 14,
          fontFamily: "Inter",
          fontWeight: 400,
          color: COLORS.muted,
        },
      },
      `${slideNumber} / ${totalSlides}`
    ),
    // Small serif heading (top)
    React.createElement(
      "h2",
      {
        style: {
          fontFamily: "Lora",
          fontSize: 28,
          fontWeight: 600,
          color: COLORS.ink,
          textAlign: "center",
          margin: "0 0 40px 0",
          lineHeight: 1.4,
        },
      },
      heading
    ),
    // Centred body text
    React.createElement(
      "div",
      {
        style: {
          flex: 1,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        },
      },
      React.createElement(
        "p",
        {
          style: {
            fontFamily: "Inter",
            fontSize: 18,
            fontWeight: 400,
            color: COLORS.ink,
            textAlign: "center",
            margin: 0,
            lineHeight: 1.6,
            maxWidth: CONTENT_WIDTH,
          },
        },
        body
      )
    )
  );
}

/**
 * Render final CTA slide.
 */
function CTASlide({
  slideNumber,
  totalSlides,
}: {
  slideNumber: number;
  totalSlides: number;
}): React.ReactElement {
  return React.createElement(
    "div",
    {
      style: {
        width: CAROUSEL_WIDTH,
        height: CAROUSEL_HEIGHT,
        backgroundColor: COLORS.paper,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: `${MARGIN}px`,
        boxSizing: "border-box",
        position: "relative",
      },
    },
    // Slide indicator (top-right)
    React.createElement(
      "div",
      {
        style: {
          position: "absolute",
          top: 40,
          right: 40,
          fontSize: 14,
          fontFamily: "Inter",
          fontWeight: 400,
          color: COLORS.muted,
        },
      },
      `${slideNumber} / ${totalSlides}`
    ),
    // CTA heading
    React.createElement(
      "h2",
      {
        style: {
          fontFamily: "Lora",
          fontSize: 48,
          fontWeight: 600,
          color: COLORS.ink,
          textAlign: "center",
          margin: 0,
          lineHeight: 1.3,
          marginBottom: 60,
        },
      },
      "Save this for later"
    ),
    // CTA subheading
    React.createElement(
      "p",
      {
        style: {
          fontFamily: "Inter",
          fontSize: 16,
          fontWeight: 400,
          color: COLORS.muted,
          textAlign: "center",
          margin: 0,
          marginBottom: 80,
        },
      },
      "Your grief journey is unique. Return when you need it."
    ),
    // Dear Frank wordmark (bottom)
    React.createElement(
      "div",
      {
        style: {
          position: "absolute",
          bottom: MARGIN,
          left: MARGIN,
          fontSize: 12,
          fontFamily: "Lora",
          fontWeight: 600,
          color: COLORS.rust,
          letterSpacing: "0.08em",
        },
      },
      "DEAR FRANK"
    )
  );
}

/**
 * Render a carousel to PNG buffers (one per slide).
 */
export async function renderCarousel(
  input: CarouselInput
): Promise<RenderOutput[]> {
  const fonts = await loadFonts();

  const slides: React.ReactElement[] = [
    // Cover slide
    CoverSlide({
      title: input.title,
      slideNumber: 1,
      totalSlides: input.slides.length + 2, // +1 for cover, +1 for CTA
    }),
  ];

  // Content slides
  for (const slide of input.slides) {
    slides.push(
      ContentSlide({
        ...slide,
        total_slides: input.slides.length + 2,
      })
    );
  }

  // CTA slide
  slides.push(
    CTASlide({
      slideNumber: input.slides.length + 2,
      totalSlides: input.slides.length + 2,
    })
  );

  // Render each slide to PNG
  const results: RenderOutput[] = [];
  for (const slide of slides) {
    const buffer = await renderToPng(
      slide,
      CAROUSEL_WIDTH,
      CAROUSEL_HEIGHT,
      fonts
    );

    results.push({
      buffer,
      width: CAROUSEL_WIDTH,
      height: CAROUSEL_HEIGHT,
      mimeType: "image/png",
    });
  }

  return results;
}
