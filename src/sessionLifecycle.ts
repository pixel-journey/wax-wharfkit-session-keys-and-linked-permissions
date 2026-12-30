/**
 * Educational lifecycle for limited session permissions.
 * Does not generate keys. Does not broadcast.
 */

import type { ChainAction } from "./authActions";
import {
  buildValidatedInstall,
  buildValidatedRevoke,
  ownerKeyStaysOffline,
} from "./validatedAuth";
import type { LimitedPermissionPlan } from "./types";

export type SessionPhase = "none" | "installed" | "compromised" | "revoked";

export type LifecycleNext =
  | { step: "install"; actions: ChainAction[]; warnings: string[]; executed: false }
  | { step: "rotate"; actions: ChainAction[]; warnings: string[]; executed: false }
  | { step: "revoke"; actions: ChainAction[]; warnings: string[]; executed: false }
  | { step: "idle"; reason: string; executed: false }
  | { step: "blocked"; reason: string; executed: false };

export function planInstall(input: {
  account: string;
  plan: LimitedPermissionPlan;
  phase: SessionPhase;
}): { ok: false; reason: string } | { ok: true; next: LifecycleNext } {
  if (input.phase === "installed") {
    return {
      ok: true,
      next: {
        step: "idle",
        reason: "permission already marked installed — rotate or revoke instead",
        executed: false,
      },
    };
  }
  const built = buildValidatedInstall(input);
  if (!built.ok) return { ok: false, reason: built.reason };
  return {
    ok: true,
    next: {
      step: "install",
      actions: built.actions,
      warnings: built.warnings,
      executed: false,
    },
  };
}

/**
 * Rotate = revoke old links/permission then install a new plan (new public key).
 * Host must use a freshly generated key; this lab never creates key material.
 */
export function planRotate(input: {
  account: string;
  oldPlan: LimitedPermissionPlan;
  newPlan: LimitedPermissionPlan;
  phase: SessionPhase;
}): { ok: false; reason: string } | { ok: true; next: LifecycleNext } {
  if (input.phase !== "installed" && input.phase !== "compromised") {
    return {
      ok: false,
      reason: "rotate requires an installed or compromised session permission",
    };
  }
  if (input.oldPlan.publicKey === input.newPlan.publicKey) {
    return {
      ok: false,
      reason: "new plan must use a different public key than the old session key",
    };
  }
  const revoke = buildValidatedRevoke({
    account: input.account,
    plan: input.oldPlan,
  });
  if (!revoke.ok) return { ok: false, reason: revoke.reason };
  const install = buildValidatedInstall({
    account: input.account,
    plan: input.newPlan,
  });
  if (!install.ok) return { ok: false, reason: install.reason };

  return {
    ok: true,
    next: {
      step: "rotate",
      actions: [...revoke.actions, ...install.actions],
      warnings: [
        ...revoke.warnings,
        ...install.warnings,
        "confirm unlinkauth → deleteauth → updateauth → linkauth order before sign",
      ],
      executed: false,
    },
  };
}

export function planRevoke(input: {
  account: string;
  plan: LimitedPermissionPlan;
  phase: SessionPhase;
}): { ok: false; reason: string } | { ok: true; next: LifecycleNext } {
  if (input.phase === "revoked" || input.phase === "none") {
    return {
      ok: true,
      next: {
        step: "idle",
        reason: "nothing to revoke in this phase",
        executed: false,
      },
    };
  }
  const built = buildValidatedRevoke(input);
  if (!built.ok) return { ok: false, reason: built.reason };
  return {
    ok: true,
    next: {
      step: "revoke",
      actions: built.actions,
      warnings: built.warnings,
      executed: false,
    },
  };
}

export function sessionLifecycleHonesty(): {
  ownerKeyStaysOffline: true;
  unlinkBeforeDelete: true;
} {
  return {
    ownerKeyStaysOffline: ownerKeyStaysOffline(),
    unlinkBeforeDelete: true,
  };
}
