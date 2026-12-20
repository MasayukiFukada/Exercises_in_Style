// checkout モジュールの内部実装。他モジュールから import してはならない。
export const DISCOUNT_THRESHOLD = 3000;
export const DISCOUNT_RATE = 0.1;

export function applyDiscount(subtotal: number): { discount: number; total: number } {
  const discount = subtotal >= DISCOUNT_THRESHOLD ? Math.floor(subtotal * DISCOUNT_RATE) : 0;
  return { discount, total: subtotal - discount };
}
