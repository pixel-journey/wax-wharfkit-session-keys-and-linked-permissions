# Submit a limited session permission

> **Trust:** `educational-reference`. Builders do not broadcast and do not create keypairs.

A **session key** here means a **custom permission** under `active`, with **`linkauth`** only to the contract actions the dApp needs — not WharfKit login cookies alone.

| Step | Action |
| --- | --- |
| 1 | Generate a **new** keypair offline / in the wallet (never reuse owner) |
| 2 | `updateauth` — create `account@gameplay` (or similar) with that **public** key |
| 3 | `linkauth` — once per `contract::action` |
| Revoke | `unlinkauth` each link → `deleteauth` |

## Refused in `buildValidatedInstall`

| Plan | Result |
| --- | --- |
| Permission name `owner` or `active` | **Refused** |
| Link `eosio::updateauth` (or delete/link/unlink) | **Refused** |
| Link `eosio.token::transfer` | **Refused** in this lab (too broad for a disposable key) |
| Empty linked actions | **Refused** |

`executed` is always **false** until the host calls `session.transact` after the user confirms each fee/auth action (see offline queue sign gate).

## Host submit

```ts
import { buildValidatedInstall, buildValidatedRevoke } from "../src/validatedAuth";
import { demoGameplayPlan } from "../src/plans";

const plan = demoGameplayPlan();
// Replace plan.publicKey with a real PUB_K1_ / EOS key the user controls.

const install = buildValidatedInstall({ account: "alice.wam", plan });
if (!install.ok) throw new Error(install.reason);
// Show install.warnings in the UI.
await session.transact({ actions: install.actions });

// Later, if the key may be compromised:
const revoke = buildValidatedRevoke({ account: "alice.wam", plan });
if (!revoke.ok) throw new Error(revoke.reason);
await session.transact({ actions: revoke.actions });
```

Companion shapes: [wax-permission-visualizer-and-editor](https://github.com/pixel-journey/wax-permission-visualizer-and-editor) (`UPDATEAUTH-SUBMIT`, `DELETEAUTH-SUBMIT`, `LINKAUTH`).

## What this page will not claim

- That the demo `PUB_K1_EXAMPLE_…` key is safe on mainnet (it is not).
- Live `get_account` verification (host should preflight).
- A broadcast from this repository.

Official: [WAX permissions](https://docs.wax.io/build/core-concepts/permissions) · [WharfKit](https://wharfkit.com/).
