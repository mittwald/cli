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

const unverifiedIngress = {
  id: virtualHostId,
  hostname,
  ownership: {
    txtRecord: "domainVerification=placeholder",
    verified: false,
  },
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

  it("returns verified false when the TXT record is missing", async () => {
    nock("https://api.mittwald.de")
      .get(`/v2/ingresses/${virtualHostId}`)
      .reply(200, unverifiedIngress);
    const verifyScope = nock("https://api.mittwald.de")
      .post(`/v2/ingresses/${virtualHostId}/actions/verify-ownership`)
      .reply(412, { message: "placeholder ownership not verified" });

    const result = await invokeCommand(
      "domain:virtualhost:verify",
      [virtualHostId],
      headlessOptions,
    );

    expect(result).toEqual({ ingress: unverifiedIngress, verified: false });
    expect(verifyScope.isDone()).toBe(true);
  });

  it("returns verified true when the domain needs no verification", async () => {
    const projectIngress = {
      id: virtualHostId,
      hostname,
      ownership: { verified: false },
    };
    const scope = nock("https://api.mittwald.de")
      .get(`/v2/ingresses/${virtualHostId}`)
      .reply(200, projectIngress);

    const result = await invokeCommand(
      "domain:virtualhost:verify",
      [virtualHostId],
      headlessOptions,
    );

    expect(result).toEqual({ ingress: projectIngress, verified: true });
    expect(scope.isDone()).toBe(true);
  });

  it("returns verified true when the TXT record is found", async () => {
    const verifiedIngress = {
      ...unverifiedIngress,
      ownership: { ...unverifiedIngress.ownership, verified: true },
    };
    const verifyScope = nock("https://api.mittwald.de")
      .post(`/v2/ingresses/${virtualHostId}/actions/verify-ownership`)
      .reply(200, {});
    const getScope = nock("https://api.mittwald.de")
      .get(`/v2/ingresses/${virtualHostId}`)
      .reply(200, unverifiedIngress)
      .get(`/v2/ingresses/${virtualHostId}`)
      .reply(200, verifiedIngress);

    const result = await invokeCommand(
      "domain:virtualhost:verify",
      [virtualHostId],
      headlessOptions,
    );

    expect(result).toEqual({ ingress: verifiedIngress, verified: true });
    expect(verifyScope.isDone()).toBe(true);
    expect(getScope.isDone()).toBe(true);
  });
});
