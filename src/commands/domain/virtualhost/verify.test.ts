import "./verify.js";
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from "@jest/globals";
import nock from "nock";
import {
  invokeCommand,
  listHeadlessCommands,
} from "../../../lib/headless/headless.js";

const virtualHostId = "3ecaf1a9-6eb4-4869-b811-8a13c3a2e745";
const hostname = "placeholder.example.invalid";
const headlessOptions = {
  token: "placeholder-a",
  userAgent: "headless-test",
};

describe("headless domain:virtualhost:verify", () => {
  beforeAll(async () => {
    await listHeadlessCommands();
  }, 30000);

  beforeEach(() => {
    nock.disableNetConnect();
  });

  afterEach(() => {
    nock.cleanAll();
    nock.enableNetConnect();
  });

  it("rejects when the TXT record is missing", async () => {
    nock("https://api.mittwald.de")
      .get(`/v2/ingresses/${virtualHostId}`)
      .reply(200, {
        id: virtualHostId,
        hostname,
        ownership: {
          txtRecord: "domainVerification=placeholder",
          verified: false,
        },
      });
    const verifyScope = nock("https://api.mittwald.de")
      .post(`/v2/ingresses/${virtualHostId}/actions/verify-ownership`)
      .reply(412, { message: "placeholder ownership not verified" });

    const error = await invokeCommand(
      "domain:virtualhost:verify",
      [virtualHostId],
      headlessOptions,
    ).catch((err: unknown) => err);

    expect(error).toBeInstanceOf(Error);
    expect((error as Error).message).toBe(
      `The domain of ${hostname} is not verified.`,
    );
    expect(verifyScope.isDone()).toBe(true);
  });
});
