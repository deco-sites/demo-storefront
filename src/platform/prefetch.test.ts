import assert from "node:assert/strict";
import { test } from "node:test";
import { QueryClient } from "@tanstack/react-query";
import { EMPTY_CART } from "./cart/cart.types";
import { prefetchRoot } from "./prefetch";

const keys = (qc: QueryClient) =>
  qc
    .getQueryCache()
    .getAll()
    .map((q) => JSON.stringify(q.queryKey));

test("a logged-out visitor's root load asks for the cart only: no user query is made", async () => {
  const qc = new QueryClient();
  let carts = 0;
  const loadCart = async () => {
    carts++;
    return EMPTY_CART;
  };
  await prefetchRoot(qc, loadCart);
  await prefetchRoot(qc, loadCart); // the next navigation, or a Studio preview refresh
  assert.deepEqual(keys(qc), ['["cart"]']);
  assert.equal(carts, 1);
});

test("a failed cart load leaves the cache empty, so the next root load tries again", async () => {
  const qc = new QueryClient();
  let fail = true;
  let carts = 0;
  const loadCart = async () => {
    carts++;
    if (fail) throw new Error("down");
    return EMPTY_CART;
  };
  await prefetchRoot(qc, loadCart);
  assert.equal(qc.getQueryData(["cart"]), undefined);
  fail = false;
  await prefetchRoot(qc, loadCart);
  assert.equal(carts, 2);
  assert.deepEqual(qc.getQueryData(["cart"]), EMPTY_CART);
});
