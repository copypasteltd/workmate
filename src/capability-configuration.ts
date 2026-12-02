import { createHash } from "node:crypto";
import type { Config } from "./config.js";

type ConfigurationIdentity = Pick<Config, "DEMO_MODE" | "AI_BASE_URL">;
/** The existing catalog configuration gate, not a live upstream or professional qualification probe. */
export function capabilityConfigurationIssue(c: ConfigurationIdentity, capability: any): string | null {
  if (!capability?.ready) return "CAPABILITY_NOT_VERIFIED";
  if (capability.revoked) return "CAPABILITY_REVOKED";
  if (capability.body?.data_mode !== (c.DEMO_MODE ? "simulated" : "configured_services")) return "CAPABILITY_DATA_MODE_CHANGED";
  const gateway = createHash("sha256").update(c.DEMO_MODE ? "synthetic-local-gateway-v1" : (c.AI_BASE_URL ?? "")).digest("hex");
  if (capability.body?.gateway_fingerprint !== gateway) return "CAPABILITY_GATEWAY_CHANGED";
  return null;
}
export function capabilityConfiguredFor(c: ConfigurationIdentity, capability: any): boolean {
  return capabilityConfigurationIssue(c, capability) === null;
}
