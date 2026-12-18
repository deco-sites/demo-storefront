import assert from "node:assert/strict";
import { mock, test } from "node:test";
import type { PageToEditorMessage } from "./protocol";
import { CHANGE_DEBOUNCE_MS, EditStore } from "./store";

const element = {} as Element;
const session = {
  sectionIndex: 2,
  manifestKey: "journal-cards",
  element,
  props: { title: "A" },
  locale: "en",
  readOnly: false,
  capabilities: [],
};

function setup() {
  const sent: PageToEditorMessage[] = [];
  const store = new EditStore();
  store.connect({ send: (message) => sent.push(message), pickAsset: async () => "/a.png" });
  return { store, sent };
}

test("a change re-renders at once and is sent once, debounced", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const { store, sent } = setup();
  store.begin(session);
  store.change({ title: "B" });
  store.change({ title: "C" });
  assert.deepEqual(store.getSnapshot()?.props, { title: "C" });
  t.mock.timers.tick(CHANGE_DEBOUNCE_MS - 1);
  assert.equal(sent.length, 0);
  t.mock.timers.tick(1);
  assert.deepEqual(sent, [{ type: "deco:edit:change", sectionIndex: 2, value: { title: "C" } }]);
});

test("end and a new start send the pending change first", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const { store, sent } = setup();
  store.begin(session);
  store.change({ title: "B" });
  store.begin({ ...session, sectionIndex: 5, element: {} as Element, props: { x: 1 } });
  assert.deepEqual(sent, [{ type: "deco:edit:change", sectionIndex: 2, value: { title: "B" } }]);
  store.change({ x: 2 });
  store.end();
  assert.equal(sent.length, 2);
  assert.deepEqual(sent[1], { type: "deco:edit:change", sectionIndex: 5, value: { x: 2 } });
  assert.equal(store.getSnapshot(), null);
  t.mock.timers.tick(CHANGE_DEBOUNCE_MS * 2);
  assert.equal(sent.length, 2, "nothing is sent twice");
});

test("a re-start of the same section keeps local edits and its id", () => {
  const { store } = setup();
  store.begin(session);
  const id = store.getSnapshot()?.id;
  store.change({ title: "Mine" });
  store.begin({ ...session, props: { title: "Older" }, readOnly: true });
  assert.equal(store.getSnapshot()?.id, id);
  assert.deepEqual(store.getSnapshot()?.props, { title: "Mine" });
  assert.equal(store.getSnapshot()?.readOnly, true);
});

test("a re-start without local edits takes the editor's props; another section gets a new id", () => {
  const { store } = setup();
  store.begin(session);
  const id = store.getSnapshot()?.id;
  store.begin({ ...session, props: { title: "Saved" } });
  assert.deepEqual(store.getSnapshot()?.props, { title: "Saved" });
  assert.equal(store.getSnapshot()?.id, id);
  store.begin({ ...session, sectionIndex: 4 });
  assert.notEqual(store.getSnapshot()?.id, id);
});

test("an update replaces the props; another section's is ignored", () => {
  const { store } = setup();
  store.begin(session);
  store.replaceProps(9, { title: "Elsewhere" });
  assert.deepEqual(store.getSnapshot()?.props, { title: "A" });
  store.replaceProps(2, { title: "Editor" });
  assert.deepEqual(store.getSnapshot()?.props, { title: "Editor" });
});

test("an update is ignored while a local edit is unsent or typed; the local one is sent", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const { store, sent } = setup();
  store.begin(session);
  store.change({ title: "Local" });
  store.replaceProps(2, { title: "Editor" });
  assert.deepEqual(store.getSnapshot()?.props, { title: "Local" });
  t.mock.timers.tick(CHANGE_DEBOUNCE_MS);
  assert.deepEqual(sent, [
    { type: "deco:edit:change", sectionIndex: 2, value: { title: "Local" } },
  ]);
  store.setTyping(true);
  store.replaceProps(2, { title: "Editor" });
  assert.deepEqual(store.getSnapshot()?.props, { title: "Local" });
  store.setTyping(false);
  store.replaceProps(2, { title: "Editor" });
  assert.deepEqual(store.getSnapshot()?.props, { title: "Editor" });
});

test("read-only and no session change nothing; a bad value isn't sent", () => {
  const { store, sent } = setup();
  store.change({ title: "x" });
  assert.equal(store.getSnapshot(), null);
  store.begin({ ...session, readOnly: true });
  store.change({ title: "x" });
  store.flush();
  assert.deepEqual(store.getSnapshot()?.props, { title: "A" });
  store.begin({ ...session, sectionIndex: 7 });
  const error = mock.method(console, "error", () => {});
  store.change({ __resolveType: "x" });
  store.flush();
  error.mock.restore();
  assert.equal(sent.length, 0);
  assert.equal(error.mock.callCount(), 1);
});

test("pickAsset answers null without a session or when read-only", async () => {
  const { store } = setup();
  assert.equal(await store.pickAsset("image"), null);
  store.begin({ ...session, readOnly: true });
  assert.equal(await store.pickAsset("image"), null);
  store.begin({ ...session, sectionIndex: 3 });
  assert.equal(await store.pickAsset("image"), "/a.png");
});

test("fail reports the error and ends the session", () => {
  const { store, sent } = setup();
  store.begin(session);
  store.fail("boom");
  assert.deepEqual(sent, [{ type: "deco:edit:error", sectionIndex: 2, message: "boom" }]);
  assert.equal(store.getSnapshot(), null);
});
