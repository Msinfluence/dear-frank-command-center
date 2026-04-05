import satori from "satori";
import { Resvg } from "@resvg/resvg-js";
import type { ReactElement } from "react";
import { logger } from "@/lib/logger";

/**
 * Font cache: store loaded font buffers in memory.
 */
const fontCache: Record<string, Buffer> = {};

/**
 * Font metadata: URLs and fallback info.
 */
interface FontMetadata {
  name: string;
  url: string;
  style?: string;
  weight?: number;
}

const FONTS: FontMetadata[] = [
  {
    name: "Lora",
    url: "https://fonts.gstatic.com/s/lora/v35/0QI6MX1D_JOuGQbT0gvTJPa787weuyJGmKxemMeZ.ttf",
    weight: 400,
    style: "normal",
  },
  {
    name: "Lora",
    url: "https://fonts.gstatic.com/s/lora/v35/0QI6MX1D_JOuGQbT0gvTJPa787z5vCJGmKxemMeZ.ttf",
    weight: 600,
    style: "normal",
  },
  {
    name: "Inter",
    url: "https://fonts.gstatic.com/s/inter/v18/UcCO3FwrK3iLTeHuS_nVMrMxCp50ojIw2a0.ttf",
    weight: 400,
    style: "normal",
  },
];

/**
 * Load fonts from Google Fonts CDN into memory cache.
 * Logs warnings if fetch fails, continues gracefully.
 */
export async function loadFonts(): Promise<
  Array<{ name: string; data: Buffer; weight: number; style: string }>
> {
  const loaded: Array<{
    name: string;
    data: Buffer;
    weight: number;
    style: string;
  }> = [];

  for (const font of FONTS) {
    const cacheKey = `${font.name}-${font.weight}-${font.style}`;

    // Check cache first
    if (fontCache[cacheKey]) {
      loaded.push({
        name: font.name,
        data: fontCache[cacheKey],
        weight: font.weight ?? 400,
        style: font.style ?? "normal",
      });
      continue;
    }

    // Fetch from CDN
    try {
      const response = await fetch(font.url);
      if (!response.ok) {
        logger.warn(
          `Failed to fetch font: ${font.name} (${font.weight}) — HTTP ${response.status}`
        );
        continue;
      }

      const buffer = await response.arrayBuffer();
      const fontBuffer = Buffer.from(buffer);

      // Cache it
      fontCache[cacheKey] = fontBuffer;

      loaded.push({
        name: font.name,
        data: fontBuffer,
        weight: font.weight ?? 400,
        style: font.style ?? "normal",
      });
    } catch (error) {
      logger.warn(
        `Error loading font ${font.name} (${font.weight}): ${
          error instanceof Error ? error.message : String(error)
        }`
      );
    }
  }

  return loaded;
}

/**
 * Render React element to PNG buffer using Satori + Resvg.
 *
 * @param element React JSX element (styled with inline style props, no className)
 * @param width Image width in pixels
 * @param height Image height in pixels
 * @param fonts Optional pre-loaded fonts; if not provided, loadFonts() is called
 * @returns PNG buffer
 */
export async function renderToPng(
  element: ReactElement,
  width: number,
  height: number,
  fonts?: Array<{ name: string; data: Buffer; weight: number; style: string }>
): Promise<Buffer> {
  // Load fonts if not provided
  const fontList = fonts || (await loadFonts());

  // Convert fonts to Satori format
  const satoriFont = fontList.map((f) => ({
    name: f.name,
    data: f.data,
    weight: f.weight as any,
    style: f.style as any,
  }));

  try {
    // Render React element to SVG string
    const svg = await satori(element, {
      width,
      height,
      fonts: satoriFont,
    });

    // Convert SVG to PNG using Resvg
    const resvg = new Resvg(svg, {
      fitTo: {
        mode: "width",
        value: width,
      },
    });

    const pngData = resvg.render();
    const buffer = pngData.asPng();

    return Buffer.from(buffer);
  } catch (error) {
    logger.error(
      `Satori rendering failed: ${
        error instanceof Error ? error.message : String(error)
      }`
    );
    throw error;
  }
}
