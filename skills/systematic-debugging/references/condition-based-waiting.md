# Condition-Based Waiting

**Core principle:** Wait for the observable state or event you actually care
about — never guess with arbitrary `sleep` / `setTimeout` delays that pass
locally and flake under CI load.

## Core pattern

```js
async function waitFor(condition, description = "condition", timeoutMs = 5000) {
  const start = Date.now();
  while (true) {
    const result = condition();
    if (result) return result;
    if (Date.now() - start > timeoutMs) {
      throw new Error(
        `Timed out waiting for ${description} after ${timeoutMs}ms`,
      );
    }
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
}
```

## Rules

- **Always include an explicit timeout** with a descriptive error naming the
  missing condition (`description`).
- **Query fresh state inside the loop** — never cache a snapshot before waiting.
- **Avoid 1ms busy-wait polling** (`10ms`–`25ms` avoids CPU starvation in CI).
- **When a timed delay IS legitimate** (testing debouncing, throttling, or
  periodic ticks):
  1. Wait for the triggering condition first (`waitFor(...)`).
  2. Base the sleep duration on the known contract interval, not guesswork.
  3. Document **why** the exact duration is required in a comment beside it.
