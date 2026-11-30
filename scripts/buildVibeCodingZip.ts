import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import JSZip from 'jszip';

const ROOT = process.cwd();
const COURSE_IMPORT_DIR = path.join(ROOT, 'DWC Temporary Course', 'course-import');
const MANIFEST_PATH = path.join(COURSE_IMPORT_DIR, 'course-manifest.json');
const OUTPUT_DIR = path.join(ROOT, 'src', 'server', 'assets');
const OUTPUT_ZIP = path.join(OUTPUT_DIR, 'vibe-coding-learner-resources.zip');

interface ManifestResource {
  path: string;
  sha256: string;
}

interface Manifest {
  resources: ManifestResource[];
}

async function main() {
  const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8')) as Manifest;
  if (!Array.isArray(manifest.resources) || manifest.resources.length !== 23) {
    throw new Error(`Expected 23 resources in manifest, found ${manifest.resources?.length}`);
  }

  const zip = new JSZip();

  for (const res of manifest.resources) {
    const absPath = path.join(COURSE_IMPORT_DIR, res.path);
    if (!fs.existsSync(absPath)) {
      throw new Error(`Missing resource file: ${absPath}`);
    }
    const buf = fs.readFileSync(absPath);
    const actualHash = crypto.createHash('sha256').update(buf).digest('hex');
    if (actualHash !== res.sha256) {
      throw new Error(`SHA-256 mismatch for ${res.path}: expected ${res.sha256}, got ${actualHash}`);
    }
    const entryName = res.path.replace(/^original\//, '');
    zip.file(entryName, buf, { compression: 'DEFLATE', compressionOptions: { level: 9 } });
  }

  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  const zipBuffer = await zip.generateAsync({ type: 'nodebuffer' });
  fs.writeFileSync(OUTPUT_ZIP, zipBuffer);
  console.log(`Built ${OUTPUT_ZIP} (${zipBuffer.length} bytes, ${manifest.resources.length} files verified).`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
