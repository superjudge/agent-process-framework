# Writing Falsifiable Tests (Non-TDD Test Quality)

A test earns its place only if it can **falsify** a broken implementation.
Because `popperpowers` writes tests beside or after code (`types → guards →
tests`) rather than via Red-Green-Refactor TDD, every test must actively prove
it cannot pass tautologically.

## Principle 1: Name the break

Before writing a test body, name the **exact production defect** (wrong branch,
broken `INV-n`/`TR-n`/contract, missing side effect, boundary case) that should
make the test fail:

- **Derive expectations independently.** Use literals and hand-checked fixtures.
  Never call the code under test (or its helpers) to compute `expected`.

```js
// ❌ Mirror assertion: production helper computes both sides
assert.equal(buildQuery({ tag: "urgent" }), buildQuery({ tag: "urgent" }));

// ✅ Hand-derived literal expectation
assert.equal(buildQuery({ tag: "urgent" }), 'tag:"urgent"');
```

- **No change detectors.** Do not assert private implementation details or raw
  constant identity (`expect(MAX_RETRIES).toBe(3)`) when observable behavior
  (`"stops after 3 retries"`) is what matters.
- **Behavior, not source text.** Execute scripts, hooks, and validators against
  real inputs and assert outputs, state, or exit codes rather than grepping
  source files for exact lines.
- **Boundary contracts, not framework mechanics.** Test your contract at the
  boundary; do not write tests verifying upstream framework guarantees.

### Gate function (Principle 1)

1. Name the production change that breaks this test. Cannot name one? Redesign
   around an observable contract or invariant.
2. Confirm every expected value was derived independently of production code.

## Principle 2: Exercise the real thing

- **No mock-only assertions.** A test asserting that a mock was called or exists
  proves only the mock setup. Assert real component state, output, or boundary
  effects.
- **Mock at the slow/external boundary only.** Keep collaborators and side
  effects real; mirror complete documented schemas in any test double so
  downstream callers do not silently pass on omitted fields.
- **Keep test helpers out of production classes.** Never add test-only cleanup
  or backdoor methods to production modules.

### Gate function (Principle 2)

1. List real side effects of any dependency before doubling it; keep internal
   collaborators real.
2. Confirm every double mirrors the complete real schema and no assertion checks
   mock internals alone.

## Principle 3: Property tests and the Mental Mutation Check

- Derive **property/fuzz tests** for `INV-n` and `TR-n` (testing `"for all"`
  inputs/states, including `[FORBIDDEN]` transitions), and concrete **example
  tests** for each `EDGE-n` row.
- Before marking a slice's `## Verification` rows `verified`, run the **Mental
  Mutation Check** across the code you wrote or touched:
  - Wrong constant, threshold, or operator (`<` vs `<=`)
  - Inverted or missing branch condition
  - Missing side effect or frame (`Unchanged`) mutation
  - Empty, `null`, or default return value
  - Missing validation for empty, malformed, boundary, or unauthorized input
- Any realistic mutation that leaves every test green marks an unprotected
  contract or a tautological test — strengthen the test before finishing.

## Quick warning signs

- Setup and assertion share the same computed object (`want === actual`).
- Test passes even when the core conditional or guard is deleted.
- Mock setup exceeds test logic, or assertions inspect `*-mock` stubs.
- Test checks source text instead of running the behavior.
