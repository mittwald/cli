import nock from "nock";

// jest-circus skips afterAll in files whose tests are all skipped, so restore nock from the test environment teardown.
globalThis.__restoreNock = () => nock.restore();
