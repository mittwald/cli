import { TestEnvironment } from "jest-environment-node";

// The test environment teardown always runs, unlike afterAll in files whose tests are all skipped.
export default class NockRestoreEnvironment extends TestEnvironment {
  async teardown() {
    this.global.__restoreNock?.();
    await super.teardown();
  }
}
