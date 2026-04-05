import React from "react";
import { renderToPng, loadFonts } from "./satori-base";
import type { RenderOutput, MockupInput } from "./types";

const MOCKUP_WIDTH = 1080;
const MOCKUP_HEIGHT = 1350;
const MARGIN = 80;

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
 * Render a product mockup with app screenshot.
 * Features a phone frame, caption, and optional feature label.
 */
export async function renderMockup(input: MockupInput): Promise<RenderOutput> {
  const fonts = await loadFonts();

  // Phone frame dimensions
  const PHONE_WIDTH = 540;
  const PHONE_HEIGHT = 1170;
  const BORDER_RADIUS = 40;

  // Top padding for feature label
  const topPadding = input.feature_label ? 60 : 40;

  const mockup = React.createElement(
    "div",
    {
      style: {
        width: MOCKUP_WIDTH,
        height: MOCKUP_HEIGHT,
        background: `linear-gradient(180deg, ${COLORS.warmth} 0%, ${COLORS.paper} 100%)`,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        paddingTop: topPadding,
        paddingBottom: MARGIN,
        boxSizing: "border-box",
        position: "relative",
      },
    },
    // Feature label (optional pill badge at top)
    input.feature_label
      ? React.createElement(
          "div",
          {
            style: {
              backgroundColor: COLORS.rust,
              color: COLORS.paper,
              fontSize: 12,
              fontFamily: "Inter",
              fontWeight: 600,
              padding: "8px 20px",
              borderRadius: 20,
              marginBottom: 40,
              letterSpacing: "0.05em",
              textTransform: "uppercase",
            },
          },
          input.feature_label
        )
      : null,
    // Phone frame with screenshot
    React.createElement(
      "div",
      {
        style: {
          position: "relative",
          width: PHONE_WIDTH,
          height: PHONE_HEIGHT,
          borderRadius: BORDER_RADIUS,
          overflow: "hidden",
          boxShadow: "0 20px 40px rgba(26, 26, 26, 0.15)",
          backgroundColor: COLORS.ink,
          marginBottom: 40,
        },
      },
      // App screenshot (fills frame)
      React.createElement("img", {
        src: input.app_screenshot_url,
        style: {
          width: "100%",
          height: "100%",
          display: "block",
          objectFit: "cover",
        },
      })
    ),
    // Caption (below phone frame)
    React.createElement(
      "p",
      {
        style: {
          fontFamily: "Lora",
          fontSize: 22,
          fontWeight: 600,
          color: COLORS.ink,
          textAlign: "center",
          margin: 0,
          maxWidth: MOCKUP_WIDTH - MARGIN * 2,
          lineHeight: 1.4,
          marginBottom: 40,
        },
      },
      input.caption
    ),
    // Dear Frank wordmark (bottom)
    React.createElement(
      "div",
      {
        style: {
          fontSize: 11,
          fontFamily: "Lora",
          fontWeight: 600,
          color: COLORS.rust,
          letterSpacing: "0.08em",
        },
      },
      "DEAR FRANK"
    )
  );

  const buffer = await renderToPng(
    mockup,
    MOCKUP_WIDTH,
    MOCKUP_HEIGHT,
    fonts
  );

  return {
    buffer,
    width: MOCKUP_WIDTH,
    height: MOCKUP_HEIGHT,
    mimeType: "image/png",
  };
}
