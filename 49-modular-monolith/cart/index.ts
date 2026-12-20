// cart モジュールの公開API。商品情報は呼び出し側がスナップショットとして渡す。
import { CartStore } from "./internal";

export interface CartItemView {
  productId: string;
  productName: string;
  unitPrice: number;
  quantity: number;
}

export interface CartApi {
  addItem(item: CartItemView): void;
  quantityOf(productId: string): number;
  items(): CartItemView[];
  subtotal(): number;
  clear(): void;
}

export function createCart(): CartApi {
  const store = new CartStore();
  return {
    addItem: (item) => store.add(item),
    quantityOf: (id) => store.quantityOf(id),
    items: () => store.snapshot(),
    subtotal: () =>
      store.snapshot().reduce((sum, l) => sum + l.unitPrice * l.quantity, 0),
    clear: () => store.clear(),
  };
}
