# Working in this repository

- Run `npm run check` before you finish.
- The only runtime dependency is `yaml`. Do not add another without asking.
- Ownership uses exact fractions (`src/core/fraction.ts`). Never use floating point for a share.
- `src/core` must run in a browser: no `node:` imports. It never uses the network.
- Only `src/cli/cloud.ts` talks to seed.vc.
- `action/index.mjs` is built from `src/action`. Run `npm run action` after changing either `src/action` or `src/core`, and commit the result.
- If you change what a valid file is, change `src/core/validate.ts`, `spec/0.1/seed.schema.json`, `spec/0.1/README.md` and `test/conformance.json` together. Then run `python3 test/schema_agrees.py`.
- If you change the sums, run `node test/simulation-cases.mjs | python3 test/simulation.py`.
- Write "seed.vc", never "Seed" on its own. Plain English, short sentences. Say what is wrong, where, and how to fix it.
- Never say or suggest that an investment is good, safe or likely to succeed.
