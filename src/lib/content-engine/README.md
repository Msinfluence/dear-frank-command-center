# Content Generation Pipeline

The content engine generates captions and hashtags for Instagram posts using Anthropic's Claude Sonnet 4.5 model. It takes a pillar, content type, and bandit-selected features as input, and produces a ready-to-post caption with extracted metadata for the Learn/Adapt engine.

## Architecture

```
GenerationInput
    ↓
[Prompt Builder] → system + user prompts (includes brand voice, pillar tone, hook pattern, length target)
    ↓
[Generator] → Anthropic API call
    ↓
[Validator] → check for banned phrases, length, hashtag count, format
    ↓
[Feature Extractor] → analyse caption to extract PostFeatures
    ↓
[Hashtag Strategy] → combine pillar fixed tags + AI suggestions, dedupe, cap at 15
    ↓
GenerationOutput (caption + hashtags + features + warnings)
```

## Environment Variables

```bash
ANTHROPIC_API_KEY=sk-ant-...  # Required for Anthropic API calls
```

## Usage

```typescript
import { generateCaption } from "@/lib/content-engine";

const result = await generateCaption({
  pillar: "grief_education",
  content_type: "frank_photo",
  hook_pattern: "question",
  caption_length_bucket: "medium",
  posting_hour: 19,
  day_of_week: "thursday",
  source: {
    frank_photo_description: "Frank sleeping by the window, sunlight on his face",
  },
  performanceContext: "Recent posts with 'confession' hooks averaged 47% engagement rate.",
});

// result.output contains:
// - caption: "When did you first realise your dog was..."
// - hashtags: ["#dearfrank", "#petloss", ...]
// - features: { caption_length: 142, hook_pattern: "question", ... }
// - warnings: []

// result.log contains:
// - model, system_prompt, user_prompt, response
// - tokens_in, tokens_out, cost_usd
// - bandit_selections (for Learn/Adapt)
```

## Validation

The validator checks:

- **Caption length**: 10–2200 characters (Instagram limit)
- **Banned phrases**: "rainbow bridge", "fur baby", "doggo", etc. (hard fail)
- **Warning patterns**: multiple !!, ??, off-brand emojis (soft warn)
- **Hashtags**: 5–30 count, all start with #, no spaces, correct format

If validation fails, the generator automatically retries up to 2 times with validation feedback before throwing an error.

## Feature Extraction

After successful generation, the pipeline automatically extracts these features:

- `caption_length`: character count
- `caption_length_bucket`: short | medium | long | very_long
- `caption_tone`: warm_reflective | gentle_authority | personal_story | practical_tip (heuristic keyword analysis)
- `hook_pattern`: story | question | list | stat | confession (analysed from opening sentence)
- `has_question`: boolean
- `has_cta`: boolean (detects "link in bio", "comment below", etc.)
- `hashtag_count`: number
- `posting_hour`: "19" (extracted from scheduled_for in UK timezone)
- `day_of_week`: "thursday"

These feed into the Learn/Adapt engine to track performance by feature combination.

## Cost Tracking

The generator logs token usage and calculates cost:

- Claude Sonnet 4.5: $3/1M input tokens, $15/1M output tokens

This is recorded in the GenerationLogEntry for cost analysis and auditing.

## TODOs for Future Improvement

- [ ] Cache brand voice and pillar tone notes to reduce prompt size
- [ ] Add streaming support for long captions (for live feedback)
- [ ] Implement jailbreak detection (monitor for injection attempts in source text)
- [ ] Add A/B test variant handling (mutate caption for experiment variants)
- [ ] Support image analysis mode (if Anthropic Vision API is later added)
- [ ] Batch generation API for scheduling multiple posts at once
- [ ] Implement circuit breaker for API quota exhaustion
