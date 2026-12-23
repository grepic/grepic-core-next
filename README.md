# Grepic Core for Next.js

*Next.js adaptér frameworku Grepic Universal Business Framework. **Zatím není postavený**: tento repozitář obsahuje
sdílený kontrakt (spec) a jeho TypeScript knihovnu. Stav je v [STATUS.md](STATUS.md).*

This repository will hold the Next.js (App Router, TypeScript) adapter of the Grepic Universal Business Framework.
The WordPress adapter and the source of truth for the contract live in grepic-core-wp.

**Status: contract only. No Next.js app, components or headless content connection is implemented yet
(phase 4 of the roadmap).**

## What is here

| Path | What it is |
|---|---|
| `spec/` | Synced copy of the platform-neutral contract: JSON Schemas v1, module definitions, component contracts, design presets, industry profiles, fictional demo content, open fonts (SIL OFL) and token fixtures. Do not edit here; `spec/SOURCE_COMMIT` names the commit it was synced from. |
| `packages/spec` | `@grepic/spec`: TypeScript port of the design preset resolver, token compiler and contrast checks. Tests prove it produces exactly the same CSS variables as the PHP reference compiler for all 12 presets. |
| `docs/ADAPTER-CONTRACT.md` | What the Next.js adapter has to implement. |

```bash
npm ci
npm test          # node --test, Node.js 22.18 or newer (runs TypeScript directly)
npm run typecheck
```
