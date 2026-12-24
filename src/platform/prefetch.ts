import type { QueryClient } from "@tanstack/react-query";
import { CART_QUERY_KEY, type CartState } from "./cart/cart.types";

/**
 * The root's `beforeLoad`: loads the cart once, before the first page. The user is not loaded here:
 * every navigation and every Studio preview refresh would ask the server for it, and only login,
 * account and the wishlist button need it. They load it themselves (`useUser`, `useKnownUser`).
 */
export async function prefetchRoot(
  queryClient: QueryClient,
  loadCart: () => Promise<CartState>,
): Promise<void> {
  if (queryClient.getQueryData(CART_QUERY_KEY)) return;
  await loadCart()
    .then((cart) => queryClient.setQueryData(CART_QUERY_KEY, cart))
    .catch(() => {});
}
