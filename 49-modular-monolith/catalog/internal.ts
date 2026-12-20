// catalog モジュールの内部実装。他モジュールから import してはならない。
export interface ProductRecord {
  id: string;
  name: string;
  price: number;
  stock: number;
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
    const p = this.products.get(id);
    if (!p) throw new Error(`商品が存在しません: ${id}`);
    if (p.stock < quantity) throw new Error(`在庫不足: ${p.name}`);
    p.stock -= quantity;
  }
}
