import { afterAll } from "@jest/globals";
import nock from "nock";

// nock patches Node's shared http module per test file, so restore it centrally after each file.
afterAll(() => {
  nock.restore();
});
