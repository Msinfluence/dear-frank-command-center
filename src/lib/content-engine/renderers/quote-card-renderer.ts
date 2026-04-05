import React from "react";
import { renderToPng, loadFonts } from "./satori-base";
import type { RenderOutput, QuoteCardInput } from "./types";

const QUOTE_CARD_WIDTH = 1080;
const QUOTE_CARD_HEIGHT = 1080;
const MARGIN = 80;

/**
 * Theme definitions.
 */
const THEMES = {
  warm: {
    bg: "#faf8f5",
    text: "#1a1a1a",
    accent: "#e8d5c4",
    secondary: "#6b6459",
  },
  cool: {
    bg: "#faf8f5",
    text: "#1a1a1a",
    accent: "#8a9a8b",
    secondary: "#6b6459",
  },
  mono: {
    bg: "#1a1a1a",
    text: "#faf8f5",
    accent: "#6b6459",
    secondary: "#c17b5c",
  },
};

/**
 * Render a quote card.
 */
export async function renderQuoteCard(
  input: QuoteCardInput
): Promise<RenderOutput> {
  const fonts = await loadFonts();
  const theme = THEMES[input.theme];

  const card = React.createElement(
    "div",
    {
      style: {
        width: QUOTE_CARD_WIDTH,
        height: QUOTE_CARD_HEIGHT,
        backgroundColor: theme.bg,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: `${MARGIN}px`,
        boxSizing: "border-box",
        position: "relative",
      },
    },
    // Large decorative quote mark (top-left)
    React.createElement(
      "div",
      {
        style: {
          position: "absolute",
          top: 40,
          left: 40,
          fontSize: 120,
          fontFamily: "Lora",
          fontWeight: 600,
          color: "#c17b5c", // rust always
          opacity: 0.3,
          lineHeight: 1,
        },
      },
      '"'
    ),
    // Main quote text (large, italic, serif)
    React.createElement(
      "p",
      {
        style: {
          fontFamily: "Lora",
          fontSize: 48,
          fontWeight: 400,
          fontStyle: "italic",
          color: theme.text,
          textAlign: "center",
          margin: 0,
          lineHeight: 1.5,
          maxWidth: QUOTE_CARD_WIDTH - MARGIN * 2,
          marginBottom: 40,
        },
      },
      input.quote
    ),
    // Attribution (small sans-serif, muted)
    input.attribution
      ? React.createElement(
          "p",
          {
            style: {
              fontFamily: "Inter",
              fontSize: 14,
              fontWeight: 400,
              color: theme.secondary,
              textAlign: "center",
              margin: 0,
              marginBottom: 60,
            },
          },
          `— ${input.attribution}`
        )
      : null,
    // Accent bar (subtle border)
    React.createElement("div", {
      style: {
        position: "absolute",
        bottom: MARGIN + 80,
        left: MARGIN,
        width: QUOTE_CARD_WIDTH - MARGIN * 2,
        height: 4,
        backgroundColor: theme.accent,
        borderRadius: 2,
      },
    }),
    // Dear Frank wordmark (bottom-right)
    React.createElement(
      "div",
      {
        style: {
          position: "absolute",
          bottom: MARGIN,
          right: MARGIN,
          fontSize: 11,
          fontFamily: "Lora",
          fontWeight: 600,
          color: theme.secondary,
          letterSpacing: "0.08em",
        },
      },
      "DEAR FRANK"
    )
  );

  const buffer = await renderToPng(
    card,
    QUOTE_CARD_WIDTH,
    QUOTE_CARD_HEIGHT,
    fonts
  );

  return {
    buffer,
    width: QUOTE_CARD_WIDTH,
    height: QUOTE_CARD_HEIGHT,
    mimeType: "image/png",
  };
}
