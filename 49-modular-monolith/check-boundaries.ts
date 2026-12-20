/**
 * モジュール境界検査。
 * 他モジュールの internal.ts を import している箇所を検出して落とす。
 * 「境界は規約ではなく機械的検査で守る」ことを実装で示すためのスクリプト。
 *
 * 実行: mise exec -- npx ts-node 49-modular-monolith/check-boundaries.ts
 */
import * as fs from "fs";
import * as path from "path";
import * as ts from "typescript";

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

export function extractModuleSpecifiers(
  filePath: string,
  source: string,
): string[] {
  const sf = ts.createSourceFile(
    filePath,
    source,
    ts.ScriptTarget.Latest,
    true,
  );
  const specifiers: string[] = [];

  const visit = (node: ts.Node): void => {
    if (
      ts.isImportDeclaration(node) &&
      ts.isStringLiteral(node.moduleSpecifier)
    ) {
      specifiers.push(node.moduleSpecifier.text);
    } else if (
      ts.isExportDeclaration(node) &&
      node.moduleSpecifier &&
      ts.isStringLiteral(node.moduleSpecifier)
    ) {
      specifiers.push(node.moduleSpecifier.text);
    } else if (
      ts.isImportEqualsDeclaration(node) &&
      ts.isExternalModuleReference(node.moduleReference) &&
      ts.isStringLiteral(node.moduleReference.expression)
    ) {
      specifiers.push(node.moduleReference.expression.text);
    } else if (
      ts.isCallExpression(node) &&
      node.arguments.length >= 1 &&
      ts.isStringLiteralLike(node.arguments[0]) &&
      (node.expression.kind === ts.SyntaxKind.ImportKeyword ||
        (ts.isIdentifier(node.expression) &&
          node.expression.text === "require"))
    ) {
      specifiers.push(node.arguments[0].text);
    }
    ts.forEachChild(node, visit);
  };

  visit(sf);
  return specifiers;
}

export function checkSourceBoundaries(
  relPath: string,
  source: string,
): string[] {
  const ownerModule = modules.find((m) => relPath.startsWith(m + path.sep));
  const fullPath = path.join(root, relPath);
  const violations: string[] = [];

  for (const spec of extractModuleSpecifiers(fullPath, source)) {
    if (!spec.startsWith(".")) continue;
    const resolved = path.normalize(path.join(path.dirname(fullPath), spec));
    const targetRel = path.relative(root, resolved);
    const normalizedTarget = targetRel.replace(/\.(?:[cm]?ts|tsx|[cm]?js)$/, "");
    const targetModule = modules.find(
      (m) =>
        normalizedTarget === m || normalizedTarget.startsWith(m + path.sep),
    );
    if (!targetModule || targetModule === ownerModule) continue;
    // 他モジュールへは公開API（モジュール直下の index）経由のみ許可
    const isPublicApi =
      normalizedTarget === targetModule ||
      normalizedTarget === path.join(targetModule, "index");
    if (!isPublicApi) {
      violations.push(
        `${relPath}: 他モジュール ${targetModule} の内部を import しています (${spec})`,
      );
    }
  }

  return violations;
}

function main(): void {
  const violations: string[] = [];
  for (const file of collectTsFiles(root)) {
    if (file === __filename) continue;
    const rel = path.relative(root, file);
    const source = fs.readFileSync(file, "utf8");
    violations.push(...checkSourceBoundaries(rel, source));
  }

  if (violations.length > 0) {
    console.error("境界違反を検出しました:");
    for (const v of violations) console.error(`  - ${v}`);
    process.exit(1);
  }
  console.log("境界違反なし: 全モジュールが公開API経由でのみ参照しています");
}

if (require.main === module) {
  main();
}
