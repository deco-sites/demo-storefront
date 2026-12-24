import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import AccountGate from "../../components/account/AccountGate";
import { knownUser, USER_QUERY_KEY, useUserState } from "./user.query";
import type { UserState } from "./user.types";

const PERSON = {
  "@type": "Person",
  email: "capy@deco.cx",
  givenName: "Capy",
} as NonNullable<UserState>;

function deferred<T>() {
  let resolve!: (v: T) => void;
  const promise = new Promise<T>((r) => (resolve = r));
  return { promise, resolve };
}

/** The account page's shape: the user hook and the gate, with markers for each state. */
function renderAccount(qc: QueryClient, load: () => Promise<UserState>) {
  function Account() {
    const { user, status } = useUserState(load);
    return createElement(AccountGate, {
      status,
      signedOut: "NOT_SIGNED_IN",
      children: `ACCOUNT:${user?.givenName}`,
    });
  }
  return renderToString(createElement(QueryClientProvider, { client: qc }, createElement(Account)));
}

test("/account shows loading, not 'not signed in', while the user is pending; the account once known", async () => {
  const qc = new QueryClient();
  const user = deferred<UserState>();
  let loads = 0;
  const load = () => {
    loads++;
    return user.promise;
  };
  const inFlight = qc.prefetchQuery({ queryKey: USER_QUERY_KEY, queryFn: load });

  const pending = renderAccount(qc, load);
  assert.match(pending, /loading-spinner/);
  assert.match(pending, /aria-busy="true"/);
  assert.doesNotMatch(pending, /NOT_SIGNED_IN|ACCOUNT/);

  user.resolve(PERSON);
  await inFlight;
  const known = renderAccount(qc, load);
  assert.match(known, /ACCOUNT:Capy/);
  assert.doesNotMatch(known, /NOT_SIGNED_IN|loading-spinner/);
  assert.equal(loads, 1);
});

test("/account shows 'not signed in' only once the user is known to be null", () => {
  const qc = new QueryClient();
  qc.setQueryData(USER_QUERY_KEY, null);
  const html = renderAccount(qc, async () => assert.fail("cached: not loaded again"));
  assert.match(html, /NOT_SIGNED_IN/);
  assert.doesNotMatch(html, /loading-spinner|ACCOUNT/);
});

test("a server render is pending and doesn't load the user", () => {
  const qc = new QueryClient();
  let loads = 0;
  const html = renderAccount(qc, async () => {
    loads++;
    return PERSON;
  });
  assert.match(html, /loading-spinner/);
  assert.equal(loads, 0);
});

test("a wishlist click during a pending load waits for the user instead of sending them to login", async () => {
  const qc = new QueryClient();
  const user = deferred<UserState>();
  let loads = 0;
  const load = () => {
    loads++;
    return user.promise;
  };
  void qc.prefetchQuery({ queryKey: USER_QUERY_KEY, queryFn: load }); // useUser's load, in flight
  const click = knownUser(qc, load);
  user.resolve(PERSON);
  assert.equal((await click)?.email, "capy@deco.cx");
  assert.equal(loads, 1); // it joined the load in flight
});

test("a wishlist click with the user known uses the cache: null sends to login, a failed load too", async () => {
  const qc = new QueryClient();
  qc.setQueryData(USER_QUERY_KEY, null);
  assert.equal(await knownUser(qc, async () => assert.fail("cached: not loaded again")), null);

  const empty = new QueryClient();
  const failed = await knownUser(empty, async () => {
    throw new Error("down");
  });
  assert.equal(failed, null);
});
