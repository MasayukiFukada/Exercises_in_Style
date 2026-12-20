/**
 * 49. Modular Monolith (モジュラーモノリス)
 *
 * 【位置づけ】
 * 独自追加スタイル。04. Monolith（境界のない単一塊）の対になるスタイルで、
 * デプロイ単位は単一プロセスのまま、内部をドメイン単位のモジュールに分割し、
 * モジュール間の境界を厳格に守る。
 *
 * 【制約】
 * 1. モジュール分割とデータ所有:
 *    catalog / cart / checkout の3モジュールに分け、各モジュールが自分のデータを所有する。
 * 2. 公開APIは index.ts のみ:
 *    他モジュールは各モジュールの index.ts（公開API）経由でのみ触れる。
 *    内部実装（internal.ts）への直接 import は禁止。
 * 3. 境界は機械的検査で守る:
 *    check-boundaries.ts が内部 import を検出して落とす。規約ではなく検査で強制する。
 * 4. Composition Root:
 *    モジュールの組み立ては main.ts（Composition Root）だけが行う。
 *
 * ※ 境界そのものが主題のため、単一 main.ts 慣習からは意図的に逸脱しフォルダ分割している。
 */
import { createCatalog } from "./catalog";
import { createCart } from "./cart";
import { createCheckout } from "./checkout";

function yen(n: number): string {
  return `${n.toLocaleString("ja-JP")}円`;
}

function main(): void {
  // Composition Root: モジュールの組み立てはここだけ
  const catalog = createCatalog([
    { id: "PRD-01", name: "ノートPC", price: 100000, stock: 2 },
    { id: "PRD-02", name: "マウス", price: 3000, stock: 5 },
    { id: "PRD-03", name: "キーボード", price: 5000, stock: 0 },
  ]);
  const cart = createCart();
  const checkout = createCheckout(cart, catalog);

  console.log("=== 49. Modular Monolith ===");
  console.log("\n[1] 商品カタログ");
  for (const p of catalog.listProducts()) {
    console.log(`  ${p.id}: ${p.name} / ${yen(p.price)} / 在庫 ${p.stock}個`);
  }

  const addToCart = (productId: string, quantity: number): void => {
    if (!Number.isInteger(quantity) || quantity <= 0) {
      console.log(`  エラー: 数量は1以上の整数を指定してください (${quantity})`);
      return;
    }
    const product = catalog.getProduct(productId);
    if (!product) {
      console.log(`  エラー: 商品が存在しません (${productId})`);
      return;
    }
    if (product.stock === 0) {
      console.log(`  エラー: ${product.name} は在庫切れです`);
      return;
    }
    if (cart.quantityOf(productId) + quantity > product.stock) {
      console.log(
        `  エラー: ${product.name} は在庫不足です（最大 ${product.stock}個）`,
      );
      return;
    }
    cart.addItem({
      productId: product.id,
      productName: product.name,
      unitPrice: product.price,
      quantity,
    });
    console.log(`  追加: ${product.name} x ${quantity}`);
  };

  console.log("\n[2] カート操作");
  addToCart("PRD-02", 1); // 正常な追加
  addToCart("PRD-03", 1); // 在庫切れエラー
  addToCart("PRD-01", 3); // 在庫超えエラー
  addToCart("PRD-01", 1); // 複数商品の追加

  console.log("\n[3] カート状態");
  for (const item of cart.items()) {
    console.log(
      `  ${item.productName} x ${item.quantity} = ${yen(item.unitPrice * item.quantity)}`,
    );
  }
  console.log(`  小計: ${yen(cart.subtotal())}`);

  console.log("\n[4] チェックアウト");
  const receipt = checkout.checkout();
  for (const line of receipt.lines) {
    console.log(`  ${line.productName} x ${line.quantity} = ${yen(line.unitPrice * line.quantity)}`);
  }
  console.log(`  小計: ${yen(receipt.subtotal)}`);
  console.log(`  割引 (10%): -${yen(receipt.discount)}`);
  console.log(`  支払合計: ${yen(receipt.total)}`);

  console.log("\n[5] 事後の在庫確認");
  for (const p of catalog.listProducts()) {
    console.log(`  ${p.id}: ${p.name} / 在庫 ${p.stock}個`);
  }
}

main();
