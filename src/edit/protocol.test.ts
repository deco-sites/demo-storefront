import assert from "node:assert/strict";
import { test } from "node:test";
import {
  changeProblem,
  EDIT_MAX_CHANGE_BYTES,
  parseEditorMessage,
  sectionSelector,
} from "./protocol";

const start = {
  type: "deco:edit:start",
  version: 1,
  sectionIndex: 3,
  manifestKey: "journal-cards",
  props: { title: "Riverbank" },
  locale: "pt-BR",
  readOnly: false,
  capabilities: ["pick-asset"],
};

test("a valid start parses", () => {
  assert.deepEqual(parseEditorMessage(start), start);
});

test("a start with a bad field is dropped", () => {
  const bad: Record<string, unknown>[] = [
    { version: 2 },
    { sectionIndex: -1 },
    { sectionIndex: 1.5 },
    { sectionIndex: "3" },
    { manifestKey: "" },
    { manifestKey: 7 },
    { props: null },
    { props: [] },
    { props: { __resolveType: "journal-cards" } },
    { locale: undefined },
    { readOnly: "no" },
  ];
  for (const patch of bad) {
    assert.equal(parseEditorMessage({ ...start, ...patch }), null, JSON.stringify(patch));
  }
});

test("a start's malformed capabilities count as none", () => {
  assert.deepEqual(parseEditorMessage({ ...start, capabilities: "pick-asset" })?.type, start.type);
  const parsed = parseEditorMessage({ ...start, capabilities: ["pick-asset", 4] });
  assert.ok(parsed?.type === "deco:edit:start");
  assert.deepEqual(parsed.capabilities, ["pick-asset"]);
  const none = parseEditorMessage({ ...start, capabilities: undefined });
  assert.ok(none?.type === "deco:edit:start");
  assert.deepEqual(none.capabilities, []);
});

test("update, stop and asset parse; malformed ones and other types are dropped", () => {
  assert.deepEqual(parseEditorMessage({ type: "deco:edit:update", sectionIndex: 0, props: {} }), {
    type: "deco:edit:update",
    sectionIndex: 0,
    props: {},
  });
  assert.equal(parseEditorMessage({ type: "deco:edit:update", sectionIndex: 0 }), null);
  assert.equal(parseEditorMessage({ type: "deco:edit:update", props: {} }), null);
  assert.deepEqual(parseEditorMessage({ type: "deco:edit:stop", extra: 1 }), {
    type: "deco:edit:stop",
  });
  assert.deepEqual(parseEditorMessage({ type: "deco:edit:asset", requestId: "r", url: null }), {
    type: "deco:edit:asset",
    requestId: "r",
    url: null,
  });
  assert.equal(parseEditorMessage({ type: "deco:edit:asset", requestId: "r" }), null);
  assert.equal(parseEditorMessage({ type: "deco:edit:asset", requestId: 1, url: "/a" }), null);
  // Page → editor types, and anything else, aren't editor messages.
  for (const data of [
    { type: "deco:edit:ready", version: 1, keys: [] },
    { type: "deco:edit:change", sectionIndex: 0, value: {} },
    { type: "deco:widget:init" },
    null,
    "deco:edit:stop",
    [],
  ]) {
    assert.equal(parseEditorMessage(data), null, JSON.stringify(data));
  }
});

test("changeProblem lets plain JSON props through and stops the rest", () => {
  assert.equal(changeProblem({ title: "T", posts: [] }), null);
  assert.ok(changeProblem([]));
  assert.ok(changeProblem(null));
  assert.ok(changeProblem({ __resolveType: "x" }));
  const cyclic: Record<string, unknown> = {};
  cyclic.self = cyclic;
  assert.ok(changeProblem(cyclic));
  assert.ok(changeProblem({ big: "x".repeat(EDIT_MAX_CHANGE_BYTES) }));
});

test("sectionSelector names the key and the index, quoted", () => {
  assert.equal(
    sectionSelector("journal-cards", 2),
    '[data-manifest-key="journal-cards"][data-deco-section-index="2"]',
  );
  assert.equal(
    sectionSelector('a"b\\c', 0),
    '[data-manifest-key="a\\"b\\\\c"][data-deco-section-index="0"]',
  );
});
