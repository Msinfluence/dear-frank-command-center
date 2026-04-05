/**
 * Visual rendering output — PNG buffer ready for upload to Blotato.
 */
export interface RenderOutput {
  buffer: Buffer;
  width: number;
  height: number;
  mimeType: "image/png";
}

/**
 * A single slide within a carousel.
 */
export interface CarouselSlideInput {
  heading: string;
  body: string;
  slide_number: number;
  total_slides: number;
}

/**
 * Carousel input: multi-slide visual story.
 */
export interface CarouselInput {
  title: string;
  slides: CarouselSlideInput[];
  footer?: string;
}

/**
 * Quote card — single-slide inspirational quote.
 */
export interface QuoteCardInput {
  quote: string;
  attribution?: string;
  theme: "warm" | "cool" | "mono";
}

/**
 * Product mockup — app screenshot composite with phone frame.
 */
export interface MockupInput {
  app_screenshot_url: string;
  caption: string;
  feature_label?: string;
}
