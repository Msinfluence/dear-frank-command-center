import { BRAND_VOICE_GUIDELINES, BRAND_HASHTAGS_BY_PILLAR } from "@/lib/brand/voice";
import type { GenerationInput } from "./types";

/**
 * Pillar-specific tone notes lookup.
 * Maps slug to extended tone guidance.
 */
const PILLAR_TONE_NOTES: Record<string, string> = {
  frank_life:
    "Personal, unguarded, present-tense. Can be joyful. Focus on a single small observation about Frank's day. Loose and warm.",
  grief_education:
    "Gentle authority, no pity, trauma-informed. Practical wisdom. One idea per post. Teach without lecturing.",
  memory_stories:
    "Reverent platform for the user's voice. Minimal editorialising. Honour their loss and their love.",
  community:
    "Inclusive, conversational, invitational. Not lecturing. Highlight shared experience.",
  product:
    "Quiet confidence, feature-in-service-of-grief. Never salesy. Show, don't tell.",
};

/**
 * Length targets for each caption bucket (in characters).
 */
const LENGTH_TARGETS: Record<string, { min: number; target: number; max: number }> = {
  short: { min: 10, target: 60, max: 80 },
  medium: { min: 80, target: 140, max: 200 },
  long: { min: 200, target: 350, max: 500 },
  very_long: { min: 500, target: 750, max: 2200 },
};

/**
 * Hook pattern instructions for the AI.
 */
const HOOK_PATTERN_INSTRUCTIONS: Record<string, string> = {
  story: "Open with a small, concrete moment from a story. Start in past tense or describe an action.",
  question: "Open with a question that stops the scroll. Make it specific to pet loss or grief.",
  list: "Open with a numbered or bulleted list. 2-4 items max, then reflect.",
  stat: "Open with a number + unit (a statistic or fact). Ground it in the grief context.",
  confession: "Open with 'I' + an emotion or truth. Be vulnerable.",
};

/**
 * Build the system prompt for caption generation.
 * Includes brand guidelines, pillar tone, length target, hook pattern, and performance context.
 */
export function buildSystemPrompt(input: GenerationInput, performanceContext?: string): string {
  const lengthInfo = LENGTH_TARGETS[input.caption_length_bucket];
  const pillarTone = PILLAR_TONE_NOTES[input.pillar] || "";
  const hookInstruction = HOOK_PATTERN_INSTRUCTIONS[input.hook_pattern] || "";

  const systemParts: string[] = [
    BRAND_VOICE_GUIDELINES,
    "",
    "## Pillar-Specific Tone",
    `Pillar: ${input.pillar}`,
    pillarTone,
    "",
    "## Hook Pattern",
    `Use a ${input.hook_pattern} hook.`,
    hookInstruction,
    "",
    "## Caption Length Target",
    `Bucket: ${input.caption_length_bucket}`,
    `Target length: ${lengthInfo.target} characters (min ${lengthInfo.min}, max ${lengthInfo.max})`,
    "Count every character including spaces and punctuation.",
    "",
    "## Posting Context",
    `Posting at ${input.posting_hour}:00 UK time on ${input.day_of_week}.`,
    "",
  ];

  if (performanceContext) {
    systemParts.push("## Recent Learnings (from performance data)");
    systemParts.push(performanceContext);
    systemParts.push("");
  }

  systemParts.push(
    "## Output Format",
    "You MUST respond with valid JSON (no markdown, no code blocks):",
    "```json",
    "{",
    '  "caption": "...",',
    '  "suggested_hashtags": ["#tag1", "#tag2", ...]',
    "}",
    "```",
    "",
    "The caption must:",
    "- Be grounded and specific (not generic)",
    "- Follow the brand voice exactly (warm, not saccharine, gentle authority, present-tense)",
    "- Include the hook pattern specified above",
    "- Hit the character count target",
    "- NOT include banned phrases (rainbow bridge, fur baby, doggo, etc.)",
    "- NOT use multiple !! or ?? or off-brand emojis",
    "- NOT use hashtags in the caption itself (they go in suggested_hashtags)",
    "",
    "Suggested hashtags should:",
    "- Be relevant to the content and pillar",
    "- Start with # and contain no spaces",
    "- Be 5–10 suggestions (the strategist will combine with pillar defaults)"
  );

  return systemParts.join("\n");
}

/**
 * Build the user prompt for caption generation.
 * Includes the specific content source (photo description, quote, memory, etc.).
 */
export function buildUserPrompt(input: GenerationInput): string {
  const userParts: string[] = [
    `Generate a caption for Dear Frank (@frank.the.goldie on Instagram).`,
    `Pillar: ${input.pillar}`,
    `Content type: ${input.content_type}`,
    "",
  ];

  if (input.source?.frank_photo_description) {
    userParts.push("Photo description:");
    userParts.push(input.source.frank_photo_description);
    userParts.push("");
  }

  if (input.source?.memory_text) {
    userParts.push("Memory shared by a community member:");
    userParts.push(input.source.memory_text);
    userParts.push("");
  }

  if (input.source?.quote_text) {
    userParts.push("Quote to centre:");
    userParts.push(input.source.quote_text);
    userParts.push("");
  }

  if (input.source?.feature_announcement) {
    userParts.push("Feature to announce:");
    userParts.push(input.source.feature_announcement);
    userParts.push("");
  }

  userParts.push(
    "Write the caption now. Remember:",
    "- Specific, concrete details over abstract sentiment",
    "- Address the reader directly ('you', 'your dog', 'your grief')",
    "- Treat grief as love, not a problem to solve",
    "- Mix short punchy lines with longer reflective ones",
    "- If it sounds like marketing when you read it aloud, rewrite it."
  );

  return userParts.join("\n");
}
