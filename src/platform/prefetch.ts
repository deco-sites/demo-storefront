import type { QueryClient, QueryKey } from "@tanstack/react-query";

/**
 * Loads `key` into the cache unless the cache already has an answer for it, for the root's
 * `beforeLoad`. `null` is an answer (a logged-out visitor's user), so only `undefined` (never
 * loaded, or the last load failed) fetches again; a falsy check made every navigation and every
 * Studio preview refresh ask the server for a logged-out visitor's user again. Sign-in, sign-up
 * and sign-out write the cache themselves (`user.hooks.ts`), and `useUser` refetches once stale.
 */
export function loadIfMissing<T>(
  queryClient: QueryClient,
  key: QueryKey,
  load: () => Promise<T>,
): Promise<void> | undefined {
  if (queryClient.getQueryData(key) !== undefined) return undefined;
  return load()
    .then((data) => {
      queryClient.setQueryData(key, data);
    })
    .catch(() => {});
}
