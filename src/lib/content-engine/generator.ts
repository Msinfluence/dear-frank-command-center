import Anthropic from "@anthropic-ai/sdk";
import { buildSystemPrompt, buildUserPrompt } from "./prompt-builder";
import { validateCaption } from "./validator";
import { extractFeatures } from "./feature-extractor";
import { buildHashtags } from "./hashtag-strategy";
import type {
  GenerationInput,
  GenerationOutput,
  GenerationContext,
  GenerationLogEntry,
} from "./types";

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

const MODEL = "claude-sonnet-4-5";
const MAX_TOKENS = 1024;
const MAX_RETRIES = 2;

/**
 * Main function: generate a caption using Anthropic API.
 * Returns GenerationOutput on success, throws on final failure.
 * Logs all attempts and returns log data for persistence.
 */
export async function generateCaption(
  input: GenerationInput,
  context?: GenerationContext
): Promise<{
  output: GenerationOutput;
  log: GenerationLogEntry;
}> {
  const systemPrompt = buildSystemPrompt(input, context?.performanceContext);
  const userPrompt = buildUserPrompt(input);

  let lastError: Error | null = null;
  let lastValidationErrors: string[] = [];

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    try {
      const response = await anthropic.messages.create({
        model: MODEL,
        max_tokens: MAX_TOKENS,
        system: systemPrompt,
        messages: [
          {
            role: "user",
            content:
              attempt === 0
                ? userPrompt
                : `${userPrompt}\n\nPrevious attempt had these issues:\n${lastValidationErrors.join("\n")}\n\nPlease fix these and regenerate.`,
          },
        ],
      });

      const tokens_in = response.usage.input_tokens;
      const tokens_out = response.usage.output_tokens;
      const cost_usd = calculateCost(tokens_in, tokens_out);

      // Extract text response
      const textContent = response.content.find((block) => block.type === "text");
      if (!textContent || textContent.type !== "text") {
        throw new Error("No text response from Anthropic API");
      }

      let parsed: { caption: string; suggested_hashtags: string[] };

      try {
        // Try to parse JSON from response (handle potential markdown wrapping)
        const jsonStr = textContent.text
          .replace(/^```json\n?/, "")
          .replace(/\n?```$/, "")
          .trim();
        parsed = JSON.parse(jsonStr);
      } catch {
        throw new Error(`Failed to parse JSON response: ${textContent.text}`);
      }

      // Validate output
      const validation = validateCaption(parsed.caption, parsed.suggested_hashtags, input.pillar);

      if (!validation.valid) {
        lastValidationErrors = validation.errors;
        if (attempt < MAX_RETRIES) {
          continue; // Retry with feedback
        }
        throw new Error(
          `Validation failed after ${MAX_RETRIES + 1} attempts: ${validation.errors.join("; ")}`
        );
      }

      // Build final hashtags
      const finalHashtags = buildHashtags(input.pillar, parsed.suggested_hashtags);

      // Extract features
      const features = extractFeatures(
        parsed.caption,
        finalHashtags,
        new Date() // Placeholder; caller should use actual scheduled_for
      );

      const output: GenerationOutput = {
        caption: parsed.caption,
        hashtags: finalHashtags,
        features,
        warnings: validation.warnings,
      };

      const log: GenerationLogEntry = {
        model: MODEL,
        system_prompt: systemPrompt,
        user_prompt: userPrompt,
        response: parsed,
        tokens_in,
        tokens_out,
        cost_usd,
        bandit_selections: {
          hook_pattern: input.hook_pattern,
          caption_length_bucket: input.caption_length_bucket,
          posting_hour: String(input.posting_hour),
          day_of_week: input.day_of_week,
        },
      };

      return { output, log };
    } catch (error) {
      lastError = error as Error;
      if (attempt === MAX_RETRIES) {
        // Final attempt failed
        throw new Error(
          `Caption generation failed after ${MAX_RETRIES + 1} attempts: ${lastError.message}`
        );
      }
      // Otherwise loop continues to retry
    }
  }

  // Should not reach here due to throw in loop
  throw lastError || new Error("Caption generation failed for unknown reason");
}

/**
 * Calculate API cost based on token usage.
 * Sonnet-4.5 pricing: $3/1M input, $15/1M output
 */
function calculateCost(inputTokens: number, outputTokens: number): number {
  const inputCost = (inputTokens / 1_000_000) * 3.0;
  const outputCost = (outputTokens / 1_000_000) * 15.0;
  return inputCost + outputCost;
}
