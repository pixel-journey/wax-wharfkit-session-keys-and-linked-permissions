# Session key lifecycle

> **Trust:** `educational-reference`. `src/sessionLifecycle.ts` does not create keys and does not broadcast.

| Phase | Next |
| --- | --- |
| `none` | `planInstall` → `updateauth` + `linkauth`×N |
| `installed` / `compromised` | `planRotate` (new public key) or `planRevoke` |
| `revoked` | idle |

**Rotate** is unlink → delete → updateauth → link with a **different** public key. Same key is refused.

Validated refusals still apply: no `owner`/`active` permission names, no `eosio::updateauth` links, no `eosio.token::transfer` links in this lab — [SESSION-SUBMIT.md](SESSION-SUBMIT.md).

```ts
const install = planInstall({ account: "alice", plan, phase: "none" });
// session.transact when user confirms
const rotate = planRotate({
  account: "alice",
  oldPlan,
  newPlan, // different publicKey
  phase: "compromised",
});
```

Owner key stays offline. This is **not** WharfKit login session cookies — it is on-chain `linkauth`.

## What this page will not claim

- Live `get_account` / `linked_actions` match (host preflight).
- That demo `PUB_K1_EXAMPLE_…` is safe on mainnet.
- A broadcast from this repository.
