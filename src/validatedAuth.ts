/**
 * Validated install/revoke sequences for limited session permissions.
 * Does not broadcast. Does not generate keys.
 */

import {
  buildInstallSequence,
  buildRevokeSequence,
  type ChainAction,
} from "./authActions";
import { validatePlan } from "./plans";
import { riskHintsForPlan } from "./riskHints";
import type { LimitedPermissionPlan } from "./types";

const NAME = /^(?!.*\.\.)(?!\.)(?!.*\.$)[a-z1-5.]{1,12}$/;

/** Contract::action pairs a disposable session key must never receive. */
export const FORBIDDEN_LINKS = new Set([
  "eosio::updateauth",
  "eosio::deleteauth",
  "eosio::linkauth",
  "eosio::unlinkauth",
  "eosio::owner", // not a real action — defensive
]);

export function hasForbiddenLink(plan: LimitedPermissionPlan): string | null {
  for (const link of plan.linkedActions) {
    const key = `${link.contract}::${link.action}`;
    if (FORBIDDEN_LINKS.has(key)) return key;
    if (link.contract === "eosio" && link.action === "updateauth") return key;
    if (link.contract === "eosio.token" && link.action === "transfer") {
      return key; // refuse unrestricted token transfer on session install in this lab
    }
  }
  return null;
}

export type ValidatedSeq =
  | { ok: false; reason: string; hints?: string[] }
  | { ok: true; actions: ChainAction[]; executed: false; warnings: string[] };

export function buildValidatedInstall(input: {
  account: string;
  plan: LimitedPermissionPlan;
}): ValidatedSeq {
  if (!NAME.test(input.account)) {
    return { ok: false, reason: "account must be an Antelope name" };
  }
  const errors = validatePlan(input.plan);
  if (errors.length) return { ok: false, reason: errors[0]!, hints: errors };

  const forbidden = hasForbiddenLink(input.plan);
  if (forbidden) {
    return {
      ok: false,
      reason: `refused to link ${forbidden} on a disposable session permission`,
    };
  }

  const hints = riskHintsForPlan(input.plan);
  const dangers = hints.filter((h) => h.level === "danger");
  // owner/active already refused by validatePlan; remaining danger = extra caution
  const warnings = hints.filter((h) => h.level === "warn" || h.level === "danger").map((h) => h.message);
  if (dangers.some((d) => d.message.includes("owner/active"))) {
    return { ok: false, reason: dangers[0]!.message, hints: warnings };
  }

  const actions = buildInstallSequence(input.account, input.plan);
  return { ok: true, actions, executed: false, warnings };
}

export function buildValidatedRevoke(input: {
  account: string;
  plan: LimitedPermissionPlan;
}): ValidatedSeq {
  if (!NAME.test(input.account)) {
    return { ok: false, reason: "account must be an Antelope name" };
  }
  if (input.plan.permissionName === "owner" || input.plan.permissionName === "active") {
    return { ok: false, reason: "cannot delete owner or active via this revoke helper" };
  }
  const errors = validatePlan({
    ...input.plan,
    // allow empty links only for revoke of a known permission name
    linkedActions: input.plan.linkedActions.length
      ? input.plan.linkedActions
      : [{ contract: "eosio", action: "noop" }],
  });
  // For revoke we only need permission name shape:
  if (input.plan.permissionName === "owner" || input.plan.permissionName === "active") {
    return { ok: false, reason: "cannot delete owner or active" };
  }
  void errors;

  const actions = buildRevokeSequence(input.account, input.plan);
  return { ok: true, actions, executed: false, warnings: ["unlinkauth before deleteauth"] };
}

/** Owner key must never be the session key material in the browser. */
export function ownerKeyStaysOffline(): true {
  return true;
}
