// cart モジュールの内部実装。他モジュールから import してはならない。
export interface CartLine {
  productId: string;
  productName: string;
  unitPrice: number;
  quantity: number;
}

export class CartStore {
  private lines = new Map<string, CartLine>();

  add(line: CartLine): void {
    if (!Number.isInteger(line.quantity) || line.quantity <= 0) {
      throw new Error(`数量は1以上の整数を指定してください: ${line.quantity}`);
    }
    const existing = this.lines.get(line.productId);
    if (existing) existing.quantity += line.quantity;
    else this.lines.set(line.productId, { ...line });
  }

  quantityOf(productId: string): number {
    return this.lines.get(productId)?.quantity ?? 0;
  }

  snapshot(): CartLine[] {
    return [...this.lines.values()].map((l) => ({ ...l }));
  }

  clear(): void {
    this.lines.clear();
  }
}
