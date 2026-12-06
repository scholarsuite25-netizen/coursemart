import { readFileSync, existsSync, statSync } from 'node:fs';
import { dirname, resolve, join } from 'node:path';

const ROOT = process.argv[2] || '.';
const start = join(ROOT, 'api', 'index.ts');
if (!existsSync(start)) { console.error('missing entry', start); process.exit(2); }

const EXTS = ['.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs', '.json', '.css'];
const visited = new Set();
const queue = [start];
const problems = [];
const bare = []; // non-relative imports (node_modules - fine)

function read(p) { try { return readFileSync(p, 'utf8'); } catch { return null; } }

function specifiersOf(src) {
  const specs = [];
  // import type / import ... from '...' ; export ... from '...'
  const re = /(?:^|\n)\s*(?:import|export)\s+(?:type\s+)?(?:[\s\S]*?)\s+from\s+['"]([^'"]+)['"]/g;
  let m;
  while ((m = re.exec(src))) specs.push({ spec: m[1], typeOnly: /(?:^|\n)\s*(?:import|export)\s+type\s/.test(m[0]) });
  // side-effect imports: import '...'
  const re2 = /(?:^|\n)\s*import\s+['"]([^'"]+)['"]/g;
  while ((m = re2.exec(src))) specs.push({ spec: m[1], typeOnly: false });
  // dynamic import('...')
  const re3 = /import\(\s*['"]([^'"]+)['"]\s*\)/g;
  while ((m = re3.exec(src))) specs.push({ spec: m[1], typeOnly: false });
  return specs;
}

while (queue.length) {
  const file = queue.pop();
  if (visited.has(file)) continue;
  visited.add(file);
  const src = read(file);
  if (src === null) { problems.push({ file, spec: '(UNREADABLE FILE)', reason: 'missing' }); continue; }
  for (const { spec, typeOnly } of specifiersOf(src)) {
    if (!spec.startsWith('.')) { bare.push(spec); continue; }
    const target = resolve(dirname(file), spec);
    const ext = EXTS.find((e) => spec.endsWith(e));
    if (!ext) {
      if (!typeOnly) {
        problems.push({ file: file.replace(ROOT + '/', '').replace(ROOT + '\\', ''), spec, reason: 'runtime import without extension' });
      }
      // type-only: erased at runtime - safe, but still resolve to continue graph if file exists
      const cand = ['.ts', '.tsx'].map((e) => target + e).find((c) => existsSync(c));
      if (cand) queue.push(cand);
      continue;
    }
    if (existsSync(target) && statSync(target).isFile()) queue.push(target);
    else {
      const alt = EXTS.map((e) => target.slice(0, -ext.length) + e).find((c) => existsSync(c));
      if (alt) queue.push(alt);
      else problems.push({ file, spec, reason: 'resolves to nothing' });
    }
  }
}

console.log('server-graph files walked:', visited.size);
console.log('bare specifiers (node_modules):', [...new Set(bare)].length);
if (problems.length === 0) console.log('OK - no extensionless runtime imports in server graph');
else {
  console.log('PROBLEMS:', problems.length);
  for (const p of problems) console.log('  ', p.file, '->', p.spec, '(' + p.reason + ')');
  process.exitCode = 1;
}
