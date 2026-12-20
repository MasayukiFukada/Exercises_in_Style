// catalog モジュールの内部実装。他モジュールから import してはならない。
export interface ProductRecord {
  id: string;
  name: string;
  price: number;
  stock: number;
}

function assertPositiveInteger(quantity: number): void {
  if (!Number.isInteger(quantity) || quantity <= 0) {
    throw new Error(`数量は1以上の整数を指定してください: ${quantity}`);
  }
}

export class CatalogStore {
  private products = new Map<string, ProductRecord>();

  constructor(seed: ProductRecord[]) {
    for (const p of seed) this.products.set(p.id, { ...p });
  }

  all(): ProductRecord[] {
    return [...this.products.values()].map((p) => ({ ...p }));
  }

  find(id: string): ProductRecord | undefined {
    const p = this.products.get(id);
    return p ? { ...p } : undefined;
  }

  decrement(id: string, quantity: number): void {
    assertPositiveInteger(quantity);
    const p = this.products.get(id);
    if (!p) throw new Error(`商品が存在しません: ${id}`);
    if (p.stock < quantity) throw new Error(`在庫不足: ${p.name}`);
    p.stock -= quantity;
  }

  decrementBatch(items: { productId: string; quantity: number }[]): void {
    const required = new Map<string, number>();
    for (const item of items) {
      assertPositiveInteger(item.quantity);
      required.set(
        item.productId,
        (required.get(item.productId) ?? 0) + item.quantity,
      );
    }

    for (const [id, totalQty] of required) {
      const p = this.products.get(id);
      if (!p) throw new Error(`商品が存在しません: ${id}`);
      if (p.stock < totalQty) throw new Error(`在庫不足: ${p.name}`);
    }

    for (const [id, totalQty] of required) {
      this.products.get(id)!.stock -= totalQty;
    }
  }
}
