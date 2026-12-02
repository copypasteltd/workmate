import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import {
  capabilityConfiguredFor,
  capabilityConfigurationIssue,
} from "../src/capability-configuration.js";

type Identity = { DEMO_MODE: boolean; AI_BASE_URL?: string };
type CompleteCapability = {
  ready: boolean;
  revoked: boolean;
  body: { data_mode: string; gateway_fingerprint: string };
};

const configured: Identity = {
  DEMO_MODE: false,
  AI_BASE_URL: "https://gateway.example.invalid/v1",
};
const sha256 = (raw: string) =>
  createHash("sha256").update(raw).digest("hex");

// Frozen baseline-214 catalog usable expression: do not call the new helper
// or derive the expected decision from capabilityConfigurationIssue. The old
// gate accesses body directly; equivalence below is restricted to complete bodies.
function oldCatalogUsable(c: Identity, v: CompleteCapability): boolean {
  return !!(
    v?.ready &&
    !v.revoked &&
    v.body.data_mode ===
      (c.DEMO_MODE ? "simulated" : "configured_services") &&
    v.body.gateway_fingerprint ===
      createHash("sha256")
        .update(
          c.DEMO_MODE
            ? "synthetic-local-gateway-v1"
            : (c.AI_BASE_URL ?? ""),
        )
        .digest("hex")
  );
}

function verified(c: Identity): CompleteCapability {
  return {
    ready: true,
    revoked: false,
    body: {
      data_mode: c.DEMO_MODE ? "simulated" : "configured_services",
      gateway_fingerprint: sha256(
        c.DEMO_MODE ? "synthetic-local-gateway-v1" : (c.AI_BASE_URL ?? ""),
      ),
    },
  };
}

test("bounded 128-point Boolean projection agrees with the independent old catalog gate", () => {
  const booleans = [false, true] as const;
  const baseUrls = [
    undefined,
    "",
    "https://gateway.example.invalid/v1",
    "https://gateway.example.invalid:8443/v1?region=test",
  ] as const;
  let visited = 0;
  for (const DEMO_MODE of booleans) {
    for (const AI_BASE_URL of baseUrls) {
      const c = { DEMO_MODE, AI_BASE_URL };
      for (const ready of booleans) {
        for (const revoked of booleans) {
          for (const modeMatches of booleans) {
            for (const gatewayMatches of booleans) {
              const v = verified(c);
              v.ready = ready;
              v.revoked = revoked;
              if (!modeMatches) {
                v.body.data_mode = DEMO_MODE ? "configured_services" : "simulated";
              }
              if (!gatewayMatches) v.body.gateway_fingerprint = sha256("different-gateway");
              const label = `demo=${DEMO_MODE},base=${baseUrls.indexOf(AI_BASE_URL)},ready=${ready},revoked=${revoked},mode=${modeMatches},gateway=${gatewayMatches}`;
              assert.equal(capabilityConfiguredFor(c, v), oldCatalogUsable(c, v), label);
              visited++;
            }
          }
        }
      }
    }
  }
  assert.equal(visited, 128);
});

test("demo mode uses its synthetic gateway identity independently of the configured URL", () => {
  const demo = { DEMO_MODE: true, AI_BASE_URL: configured.AI_BASE_URL };
  const v = verified(demo);
  for (const AI_BASE_URL of [undefined, "", configured.AI_BASE_URL, "https://changed.example.invalid/v2"]) {
    const c = { DEMO_MODE: true, AI_BASE_URL };
    assert.equal(capabilityConfigurationIssue(c, v), null);
    assert.equal(capabilityConfiguredFor(c, v), true);
  }
  v.body.gateway_fingerprint = sha256(configured.AI_BASE_URL!);
  assert.equal(capabilityConfigurationIssue(demo, v), "CAPABILITY_GATEWAY_CHANGED");
});

test("configured mode requires the same fingerprint and rejects changed or missing fingerprints", () => {
  const v = verified(configured);
  assert.equal(capabilityConfigurationIssue(configured, v), null);
  for (const gateway_fingerprint of [sha256("changed-gateway"), undefined]) {
    const candidate = { ...v, body: { ...v.body, gateway_fingerprint } };
    assert.equal(capabilityConfiguredFor(configured, candidate), false);
    assert.equal(capabilityConfigurationIssue(configured, candidate), "CAPABILITY_GATEWAY_CHANGED");
  }
  const absentBase: Identity = { DEMO_MODE: false };
  const emptyFingerprint = verified(absentBase);
  assert.equal(capabilityConfiguredFor(absentBase, emptyFingerprint), true);
  assert.equal(capabilityConfiguredFor({ DEMO_MODE: false, AI_BASE_URL: "" }, emptyFingerprint), true);
  assert.equal(capabilityConfiguredFor(absentBase, v), false);
});

test("both data modes reject the opposite mode and a missing data mode", () => {
  for (const DEMO_MODE of [false, true]) {
    const c = { ...configured, DEMO_MODE };
    const v = verified(c);
    assert.equal(capabilityConfiguredFor(c, v), true);
    for (const data_mode of [DEMO_MODE ? "configured_services" : "simulated", undefined]) {
      const candidate = { ...v, body: { ...v.body, data_mode } };
      assert.equal(capabilityConfiguredFor(c, candidate), false);
      assert.equal(capabilityConfigurationIssue(c, candidate), "CAPABILITY_DATA_MODE_CHANGED");
    }
  }
});

test("missing or unready records fail closed while a ready revoked record reports revocation", () => {
  for (const candidate of [undefined, null, {}, { ...verified(configured), ready: false }]) {
    assert.equal(capabilityConfiguredFor(configured, candidate), false);
    assert.equal(capabilityConfigurationIssue(configured, candidate), "CAPABILITY_NOT_VERIFIED");
  }
  const revoked = { ...verified(configured), revoked: true };
  assert.equal(capabilityConfiguredFor(configured, revoked), false);
  assert.equal(capabilityConfigurationIssue(configured, revoked), "CAPABILITY_REVOKED");
});

test("legacy missing bodies fail closed with deterministic issue precedence", () => {
  for (const body of [undefined, null, {}]) {
    const candidate = { ready: true, revoked: false, body };
    assert.equal(capabilityConfiguredFor(configured, candidate), false);
    assert.equal(capabilityConfigurationIssue(configured, candidate), "CAPABILITY_DATA_MODE_CHANGED");
  }
  // Baseline-214 can throw for a ready record without body. This safety
  // boundary deliberately does not assert exception-equivalence with that gate.
  const broken = { ready: false, revoked: true, body: {} };
  assert.equal(capabilityConfigurationIssue(configured, broken), "CAPABILITY_NOT_VERIFIED");
  assert.equal(capabilityConfigurationIssue(configured, { ...broken, ready: true }), "CAPABILITY_REVOKED");
  assert.equal(capabilityConfigurationIssue(configured, { ...broken, ready: true, revoked: false }), "CAPABILITY_DATA_MODE_CHANGED");
  assert.equal(
    capabilityConfigurationIssue(configured, {
      ready: true,
      revoked: false,
      body: { data_mode: "configured_services" },
    }),
    "CAPABILITY_GATEWAY_CHANGED",
  );
});

test("configured gateway identity hashes raw URL bytes including port path and query differences", () => {
  const urls = [
    "https://gateway.example.invalid/v1",
    "https://gateway.example.invalid:443/v1",
    "https://gateway.example.invalid:8443/v1",
    "https://gateway.example.invalid/v1/",
    "https://gateway.example.invalid/v2",
    "https://gateway.example.invalid/v1?region=a",
    "https://gateway.example.invalid/v1?region=b",
    "https://gateway.example.invalid/v1?a=1&b=2",
    "https://gateway.example.invalid/v1?b=2&a=1",
  ];
  assert.equal(new Set(urls.map(sha256)).size, urls.length);
  for (const raw of urls) {
    const source = { DEMO_MODE: false, AI_BASE_URL: raw };
    const v = verified(source);
    for (const otherRaw of urls) {
      const c = { DEMO_MODE: false, AI_BASE_URL: otherRaw };
      assert.equal(capabilityConfiguredFor(c, v), raw === otherRaw);
      assert.equal(
        capabilityConfigurationIssue(c, v),
        raw === otherRaw ? null : "CAPABILITY_GATEWAY_CHANGED",
      );
    }
  }
});

test("frozen inputs remain unchanged on both successful and rejected configuration checks", () => {
  const c = Object.freeze({ ...configured });
  const valid = verified(c);
  const accepted = Object.freeze({ ...valid, body: Object.freeze({ ...valid.body }) });
  const rejected = Object.freeze({
    ...valid,
    body: Object.freeze({ ...valid.body, gateway_fingerprint: sha256("other-gateway") }),
  });
  for (const [candidate, expectedIssue] of [
    [accepted, null],
    [rejected, "CAPABILITY_GATEWAY_CHANGED"],
  ] as const) {
    const before = JSON.stringify({ c, candidate });
    assert.equal(capabilityConfigurationIssue(c, candidate), expectedIssue);
    assert.equal(capabilityConfiguredFor(c, candidate), expectedIssue === null);
    assert.equal(JSON.stringify({ c, candidate }), before);
    assert.ok(Object.isFrozen(c) && Object.isFrozen(candidate) && Object.isFrozen(candidate.body));
  }
});

test("the gate reads only configuration identity and returns no gateway or secret values", () => {
  const c = {
    ...configured,
    get AI_API_KEY(): never { throw new Error("must not read a provider credential"); },
    get AI_VERIFIED(): never { throw new Error("must not gate upstream verification here"); },
    get MODEL_CONNECTION_RESOLVER(): never { throw new Error("must not probe upstream availability"); },
  };
  const v = verified(configured);
  Object.defineProperty(v, "professional_qualification", {
    get() { throw new Error("must not inspect professional qualification"); },
  });
  assert.equal(capabilityConfiguredFor(c, v), true);
  assert.equal(capabilityConfigurationIssue(c, v), null);

  // Deliberately synthetic secret-bearing URL; no real credentials are used.
  const marker = "synthetic-secret-marker-215";
  const rawGateway = `https://fixture-user:${marker}@gateway.example.invalid:8443/v1?token=${marker}`;
  const privateIdentity = { DEMO_MODE: false, AI_BASE_URL: rawGateway };
  const privateRecord = verified(privateIdentity);
  assert.match(privateRecord.body.gateway_fingerprint, /^[a-f0-9]{64}$/);
  assert.equal(privateRecord.body.gateway_fingerprint, sha256(rawGateway));
  const output = JSON.stringify({
    fingerprint: privateRecord.body.gateway_fingerprint,
    accepted: capabilityConfiguredFor(privateIdentity, privateRecord),
    issue: capabilityConfigurationIssue(privateIdentity, privateRecord),
    changed: capabilityConfigurationIssue(configured, privateRecord),
  });
  assert.ok(!output.includes(marker));
  assert.ok(!output.includes(rawGateway));
  assert.equal(capabilityConfigurationIssue(configured, privateRecord), "CAPABILITY_GATEWAY_CHANGED");
});
