import { describe, expect, it } from "vitest";
import {
  buildValidatedInstall,
  buildValidatedRevoke,
  ownerKeyStaysOffline,
} from "./validatedAuth";
import { demoGameplayPlan } from "./plans";
import type { LimitedPermissionPlan } from "./types";

describe("validatedAuth", () => {
  it("installs gameplay plan and refuses dangerous links", () => {
    const ok = buildValidatedInstall({
      account: "alice.wam",
      plan: demoGameplayPlan(),
    });
    expect(ok.ok).toBe(true);
    if (ok.ok) {
      expect(ok.executed).toBe(false);
      expect(ok.actions[0]!.name).toBe("updateauth");
      expect(ok.actions.some((a) => a.name === "linkauth")).toBe(true);
    }

    const badName: LimitedPermissionPlan = {
      ...demoGameplayPlan(),
      permissionName: "active",
    };
    expect(buildValidatedInstall({ account: "alice.wam", plan: badName }).ok).toBe(false);

    const withTransfer: LimitedPermissionPlan = {
      ...demoGameplayPlan(),
      linkedActions: [{ contract: "eosio.token", action: "transfer" }],
    };
    expect(buildValidatedInstall({ account: "alice.wam", plan: withTransfer }).ok).toBe(false);

    const withUpdate: LimitedPermissionPlan = {
      ...demoGameplayPlan(),
      linkedActions: [{ contract: "eosio", action: "updateauth" }],
    };
    expect(buildValidatedInstall({ account: "alice.wam", plan: withUpdate }).ok).toBe(false);

    const revoke = buildValidatedRevoke({
      account: "alice.wam",
      plan: demoGameplayPlan(),
    });
    expect(revoke.ok).toBe(true);
    if (revoke.ok) {
      expect(revoke.actions[revoke.actions.length - 1]!.name).toBe("deleteauth");
    }

    expect(ownerKeyStaysOffline()).toBe(true);
  });
});
