import assert from "node:assert/strict";
import { test } from "node:test";
import { QueryClient } from "@tanstack/react-query";
import { loadIfMissing } from "./prefetch";

const KEY = ["user"] as const;

function counter<T>(answer: () => Promise<T>) {
  let calls = 0;
  const load = () => {
    calls++;
    return answer();
  };
  return { load, calls: () => calls };
}

test("an empty cache loads once, then the cached answer is kept", async () => {
  const qc = new QueryClient();
  const user = counter(async () => ({ email: "a@b.c" }));
  await loadIfMissing(qc, KEY, user.load);
  await loadIfMissing(qc, KEY, user.load);
  assert.equal(user.calls(), 1);
  assert.deepEqual(qc.getQueryData(KEY), { email: "a@b.c" });
});

test("a logged-out visitor's null is an answer: it isn't loaded again", async () => {
  const qc = new QueryClient();
  const user = counter(async () => null);
  await loadIfMissing(qc, KEY, user.load);
  assert.equal(qc.getQueryData(KEY), null);
  assert.equal(loadIfMissing(qc, KEY, user.load), undefined);
  assert.equal(user.calls(), 1);
});

test("a failed load leaves the cache empty, so the next one tries again", async () => {
  const qc = new QueryClient();
  let fail = true;
  const user = counter(async () => {
    if (fail) throw new Error("down");
    return null;
  });
  await loadIfMissing(qc, KEY, user.load);
  assert.equal(qc.getQueryData(KEY), undefined);
  fail = false;
  await loadIfMissing(qc, KEY, user.load);
  assert.equal(user.calls(), 2);
  assert.equal(qc.getQueryData(KEY), null);
});

test("sign-in and sign-out write the cache, and the next check reads it", async () => {
  const qc = new QueryClient();
  const user = counter(async () => null);
  await loadIfMissing(qc, KEY, user.load);
  qc.setQueryData(KEY, { email: "a@b.c" }); // useSignIn
  assert.equal(loadIfMissing(qc, KEY, user.load), undefined);
  assert.deepEqual(qc.getQueryData(KEY), { email: "a@b.c" });
  qc.setQueryData(KEY, null); // useSignOut
  assert.equal(loadIfMissing(qc, KEY, user.load), undefined);
  assert.equal(qc.getQueryData(KEY), null);
  assert.equal(user.calls(), 1);
});
