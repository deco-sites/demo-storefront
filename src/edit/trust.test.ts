import assert from "node:assert/strict";
import { test } from "node:test";
import { acceptsMessage, assetUrl, exactOrigins, readyTargets } from "./trust";

const EDITOR = "https://editor.decocms.com";
const STUDIO = "https://studio.decocms.com";
const trusted = [EDITOR, STUDIO];

test("exactOrigins keeps exact http(s) origins only", () => {
  assert.deepEqual(
    exactOrigins([
      EDITOR,
      `${STUDIO}/`,
      EDITOR,
      "http://localhost:3000",
      "https://*.decocms.com",
      "https://editor.decocms.com/path",
      "javascript:alert(1)",
      "'self'",
      "",
      42,
    ]),
    [EDITOR, STUDIO, "http://localhost:3000"],
  );
  assert.deepEqual(exactOrigins("https://editor.decocms.com"), []);
  assert.deepEqual(exactOrigins(undefined), []);
});

test("ready goes nowhere unframed, to the named parent when trusted, else to every trusted origin", () => {
  assert.deepEqual(readyTargets(trusted, false, [EDITOR]), []);
  assert.deepEqual(readyTargets(trusted, true, [EDITOR, "https://other.example"]), [EDITOR]);
  assert.deepEqual(readyTargets(trusted, true, ["https://evil.example"]), []);
  assert.deepEqual(readyTargets(trusted, true, undefined), trusted);
  assert.deepEqual(readyTargets(trusted, true, []), trusted);
  assert.deepEqual(readyTargets([], true, undefined), []);
});

test("a message is accepted from the parent at a trusted origin, then from the bound one alone", () => {
  const parent = {};
  assert.equal(acceptsMessage({ source: parent, origin: EDITOR }, parent, trusted, null), true);
  assert.equal(acceptsMessage({ source: {}, origin: EDITOR }, parent, trusted, null), false);
  assert.equal(acceptsMessage({ source: null, origin: EDITOR }, parent, trusted, null), false);
  assert.equal(
    acceptsMessage({ source: parent, origin: "https://evil.example" }, parent, trusted, null),
    false,
  );
  assert.equal(
    acceptsMessage({ source: parent, origin: `${EDITOR}:443` }, parent, trusted, null),
    false,
  );
  assert.equal(acceptsMessage({ source: parent, origin: STUDIO }, parent, trusted, EDITOR), false);
  assert.equal(acceptsMessage({ source: parent, origin: EDITOR }, parent, trusted, EDITOR), true);
});

test("an asset URL is used only when absolute http(s) or root-relative on the page", () => {
  assert.equal(assetUrl("https://cdn.example/a.png"), "https://cdn.example/a.png");
  assert.equal(assetUrl("/assets/a.png"), "/assets/a.png");
  for (const url of [
    null,
    "",
    "javascript:alert(1)",
    "data:image/png;base64,AA",
    "a.png",
    "//evil.example/a.png",
    "/\\evil.example/a.png",
  ]) {
    assert.equal(assetUrl(url), null, String(url));
  }
});
