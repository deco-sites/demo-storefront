import type { Suggestion } from "@decocms/apps-commerce/types";
import { RequestContext } from "@decocms/blocks/sdk/requestContext";
import productListingPageLoader from "@decocms/apps-shopify/loaders/ProductListingPage";

export interface Props {
  /** @description Search term typed into the searchbar. */
  query?: string;
  /** @description Max number of suggested products to return. */
  count?: number;
}

/**
 * Wraps the Shopify PLP loader for the searchbar's suggestions dropdown.
 * `productListingPageLoader`'s second argument must be a `URL` (it reads
 * `pageUrl.searchParams`), but generic `/deco/invoke` calls hand handlers
 * the raw `Request` instead — so we resolve the URL ourselves here.
 */
export default async function searchSuggestionsLoader(props: Props): Promise<Suggestion | null> {
  const req = RequestContext.current?.request;
  const url = req ? new URL(req.url) : new URL("https://localhost");
  const plp = await productListingPageLoader({ ...props, count: props.count ?? 4 }, url);
  if (!plp) return null;
  return { products: plp.products, searches: [] };
}
