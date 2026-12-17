// Copies the PDF reader's support files to public/pdfjs, where the dashboard's
// book uploader loads them. Runs before every build, so versions always match.
import { cp, mkdir, rm } from "node:fs/promises";

const from = new URL("../node_modules/pdfjs-dist/", import.meta.url);
const to = new URL("../public/pdfjs/", import.meta.url);

await rm(to, { recursive: true, force: true });
await mkdir(to, { recursive: true });
await cp(new URL("build/pdf.worker.min.mjs", from), new URL("pdf.worker.min.mjs", to));
for (const folder of ["cmaps", "standard_fonts", "wasm"]) {
  await cp(new URL(`${folder}/`, from), new URL(`${folder}/`, to), { recursive: true });
}
