// checkout モジュールの公開API。cart と catalog の公開APIだけに依存する。
import { applyDiscount } from "./internal";
import type { CartApi } from "../cart";
import type { CatalogApi } from "../catalog";

export interface Receipt {
  lines: { productName: string; unitPrice: number; quantity: number }[];
  subtotal: number;
  discount: number;
  total: number;
}

export interface CheckoutApi {
  checkout(): Receipt;
}

export function createCheckout(cart: CartApi, catalog: CatalogApi): CheckoutApi {
  return {
    checkout(): Receipt {
      const items = cart.items();
      if (items.length === 0) {
        throw new Error("カートが空です");
      }
      const subtotal = cart.subtotal();
      const { discount, total } = applyDiscount(subtotal);
      catalog.decrementStock(
        items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
      );
      cart.clear();
      return {
        lines: items.map((i) => ({
          productName: i.productName,
          unitPrice: i.unitPrice,
          quantity: i.quantity,
        })),
        subtotal,
        discount,
        total,
      };
    },
  };
}
