// catalog モジュールの公開API。他モジュールはここ経由でのみ catalog に触れる。
import { CatalogStore, ProductRecord } from "./internal";

export interface ProductView {
  id: string;
  name: string;
  price: number;
  stock: number;
}

export interface CatalogApi {
  listProducts(): ProductView[];
  getProduct(id: string): ProductView | undefined;
  decrementStock(items: { productId: string; quantity: number }[]): void;
}

export function createCatalog(seed: ProductRecord[]): CatalogApi {
  const store = new CatalogStore(seed);
  return {
    listProducts: () => store.all(),
    getProduct: (id) => store.find(id),
    decrementStock: (items) => {
      for (const item of items) store.decrement(item.productId, item.quantity);
    },
  };
}
