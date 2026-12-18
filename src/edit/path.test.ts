import assert from "node:assert/strict";
import { test } from "node:test";
import { getPath, parsePath, setPath } from "./path";

test("parsePath reads dot and bracket segments", () => {
  assert.deepEqual(parsePath("title"), ["title"]);
  assert.deepEqual(parsePath("link.label"), ["link", "label"]);
  assert.deepEqual(parsePath("posts[2].image.src"), ["posts", 2, "image", "src"]);
  assert.deepEqual(parsePath("grid[0][1]"), ["grid", 0, 1]);
});

test("parsePath rejects malformed paths", () => {
  for (const path of [
    "",
    ".a",
    "a.",
    "a..b",
    "a[x]",
    "a[-1]",
    "a.[0]",
    "a[0]b",
    "[0]x",
    "a[",
    "a]",
  ]) {
    assert.equal(parsePath(path), null, path);
  }
});

test("getPath reads nested values and misses cleanly", () => {
  const props = { title: "T", posts: [{ title: "a" }, { title: "b", image: { src: "/x.png" } }] };
  assert.equal(getPath(props, "title"), "T");
  assert.equal(getPath(props, "posts[1].image.src"), "/x.png");
  assert.equal(getPath(props, "posts[0].image.src"), undefined);
  assert.equal(getPath(props, "posts[9].title"), undefined);
  assert.equal(getPath(props, "title.length"), undefined);
  assert.equal(getPath(props, "a..b"), undefined);
  assert.equal(getPath(undefined, "title"), undefined);
  // Only own keys: nothing from the prototype.
  assert.equal(getPath({}, "constructor"), undefined);
});

test("setPath copies along the path and leaves the rest shared", () => {
  const props = { title: "T", posts: [{ title: "a" }, { title: "b" }], link: { label: "L" } };
  const next = setPath(props, "posts[1].title", "B");
  assert.deepEqual(next.posts, [{ title: "a" }, { title: "B" }]);
  assert.equal(props.posts[1].title, "b", "the input is not mutated");
  assert.notEqual(next.posts, props.posts);
  assert.equal(next.posts[0], props.posts[0], "untouched items are shared");
  assert.equal(next.link, props.link);
});

test("setPath creates missing steps", () => {
  assert.deepEqual(setPath({}, "link.label", "Go"), { link: { label: "Go" } });
  assert.deepEqual(setPath({ posts: [] }, "posts[0].image.src", "/a.png"), {
    posts: [{ image: { src: "/a.png" } }],
  });
});

test("setPath refuses invalid paths, forbidden keys and primitives on the way", () => {
  assert.throws(() => setPath({}, "a..b", 1));
  assert.throws(() => setPath({}, "__proto__.polluted", 1));
  assert.throws(() => setPath({}, "a.constructor", 1));
  assert.throws(() => setPath({ title: "T" }, "title.x", 1));
  assert.throws(() => setPath({ posts: {} }, "posts[0]", 1));
  assert.equal(({} as Record<string, unknown>).polluted, undefined);
});
