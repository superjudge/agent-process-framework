# Root-Cause Tracing

**Core principle:** Bugs often manifest deep in the call stack (wrong cwd,
empty config, stale state). Trace backward until you reach the original trigger,
then fix at the source.

## Backward tracing steps

1. **Observe the symptom:** Exact error, wrong value, or violated invariant at
   the failure site.
2. **Find the immediate cause:** Read the exact line performing the failing
   operation and inspect the arguments passed to it.
3. **Walk upward caller by caller:** Ask `"what passed this bad value?"` and
   continue up the call stack until you find where valid data became invalid or
   an uninitialized value originated.
4. **Add pre-operation instrumentation when needed:** Log arguments, `cwd`, env
   state, and stack traces immediately _before_ the failing operation (use stderr
   so test runners do not swallow buffered logger output).
5. **Bisect test pollution when state leaks across tests:** Run tests one by one
   to isolate the first test creating unexpected files or global state.

## Fix at origin, then harden

- Never add a defensive fallback deep inside a helper solely to paper over a
  caller passing garbage unless the contract permits that input.
- Fix the invalid construction/initialization at the source, then layer
  precondition guards (`types → guards → tests`) per
  [defense-in-depth.md](defense-in-depth.md).
