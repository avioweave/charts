import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    /**
     * Reports any test over the 50ms target without failing it, so a test that
     * starts creeping is visible in the run output before it becomes a
     * timeout. 12 of 984 tests are over this today.
     */
    slowTestThreshold: 50,
    /**
     * A hang ceiling. It is deliberately not a slowness budget, because a
     * per-test cap cannot express one: the tests that hit it are not slow.
     *
     * 1000ms was sized on 2026-08-30 against four concurrent gates, where the
     * worst loaded test was 552ms. Five CI runs of this suite (6432, 6433,
     * 6434, 6436, 6437) put `resolves from a themed DOM element` at 997ms,
     * 825ms, 1757ms, 1845ms and 3906ms - a 4.7x spread on one test, with the
     * 1000ms line inside it. Runs 6433, 6436 and 6437 failed 2, 2 and 4 tests
     * that way while the assertions themselves were never reached.
     *
     * Every one of the four in run 6437 is the *first* test in its file to pay
     * a one-time cost: `resolves from a themed DOM element` and `reads variant
     * tokens from the nearest theme` are the first `getComputedStyle` calls in
     * theirs, and `accepts the exact factory name` and `writes the manifest
     * and prints its path and contents` are the first child processes. The
     * cost belongs to the file, and lands on whichever test happens to be
     * first; no per-test number can be both above it and below a real hang.
     *
     * So the cap goes to 5000ms - 1.28x the worst measured (3906ms) and still
     * two orders below a wedged test. `slowTestThreshold` is what reports the
     * creep this used to fail on, and it is unchanged.
     */
    testTimeout: 5000,
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html'],
    },
  },
});
