import { describe, expect, it } from "vitest";
import { demoGameplayPlan } from "./plans";
import {
  planInstall,
  planRevoke,
  planRotate,
  sessionLifecycleHonesty,
} from "./sessionLifecycle";
import type { LimitedPermissionPlan } from "./types";

function planWithKey(key: string): LimitedPermissionPlan {
  return { ...demoGameplayPlan(), publicKey: key };
}

describe("sessionLifecycle", () => {
  it("installs from none; idles when already installed", () => {
    const ok = planInstall({
      account: "alice",
      plan: demoGameplayPlan(),
      phase: "none",
    });
    expect(ok.ok).toBe(true);
    if (ok.ok) {
      expect(ok.next.step).toBe("install");
      if (ok.next.step === "install") {
        expect(ok.next.actions[0].name).toBe("updateauth");
        expect(ok.next.executed).toBe(false);
      }
    }

    const idle = planInstall({
      account: "alice",
      plan: demoGameplayPlan(),
      phase: "installed",
    });
    expect(idle.ok).toBe(true);
    if (idle.ok) expect(idle.next.step).toBe("idle");
  });

  it("refuses rotate with same key; rotates unlink then install", () => {
    const same = planRotate({
      account: "alice",
      oldPlan: planWithKey("PUB_K1_OLD"),
      newPlan: planWithKey("PUB_K1_OLD"),
      phase: "compromised",
    });
    expect(same.ok).toBe(false);

    const rot = planRotate({
      account: "alice",
      oldPlan: planWithKey("PUB_K1_OLD"),
      newPlan: planWithKey("PUB_K1_NEW"),
      phase: "compromised",
    });
    expect(rot.ok).toBe(true);
    if (rot.ok && rot.next.step === "rotate") {
      const names = rot.next.actions.map((a) => a.name);
      expect(names[0]).toBe("unlinkauth");
      expect(names.includes("deleteauth")).toBe(true);
      expect(names.includes("updateauth")).toBe(true);
      expect(names[names.length - 1]).toBe("linkauth");
    }
  });

  it("revokes only when installed or compromised", () => {
    const rev = planRevoke({
      account: "alice",
      plan: demoGameplayPlan(),
      phase: "installed",
    });
    expect(rev.ok).toBe(true);
    if (rev.ok && rev.next.step === "revoke") {
      expect(rev.next.actions.map((a) => a.name).includes("deleteauth")).toBe(
        true
      );
    }
    expect(sessionLifecycleHonesty().unlinkBeforeDelete).toBe(true);
  });
});
