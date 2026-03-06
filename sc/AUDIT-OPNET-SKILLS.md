# OPNet Skills Compliance Audit — `sc/` Project

**Audit date:** 2026-03-05  
**Methodology:** opnet-skills (SKILL.md, setup-guidelines, contracts-guidelines, TypeScript Law), OPNet Instructor MCP (opnet-bob): incident query, opnet_audit sections (Critical Runtime Vulnerability Patterns, OPNet-Specific Attack Surface, Serialization Audit).

---

## DISCLAIMER (MANDATORY)

**IMPORTANT DISCLAIMER:** This audit is AI-assisted and may contain errors, false positives, or miss critical vulnerabilities. This is **NOT** a substitute for a professional security audit by experienced human auditors. Do **NOT** deploy to production based solely on this review. Always engage professional auditors for contracts handling real value.

---

## Executive Summary

The `sc/` project (ZapIn contract + deploy script) was checked against opnet-skills rules and the OPNet MCP audit methodology. **No critical or high-severity rule violations were found.** Previous fixes (event `BytesWriter` size, u256 creation, bigint for sats) are in place. One minor wording fix is suggested below.

---

## 1. Critical Runtime Vulnerability Patterns (CRV) — PASS

| ID   | Pattern                          | Status | Notes |
|------|----------------------------------|--------|--------|
| CRV-01 | Serialization format consistency | OK     | Calldata read order matches `@method`; `GetReservesResult` read order matches pool return (reserve0, reserve1, blockTimestampLast); event writes 3× u256, buffer size 3×32. |
| CRV-02 | Signed/unsigned confusion        | OK     | No generic integer serialization in contract code. |
| CRV-03 | sizeof&lt;T&gt; as bits          | OK     | No `sizeof<T>()` switch in code. |
| CRV-04 | Integer underflow in math        | OK     | `calculateZapInSwapAmount` uses SafeMath; `sqrtPart >= reserveIn2B` by construction (positive root formula). |
| CRV-05 | Deletion marker size             | N/A    | No custom storage deletion. |
| CRV-06 | Cache coherence in storage       | N/A    | No custom Stored* setters. |
| CRV-07 | Integer truncation in generic    | OK     | No generic toValue/deserialization. |
| CRV-08 | Index out of bounds              | OK     | No unsafe array index use found. |
| CRV-09 | Off-by-one bounds                | OK     | Deadline: `deadline < Blockchain.block.number` → reject when block ≥ deadline. Correct. |
| CRV-10 | Pointer collision                | N/A    | No custom pointer encoding. |
| CRV-11 | setOffset bounds                 | N/A    | No custom setOffset. |

---

## 2. OPNet-Specific Attack Surface (ATK) — PASS

| ID    | Attack / rule                    | Status | Notes |
|-------|-----------------------------------|--------|--------|
| ATK-01 | Constructor trap                 | OK     | Constructor only calls `super()`. No logic in constructor. |
| ATK-02 | Partial revert / BTC irreversibility | OK  | No BTC received by ZapIn; only token transfers and pool calls. |
| ATK-03 | Transaction pinning (CSV)         | N/A    | ZapIn does not send BTC; CSV is pool’s responsibility. |
| ATK-04 | tx.origin phishing                | OK     | Uses `Blockchain.tx.sender` (caller). |
| ATK-05 | approve() race                   | OK     | Uses TransferHelper only; no approve(). |
| ATK-06 | Dual address confusion            | OK     | No `Address.fromString` in contract. |
| ATK-07 | AssemblyScript Map                | OK     | No built-in Map; uses btc-runtime helpers. |
| ATK-08 | Floating point                    | OK     | No f32/f64; u256 + SafeMath only. |
| ATK-09 | Blockchain.log() in production    | OK     | No `Blockchain.log()` calls. |
| ATK-11 | Price / reserve manipulation      | OK     | Reserves read once per call via `PoolHelper.getReserves(poolAddress)`; no stale cache. |
| ATK-13 | Rounding direction               | OK     | SafeMath.div truncates; swap output rounds down (protocol favor). |
| ATK-18 | Stale storage after external call| OK     | No ZapIn storage updated after external calls; single zap flow. |

---

## 3. Smart Contract Checklist (opnet-skills) — PASS

- **Arithmetic:** All u256 operations use SafeMath (ZapIn + utils).
- **Loops:** No `while` loops; no unbounded iteration.
- **Reentrancy / effects:** No ZapIn-owned storage updated after external calls; minLiquidity check and emit after pool operations.
- **Access control:** Uses `Blockchain.tx.sender` for caller.
- **Block number:** Deadline uses `Blockchain.block.number`.
- **Constructor:** Only `super()`; no logic.
- **approve():** Not used.
- **Buffer:** Uint8Array only (e.g. `new Uint8Array(0)` for swap data).
- **Event size:** ZapInExecutedEvent 3× u256 = 96 bytes &lt; 352 (MAX_EVENT_DATA_SIZE).
- **BytesWriter sizes:** Return value 1× u256 (32 bytes); event 3× u256 (96 bytes). Correct.
- **u256 creation:** `u256.fromU32()` / `u256.Zero` in utils and ZapIn; no `new u256()`.

---

## 4. Serialization Audit — PASS

- **ZapIn calldata:** readAddress, readU256, readU256, readBoolean, readAddress, readU64 — matches `@method` and ABI.
- **GetReservesResult:** readU256, readU256, readU64 — matches typical getReserves return layout.
- **PoolHelper swap:** writeSelector, writeU256×2, writeAddress, writeBytesWithLength — size matches (selector + 2×U256 + address + U32 length + data.length).
- **ZapInExecutedEvent:** 3× writeU256; buffer length 3× U256_BYTE_LENGTH. Consistent.

---

## 5. Deploy Script (TypeScript / Transaction Rules) — PASS

- **TransactionFactory:** Used for deployment; no raw PSBT.
- **Backend pattern:** `signer: wallet.keypair`, `mldsaSigner: wallet.mldsaKeypair`.
- **Satoshi amounts:** `totalSats` uses `0n` and bigint reduce.
- **Libraries:** `@btc-vision/bitcoin`, `@btc-vision/transaction`, `opnet`; no forbidden use.
- **Provider:** `JSONRpcProvider({ url, network })` object form.

---

## 6. Recent Incidents (MCP opnet_incident_query) — Relevance

- **Event size (INC-mmbacn58):** ZapInExecutedEvent &lt; 352 bytes — OK.
- **Constructor / storage (INC-mmaxx6ek):** No storage or instantiate in constructor — OK.
- **Address / toHex (INC-mmb5zpy6):** No Address.fromString or toHex in contract — N/A.
- **Deploy script:** Uses correct deployment and signing flow; no incident pattern matched.

---

## 7. Summary Table

| Category              | Result |
|-----------------------|--------|
| CRV patterns          | Pass   |
| ATK (OPNet-specific)   | Pass   |
| Contract checklist    | Pass   |
| Serialization         | Pass   |
| Deploy script         | Pass   |
| Incidents cross-check | No hits |

**Conclusion:** The `sc/` project complies with the checked opnet-skills rules and OPNet MCP audit guidance. No critical or high-severity issues.
