import type { ContentType } from "@/lib/db/types";
import { renderCarousel } from "./carousel-renderer";
import { renderQuoteCard } from "./quote-card-renderer";
import { renderMockup } from "./mockup-renderer";
import type {
  RenderOutput,
  CarouselInput,
  QuoteCardInput,
  MockupInput,
} from "./types";
import { logger } from "@/lib/logger";

/**
 * Unified dispatcher for rendering any content type.
 *
 * @param contentType Type of content to render
 * @param input Renderer-specific input
 * @returns Array of RenderOutput (carousel returns multiple, others return single)
 */
export async function renderForContentType(
  contentType: ContentType,
  input: CarouselInput | QuoteCardInput | MockupInput
): Promise<RenderOutput[]> {
  switch (contentType) {
    case "carousel":
      if (!isCarouselInput(input)) {
        throw new Error("Invalid carousel input");
      }
      return renderCarousel(input);

    case "quote":
      if (!isQuoteCardInput(input)) {
        throw new Error("Invalid quote card input");
      }
      const quoteOutput = await renderQuoteCard(input);
      return [quoteOutput];

    case "mockup":
      if (!isMockupInput(input)) {
        throw new Error("Invalid mockup input");
      }
      const mockupOutput = await renderMockup(input);
      return [mockupOutput];

    case "frank_photo":
    case "memory":
      logger.warn(
        `Content type '${contentType}' does not use visual rendering pipeline`
      );
      return [];

    default:
      const exhaustive: never = contentType;
      throw new Error(`Unknown content type: ${exhaustive}`);
  }
}

/**
 * Type guards for runtime safety.
 */
function isCarouselInput(input: unknown): input is CarouselInput {
  return (
    typeof input === "object" &&
    input !== null &&
    "title" in input &&
    "slides" in input &&
    Array.isArray((input as any).slides)
  );
}

function isQuoteCardInput(input: unknown): input is QuoteCardInput {
  return (
    typeof input === "object" &&
    input !== null &&
    "quote" in input &&
    "theme" in input
  );
}

function isMockupInput(input: unknown): input is MockupInput {
  return (
    typeof input === "object" &&
    input !== null &&
    "app_screenshot_url" in input &&
    "caption" in input
  );
}

// Re-export types and renderer functions for direct use
export { renderCarousel } from "./carousel-renderer";
export { renderQuoteCard } from "./quote-card-renderer";
export { renderMockup } from "./mockup-renderer";
export { renderToPng, loadFonts } from "./satori-base";
export type {
  RenderOutput,
  CarouselInput,
  CarouselSlideInput,
  QuoteCardInput,
  MockupInput,
} from "./types";
