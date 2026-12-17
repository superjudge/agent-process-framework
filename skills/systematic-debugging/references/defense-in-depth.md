# Defense-in-Depth Hardening (`types → guards → tests`)

**Core principle:** Fixing one call site leaves other callers, refactors, or
edge inputs exposed. Harden across all four layers aligned with `popperpowers`'
enforcement hierarchy so the bug class becomes unrepresentable or caught
immediately.

## The four layers

1. **Layer 1 — Static types (make illegal states unrepresentable):** Narrow string
   or boolean parameters into discriminated unions, branded/validated types, or
   explicit state enums so invalid combinations fail compilation or schema
   checks.
2. **Layer 2 — Entry & contract precondition guards:** Validate `Requires`
   clauses at public boundaries (`empty`, missing path, out-of-range, illegal
   state) and fail loudly with a clear diagnostic rather than propagating bad
   values.
3. **Layer 3 — Domain invariants & environment guards:** Enforce `INV-n`,
   `TR-n`, and `Unchanged (Frame)` assertions inside core operations (for
   example, refusing destructive operations outside temp dirs during tests).
4. **Layer 4 — Regression/property tests & forensic logging:** Encode the
   escaped counterexample as a permanent property or edge test (following
   [writing-good-tests.md](../../implement-from-spec/references/writing-good-tests.md))
   and add structured debug context where silent failure would hide misuse.
