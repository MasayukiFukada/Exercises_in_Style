---
type: programming-style
title: "49. Modular Monolith (モジュラーモノリス)"
description: "デプロイ単位は単一プロセスのまま内部をドメイン単位のモジュールに分割し、公開API経由でのみ参照させ、境界を機械的検査で強制するスタイル。04. Monolith の対になる独自追加スタイル。"
resource: "../../49-modular-monolith/main.ts"
tags:
  - "exercises-in-style"
  - "programming-style"
  - "architecture"
  - "modular-monolith"
  - "ai-driven-development"
timestamp: "2026-12-20T18:15:00+09:00"
---

# 49. Modular Monolith (モジュラーモノリス)

> [!NOTE]
> **【独自追加スタイルとしての位置づけ】**
> 本スタイルは書籍の公式スタイルではなく、**04. Monolith（境界のない単一塊）の対**として追加した独自スタイルです。境界そのものが主題のため、単一 `main.ts` 慣習からは意図的に逸脱し、モジュールごとのフォルダ分割で実装しています。

---

## 制約 (Constraints)
1. **モジュール分割とデータ所有 (Module Boundaries & Data Ownership)**:
   - システムをドメイン単位のモジュール（`catalog` / `cart` / `checkout`）に分割し、各モジュールが自分のデータを所有する。他モジュールのデータを直接読み書きしない。
2. **公開APIは index.ts のみ (Public API Only)**:
   - 他モジュールは各モジュールの `index.ts`（公開API）経由でのみ触れる。内部実装（`internal.ts`）への直接 import は禁止。
3. **境界は機械的検査で守る (Enforced Boundaries)**:
   - `check-boundaries.ts` が他モジュールの内部 import を検出して落とす。境界は規約やレビューではなく、機械的な検査で強制する。
4. **単一デプロイ単位 (Single Deployment Unit)**:
   - プロセスもデプロイも1つ。マイクロサービスのようなネットワーク越し通信・分散トランザクションは持ち込まない。
5. **Composition Root**:
   - モジュールの組み立て（依存の注入）は `main.ts` だけが行う。

---

## コードの特徴・解説
- **モジュール構成**:
  - `catalog/`: 商品と在庫を所有。公開APIは `listProducts` / `getProduct` / `decrementStock`。公開APIの引数・戻り値ともに公開型 `ProductView` で閉じ（内部型 `ProductRecord` を露出させない）、`decrementStock` は全件事前検証（重複ID合算・正整数チェック含む）後のアトミック減算を行う。
  - `cart/`: カート明細を所有。商品情報は呼び出し側がスナップショットとして渡すため、catalog への依存を持たない。数量には正整数チェックを適用する。
  - `checkout/`: 割引計算と注文確定（空カートでのチェックアウトを拒否するガードを持つ）。cart と catalog の公開APIだけに依存する。
- **境界検査 (`check-boundaries.ts`)**:
  TypeScript AST（`ts.createSourceFile`）で全 `.ts` ファイルの静的 `import`・副作用 `import`・`export ... from`・`import = require`・`require()`・動的 `import()` を走査し、拡張子正規化の上で他モジュールの公開API以外への参照を違反として exit 1 で落とす。正常時は「境界違反なし」と表示する。

---

## 自分なりの消化・考察 (Personal Insights)

### 1. 理解のポイント: 境界を「引く」設計
- 04. Monolith が「境界のない単一塊」だとすれば、本スタイルは同じ単一プロセスのまま「ドメインの境界を正しく引く」設計。分割の単位は技術レイヤーではなく業務ドメインであり、各モジュールは自分のデータと内部実装を隠す。
- 将来マイクロサービスへ切り出す必要が出ても、境界が既にあるモジュールをそのまま切り出せる。逆に、境界のないモノリスからの切り出しは依存の掘り起こしから始まる。

### 2. 他のスタイル・アーキテクチャとの比較
- **Clean Architecture との関係**:
  どちらも「境界とインターフェースを守る」ことに重きがある点で思想が近い。違いは切る軸で、Clean Architecture は技術レイヤー（Entities / Use Cases / Adapters）、モジュラーモノリスはドメインで切る。モジュール内部に Clean Architecture の層を持つ組み合わせも可能。
- **Vertical Slice Architecture との関係**:
  Vertical Slice はユースケース単位で切り、スライス間の重複を許容する（「変更の影響範囲を最小にする」設計）。モジュラーモノリスはドメイン単位で切り、モジュール内ではモデルを共有する（「境界を正しく引く」設計）。実務では、モジュールの中をユースケース単位のスライスで切る二段構えが多い。
  進化の順序としては、先に Vertical Slice で作り、重複のパターンが教えてくれた場所だけモジュール化する進め方が自然。境界を先に引いて共有モデルを作ってしまうと、重複に戻す方向には戻しにくい。

### 3. AI時代の位置づけ
- AIコーディングエージェントは毎セッションゼロから始まるため、「1モジュールだけ読めば作業でき、境界を越えた変更は公開API越しにしかできない」構造は、コンテキストの局所性と影響範囲の読みやすさの両方に効く。
- 境界検査のような機械的ゲートは、エージェントの変更が境界を破った瞬間にビルドを落とすため、人間のレビューに頼らず境界を維持できる。AIに任せる範囲が広がるほど、「規約」ではなく「検査」で守る設計の価値が上がる。

---

## 関連リンク・参考資料
- [実装コード (main.ts)](../../49-modular-monolith/main.ts)
- [境界検査 (check-boundaries.ts)](../../49-modular-monolith/check-boundaries.ts)
- [Project Setup & Specification (共通仕様)](project-setup.md)
- [04. Monolith](style-04-monolith.md)
