/**
 * Browser analytics with the site's public key (decocms/analytics).
 *
 * To turn it on, put the public key from the site's "Site data" screen in `PUBLIC_KEY`: nothing else
 * changes in code. It may appear in the page and in this repo: it says which site the events are for
 * and proves nothing. The private key is the Worker secret `DECO_PRIVATE_KEY` (src/cms.ts), never here.
 *
 * One or the other, never both: while the key is empty, `RootDocument` renders the older tag and
 * `analytics.track` does nothing; with it, the tag is gone and this client collects. The collector
 * refuses events from hosts outside the site's list, so previews don't reach the site's numbers.
 */
import { type AnalyticsHandle, createAnalytics } from "@decocms/blocks/analytics/client";

export const PUBLIC_KEY: string =
  "eyJhbGciOiJFZERTQSIsInR5cCI6IkpXVCJ9.eyJ1c2UiOiJhbmFseXRpY3MiLCJzaXRlX2lkIjoiZGVtby1zdG9yZWZyb250Iiwic2l0ZV9zbHVnIjoiZGVtby1zdG9yZWZyb250Iiwia2lkIjoiRkZnVjNsOXQycjdFOVJRQnluWm1CQSIsImlhdCI6MTc5ODU3ODkwMX0.WF0QiwzZWlpZXU7JYJK1H3le1CKLkOPeVbdoVQhe_K5fF25sJQvX7p_RkeI69jAgXTsx-Zq7COylKI9ywZ4QCw";

/** The modules the older tag serves for this site, so the same data keeps coming. */
const modules = ["commerce", "errors", "engagement", "vitals", "heatmap"] as const;

/** `analytics.track(name, props)` sends the site's own event. Never personal data. */
export const analytics: Pick<AnalyticsHandle, "track"> = PUBLIC_KEY
  ? createAnalytics({ publicKey: PUBLIC_KEY, modules: [...modules] })
  : { track() {} };
