/**
 * Integration tests require a linked Supabase project and test secrets.
 * Run with: INTEGRATION=1 npm run test:integration
 */
import { describe, it } from "vitest";

describe.skipIf(!process.env.INTEGRATION)("auth integration", () => {
  it("placeholder — wire against staging Supabase", () => {
    // Covered by Playwright + staging env in CI.
  });
});
