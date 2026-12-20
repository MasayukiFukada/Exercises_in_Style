/**
 * モジュール境界検査。
 * 他モジュールの internal.ts を import している箇所を検出して落とす。
 * 「境界は規約ではなく機械的検査で守る」ことを実装で示すためのスクリプト。
 *
 * 実行: npx ts-node 49-modular-monolith/check-boundaries.ts
 */
import * as fs from "fs";
import * as path from "path";

const root = __dirname;
const modules = ["catalog", "cart", "checkout"];

function collectTsFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...collectTsFiles(full));
    else if (entry.name.endsWith(".ts")) out.push(full);
  }
  return out;
}

const violations: string[] = [];
for (const file of collectTsFiles(root)) {
  if (file === __filename) continue;
  const rel = path.relative(root, file);
  const ownerModule = modules.find((m) => rel.startsWith(m + path.sep));
  const source = fs.readFileSync(file, "utf8");
  const importPattern = /from\s+["']([^"']+)["']/g;
  let match: RegExpExecArray | null;
  while ((match = importPattern.exec(source)) !== null) {
    const spec = match[1];
    if (!spec.startsWith(".")) continue;
    const resolved = path.normalize(path.join(path.dirname(file), spec));
    const targetRel = path.relative(root, resolved);
    const targetModule = modules.find(
      (m) => targetRel === m || targetRel.startsWith(m + path.sep),
    );
    if (!targetModule || targetModule === ownerModule) continue;
    // 他モジュールへは公開API（モジュール直下の index）経由のみ許可
    const isPublicApi = targetRel === targetModule || targetRel === path.join(targetModule, "index");
    if (!isPublicApi) {
      violations.push(`${rel}: 他モジュール ${targetModule} の内部を import しています (${spec})`);
    }
  }
}

if (violations.length > 0) {
  console.error("境界違反を検出しました:");
  for (const v of violations) console.error(`  - ${v}`);
  process.exit(1);
}
console.log("境界違反なし: 全モジュールが公開API経由でのみ参照しています");
