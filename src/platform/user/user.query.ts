import { type QueryClient, useQuery } from "@tanstack/react-query";
import type { Person, UserState } from "./user.types";

// Apart from the server functions (`user.hooks.ts` passes `getUserServerFn` in), so tests can run it.

export const USER_QUERY_KEY = ["user"] as const;

/** `pending` until the user is known: a pending user is not a logged-out one. */
export type UserStatus = "pending" | "signed-out" | "signed-in";

function userQuery(load: () => Promise<UserState>) {
  return { queryKey: USER_QUERY_KEY, queryFn: load, staleTime: 60_000 };
}

/**
 * The user, loaded on first use (the root doesn't load it). No placeholder: while the load is pending
 * the status is `pending`, so a page never shows a signed-in visitor as signed out. A server render
 * is always `pending`: it doesn't load the user, and the page stays cacheable.
 */
export function useUserState(load: () => Promise<UserState>) {
  const query = useQuery(userQuery(load));
  const user: Person | null = query.data ?? null;
  const status: UserStatus = query.isPending ? "pending" : user?.email ? "signed-in" : "signed-out";
  return {
    user,
    status,
    isAuthenticated: status === "signed-in",
    isPending: query.isPending,
    error: query.error,
  };
}

/**
 * The user once known, for a click that depends on it: the cached answer (`null` included), or the
 * load already in flight, or a new load. A failed load counts as signed out.
 */
export function knownUser(
  queryClient: QueryClient,
  load: () => Promise<UserState>,
): Promise<UserState> {
  return queryClient.ensureQueryData(userQuery(load)).catch(() => null);
}
