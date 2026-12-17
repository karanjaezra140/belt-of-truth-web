// npm run demo: the whole shop with sample items and simulated M-Pesa.
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import "./copy-pdf-files.mjs";

const next = createRequire(import.meta.url).resolve("next/dist/bin/next");
spawn(process.execPath, [next, "dev", ...process.argv.slice(2)], {
  stdio: "inherit",
  env: { ...process.env, DEMO_MODE: "1" },
}).on("exit", (code) => process.exit(code ?? 0));
