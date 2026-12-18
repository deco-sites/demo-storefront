import assert from "node:assert/strict";
import { test } from "node:test";
import { addItem, blankLike, dropIndex, inRow, moveItem, removeItem } from "./list";

test("moveItem moves an item to its new index without mutating", () => {
  const list = ["a", "b", "c", "d"];
  assert.deepEqual(moveItem(list, 0, 2), ["b", "c", "a", "d"]);
  assert.deepEqual(moveItem(list, 3, 0), ["d", "a", "b", "c"]);
  assert.deepEqual(moveItem(list, 1, 1), list);
  assert.deepEqual(list, ["a", "b", "c", "d"]);
});

test("moveItem leaves the list unchanged for out-of-range indexes", () => {
  assert.deepEqual(moveItem(["a", "b"], -1, 0), ["a", "b"]);
  assert.deepEqual(moveItem(["a", "b"], 0, 5), ["a", "b"]);
  assert.deepEqual(moveItem([], 0, 0), []);
});

test("removeItem drops one item", () => {
  assert.deepEqual(removeItem(["a", "b", "c"], 1), ["a", "c"]);
  assert.deepEqual(removeItem(["a"], 0), []);
  assert.deepEqual(removeItem(["a"], 3), ["a"]);
});

test("addItem appends a blank copy of the last item's shape", () => {
  const posts = [
    { title: "Old", image: { src: "/a.png", alt: "A" }, scale: 1.2, tags: ["x"] },
    {
      title: "Last",
      dek: "Dek",
      image: { src: "/b.png", alt: "B", position: "50% 50%" },
      scale: 1,
    },
  ];
  const next = addItem(posts);
  assert.equal(next.length, 3);
  assert.deepEqual(next[2], {
    title: "",
    dek: "",
    image: { src: "", alt: "", position: "" },
    scale: 1,
  });
  assert.equal(next[1], posts[1], "the existing items are kept as they are");
  assert.deepEqual(addItem([]), [""]);
  assert.deepEqual(addItem(["a", "b"]), ["a", "b", ""]);
});

test("blankLike keeps numbers, booleans and null, empties arrays", () => {
  assert.deepEqual(blankLike({ a: 1, b: true, c: null, d: ["x"], e: { f: "g" } }), {
    a: 1,
    b: true,
    c: null,
    d: [],
    e: { f: "" },
  });
});

const box = (x: number, y: number, w = 100, h = 100) => ({ x, y, w, h });

test("dropIndex picks the item under the pointer, else the nearest", () => {
  const grid = [box(0, 0), box(110, 0), box(220, 0), box(0, 110)];
  assert.equal(dropIndex(grid, { x: 150, y: 50 }, 0), 1);
  assert.equal(dropIndex(grid, { x: 50, y: 150 }, 0), 3);
  // In the gap between 1 and 2, nearer 2's center.
  assert.equal(dropIndex(grid, { x: 216, y: 50 }, 0), 2);
  // Past the right edge.
  assert.equal(dropIndex(grid, { x: 900, y: 40 }, 3), 2);
  assert.equal(dropIndex([null, box(0, 0)], { x: 5, y: 5 }, 0), 1);
  assert.equal(dropIndex([], { x: 5, y: 5 }, 2), 2);
});

test("inRow tells a grid row from a stacked column", () => {
  const row = [box(0, 0), box(110, 0), box(220, 0)];
  const column = [box(0, 0), box(0, 110), box(0, 220)];
  assert.equal(inRow(row, 2), true);
  assert.equal(inRow(column, 1), false);
  assert.equal(inRow([box(0, 0)], 0), false);
  assert.equal(inRow([null, box(0, 0)], 0), false);
});
