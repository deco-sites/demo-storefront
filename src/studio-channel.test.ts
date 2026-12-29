import assert from "node:assert/strict";
import { test } from "node:test";
import { DEFAULT_STUDIO_ORIGINS } from "@decocms/tanstack";
import { StudioChannel } from "@decocms/blocks/preview";

/**
 * The patch of `@decocms/blocks` (patches/): an MCP app in a host's sandbox (`*.apps.decocms.com`)
 * may drive the preview, but the page runs code only from the exact list of editors.
 */
const APP = "https://0a1b2c.apps.decocms.com";
const EDITOR = "https://editor.decocms.com";

/** Runs the page's inline script, framed by `parentOrigin`. */
function page(parentOrigin: string, { ancestors = true } = {}) {
  const element = StudioChannel({ studioOrigins: DEFAULT_STUDIO_ORIGINS }) as {
    props: { dangerouslySetInnerHTML: { __html: string }; "data-studio-origins": string };
  };
  const posted: { origin: string; message: { type: string } }[] = [];
  const imported: string[] = [];
  let listener: (event: unknown) => void = () => {};
  const parent = {
    postMessage: (message: { type: string }, origin: string) => posted.push({ origin, message }),
  };
  const window = {
    parent,
    location: ancestors ? { ancestorOrigins: [parentOrigin] } : {},
    addEventListener: (_: string, fn: typeof listener) => (listener = fn),
  };
  const document = {
    referrer: `${parentOrigin}/`,
    currentScript: { getAttribute: () => element.props["data-studio-origins"] },
  };
  const script = element.props.dangerouslySetInnerHTML.__html.replace("import(h)", "load(h)");
  new Function("window", "document", "load", script)(window, document, (url: string) => {
    imported.push(url);
    return Promise.resolve({ default: () => {} });
  });
  const load = (url: string, origin = parentOrigin, source: unknown = parent) =>
    listener({ data: { type: "deco:load", url }, origin, source });
  return { ready: posted.map((p) => p.origin), imported, load };
}

test("the page says ready to an app in the sandbox, and loads the editor's module", () => {
  for (const ancestors of [true, false]) {
    const p = page(APP, { ancestors });
    assert.ok(p.ready.includes(APP));
    p.load(`${EDITOR}/studio-modules/v1/wireframe.js`);
    assert.deepEqual(p.imported, [`${EDITOR}/studio-modules/v1/wireframe.js`]);
  }
});

test("an app cannot make the page run its own code", () => {
  const p = page(APP);
  for (const url of [
    `${APP}/evil.js`,
    "https://other.apps.decocms.com/evil.js",
    "https://evil.test/evil.js",
    "data:text/javascript,1",
    `${EDITOR}.evil.test/x.js`,
  ])
    p.load(url);
  assert.deepEqual(p.imported, []);
});

test("addresses that only look like the sandbox are refused", () => {
  for (const origin of [
    "https://apps.decocms.com.evil.test",
    "https://a.apps.decocms.com.evil.test",
    "https://a.appsxdecocms.com",
    "http://a.apps.decocms.com",
    "https://a.apps.decocms.com:8443",
    "null",
  ]) {
    const p = page(origin);
    assert.deepEqual(p.ready, [], origin);
    p.load(`${EDITOR}/x.js`);
    assert.deepEqual(p.imported, [], origin);
  }
});

test("only the parent window is heard, and the editor itself still works", () => {
  const p = page(EDITOR);
  assert.deepEqual(p.ready, [EDITOR]);
  p.load(`${EDITOR}/x.js`, EDITOR, {});
  assert.deepEqual(p.imported, []);
  p.load(`${EDITOR}/x.js`);
  assert.deepEqual(p.imported, [`${EDITOR}/x.js`]);
});
