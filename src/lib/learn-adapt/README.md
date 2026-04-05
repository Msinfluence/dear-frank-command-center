# Learn/Adapt Engine — Thompson Sampling + A/B Experiments

The Learn/Adapt module makes the Dear Frank Command Center "intelligent" — it observes Instagram post performance and automatically shifts content generation toward winning patterns.

## How It Works

### Thompson Sampling (Multi-Armed Bandit)

The system tracks each content feature (hook pattern, caption length, posting hour, day of week) as a **multi-armed bandit problem**. Each unique value (e.g., `hook_pattern=story`) is an "arm."

1. **Exploration vs. Exploitation**: When generating a post, the system:
   - 20% of the time: randomly picks an arm (explore)
   - 80% of the time: samples from each arm's posterior and picks the best (exploit)

2. **Posterior Updates**: Each arm maintains a Beta distribution with parameters `alpha` and `beta`:
   - After a post is scored (48h after posting), we get a performance score (0–1)
   - We update: `alpha += reward`, `beta += (1 - reward)`
   - This represents "successes" and "failures" in a Bayesian sense

3. **Performance Score**: Composite metric from Instagram metrics:
   - 40% saves, 30% shares, 20% comments, 10% profile visits
   - Normalized to [0, 1]

### A/B Experiments

For structured testing, you can create experiments comparing feature variants:

```typescript
await createExperiment({
  name: "Hook pattern showdown",
  hypothesis: "Story hooks drive more engagement than questions",
  feature_under_test: "hook_pattern",
  variants: ["story", "question"],
  posts_per_variant: 5,
  min_posts_to_conclude: 10,
});
```

The system will:
- Round-robin assign posts to variants
- After min_posts_to_conclude are collected per variant, run Welch's t-test
- Declare a winner if p < 0.1 and update the winning arm accordingly

### Performance Context for AI Generation

Before generating a post, the system builds a `PerformanceContext`:

```typescript
const context = await buildPerformanceContext();
// Returns:
// {
//   top_performers: [{ feature: "hook_pattern", value: "story", lift: 0.34 }],
//   underperformers: [...],
//   prose_summary: "Posts with hook_pattern=story perform 34% above average."
// }
```

This summary is injected into the AI generation prompt so the content generator knows what's working.

## Cold-Start Problem

In the first few days/weeks, there's **not enough data** to make confident recommendations. The system handles this gracefully:

1. **Initialization**: All arms start with `alpha=1, beta=1` (uniform prior)
2. **Exploration Phase**: With 20% exploration rate, the system tries all features
3. **Threshold Checks**:
   - Arms with `pulls < 5` are excluded from rankings
   - If total pulls across all arms `< 20`, performance context returns a "still exploring" message
   - AI is told: "Not enough data yet — exploring feature space"
4. **Gradual Confidence**: As data accumulates (50, 100, 500+ posts), patterns become clear

## Key Files

- **types.ts**: TypeScript interfaces (ArmSelection, BanditRecommendation, ExperimentResult, etc.)
- **scoring.ts**: `computePerformanceScore()` — composite metric from Instagram metrics
- **bandit.ts**: Thompson sampling (Beta distribution sampling, arm selection, updating)
- **feature-updates.ts**: `updateArmsFromPost()` — triggered after metrics are pulled
- **performance-context.ts**: `buildPerformanceContext()` — structured insights for AI
- **experiments.ts**: A/B experiment runner with Welch's t-test
- **weekly-insights.ts**: `generateWeeklyInsights()` — human-readable summary for dashboard
- **index.ts**: Barrel exports

## Usage Example

```typescript
// 1. In content generation, get a recommendation
const rec = await recommendFeatures();
// { hook_pattern: {feature_name, feature_value, sampled_theta}, ... }

// 2. Use recommended values + performance context
const context = await buildPerformanceContext();
// Pass context.prose_summary to the AI prompt

// 3. After post is posted and metrics are pulled (48h later)
await updateArmsFromPost(postId);

// 4. Optionally create an experiment
await createExperiment({
  name: "Test headline lengths",
  feature_under_test: "caption_length_bucket",
  variants: ["short", "long"],
});

// 5. System auto-assigns variants; after enough posts:
const result = await scoreExperiment(experimentId);
// { winner: "long", confidence: 0.92, effect_size: 0.18, ... }

// 6. Weekly summary
const insights = await generateWeeklyInsights();
```

## Assumptions & Tuning

- **explorationRate = 0.2**: Tunable in `selectArm()`. Lower = more confident/exploitative, higher = more cautious.
- **min_pulls = 5**: Minimum posts per arm before including in rankings. Adjust if you post more/less frequently.
- **min_total_pulls = 20**: Minimum total posts before declaring confidence. Cold-start phase.
- **p_value < 0.1**: Significance threshold for concluding experiments. Can lower to 0.05 for stricter criterion.
- **Beta distribution**: We assume rewards are roughly normally distributed. For highly skewed distributions, consider transforming scores.

## Concurrency & Safety

All database updates use atomic SQL operations (e.g., `SET alpha = alpha + ?`), so concurrent posts won't cause race conditions. The system is safe for parallel content generation.

## Future Enhancements

- Context-aware bandits: Track arm performance per pillar (e.g., "story hooks work better in frank_life pillar")
- Multi-variate experiments: Test feature combinations, not just single features
- Seasonal weighting: Automatically reduce weight of old data if patterns shift
- Regret analysis: Track cumulative performance loss during exploration
