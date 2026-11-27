// Black Friday Radar — the entry program (Node 22, standard library only).
//
// The site is the app/ folder next to this file: plain static files a browser
// opens at app/index.html (ES modules and CSS, no build step), its 36 deals held
// in its own data.js. Nothing the site runs, styles or shows loads over the
// network; each deal only links out to its store.
//
// This program hands the site in: it copies app/ and screenshots/ from beside
// this file to /output and writes /output/dossier.json with the vendored make.fun
// library — the summary the judge reads (the screenshots, the first load's files
// and bytes, and the source). vendor/makefun-frontend.ts stays exactly as the kit
// shipped it: the scorer requires dossier.json to be byte for byte what its own
// copy of the library writes.
//
// The program is deterministic: it copies files and writes the dossier, and it
// reads nothing that changes between runs, so two runs write identical bytes.
//
// Serve the site locally with `node serve.ts`, then open http://localhost:8080.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Start from a clean output directory so a stale file from an earlier run can
// never survive into the entry; that keeps the two grader runs identical.
// Only the directory's CONTENTS are removed, never the directory itself: the
// grader mounts /output writable under a read-only parent, so removing /output
// itself fails (that was the run_completes exit 1 on the first submission).
mkdirSync(out, { recursive: true });
for (const entry of readdirSync(out)) rmSync(join(out, entry), { recursive: true, force: true });
cpSync(join(here, 'app'), join(out, 'app'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's caps: at most 4 screenshots and none over 256 KiB; at most 993
// files and directories in app/ and 16 MiB of app files in all. The dossier text
// is capped at 160 KiB; anything over that is left out of the text, never of the
// site itself.
writeFileSync(
  join(out, 'dossier.json'),
  buildDossier(out, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    app_max_files: 993,
    app_max_bytes: 16777216,
  }),
);
