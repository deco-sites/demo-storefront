/**
 * The product data the capybara sections fetch for themselves. No saved block fetches products: a
 * section's own block function (.deco/index.ts) calls these with the settings saved on the section
 * and the page being rendered (/next/routing#the-example-project), which it reads from the request
 * state (/next/blocks#reading-the-request). Server-only, so it lives apart from the sections' views.
 *
 * The apps ship no loaders (/next/renames-and-migrations#loaders-actions-and-invoke): these are the
 * site's own functions over its Shopify code (src/vendor/shopify) and the upstream client. Every one
 * also asks for the `deco.*` metafields the design reads (src/sdk/capyProduct.ts).
 */
import type { Product, ProductDetailsPage, ProductListingPage } from "../vendor/commerce/types";
import productListLoader, {
  type Props as ProductListProps,
} from "../vendor/shopify/loaders/ProductList";
import productDetailsPageLoader from "../vendor/shopify/loaders/ProductDetailsPage";
import productListingPageLoader from "../vendor/shopify/loaders/ProductListingPage";
import { type PageState, pageState } from "../request-state.server";
import { withDecoMetafields } from "../sdk/capyProduct";
import type { ProductSelection } from "../components/capy/types";

/**
 * The products a section's settings pick: a collection, or a search when no collection is set (an
 * empty search lists the whole store, as it did before). Nothing when neither is set. Sections that
 * pick the same products on one page share one fetch.
 */
export function selectedProducts(
  selection: ProductSelection | undefined,
): Promise<Product[] | null> {
  if (!selection) return Promise.resolve(null);
  const { collection, query, count = 12, sort = "" } = selection;
  let props: ProductListProps["props"];
  if (collection) props = { collection, count, sort };
  // A search sorts by relevance or price only.
  else if (typeof query === "string")
    props = {
      query,
      count,
      sort: sort === "price-ascending" || sort === "price-descending" ? sort : "",
    };
  else return Promise.resolve(null);
  const state = pageState();
  let fetches = selections.get(state);
  if (!fetches) {
    fetches = new Map();
    selections.set(state, fetches);
  }
  const key = JSON.stringify(props);
  let products = fetches.get(key);
  if (!products) {
    products = productListLoader({ props, metafields: withDecoMetafields(undefined) });
    fetches.set(key, products);
  }
  return products;
}

const selections = new WeakMap<PageState, Map<string, Promise<Product[] | null>>>();

// The product page's sections (details, lifestyle banner) share one fetch per page render.
const productPages = new WeakMap<PageState, Promise<ProductDetailsPage | null>>();

/** The product of the page being rendered (`/products/:slug`); nothing on a page without a slug. */
export function currentProductPage(): Promise<ProductDetailsPage | null> {
  const state = pageState();
  const slug = state.params.slug;
  if (!slug) return Promise.resolve(null);
  let page = productPages.get(state);
  if (!page) {
    page = productDetailsPageLoader({ slug, metafields: withDecoMetafields(undefined) });
    productPages.set(state, page);
  }
  return page;
}

/**
 * The listing of the page being rendered: the collection in the route (`/collections/:handle`), or
 * the search in `?q=` on `/s`, with the URL's filters, sort and page.
 */
export function currentListingPage(count = 12): Promise<ProductListingPage | null> {
  const { url, params } = pageState();
  return productListingPageLoader(
    { count, collectionName: params.handle, metafields: withDecoMetafields(undefined) },
    url,
  );
}

// Products asked by handle (a pin's link) share one fetch per page render.
const byHandle = new WeakMap<PageState, Map<string, Promise<ProductDetailsPage | null>>>();

/** The product with this handle (`/products/:handle`), or nothing; one fetch per handle per render. */
export function productByHandle(handle: string): Promise<ProductDetailsPage | null> {
  const state = pageState();
  let pages = byHandle.get(state);
  if (!pages) {
    pages = new Map();
    byHandle.set(state, pages);
  }
  let page = pages.get(handle);
  if (!page) {
    page = productDetailsPageLoader({
      slug: handle,
      metafields: withDecoMetafields(undefined),
    }).catch(() => null);
    pages.set(handle, page);
  }
  return page;
}
