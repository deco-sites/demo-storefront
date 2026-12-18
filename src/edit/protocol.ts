/**
 * Editing a section inside the preview (protocol version 1): the preview page and the deco Editor
 * exchange `deco:edit:*` messages. Browser-safe, no dependencies, written to move into
 * `@decocms/blocks/protocol` next to the site widgets' protocol (whose trust rules it follows).
 *
 * The page posts `ready` with the manifest keys of the sections that export `Edit`; the editor
 * answers `start` when the person selects one of them, `update` when that section changes outside
 * the preview, and `stop` when the selection goes. The page posts the section's whole new props in
 * `change`, `error` when it can't edit the section it was asked for, and `pick-asset` to open the
 * editor's asset picker (answered by one `asset` of the same `requestId`).
 */

export const EDIT_PROTOCOL_VERSION = 1;

export const EDIT_MESSAGE = Object.freeze({
  /** page → editor */
  ready: "deco:edit:ready",
  /** editor → page */
  start: "deco:edit:start",
  /** editor → page */
  update: "deco:edit:update",
  /** editor → page */
  stop: "deco:edit:stop",
  /** page → editor */
  change: "deco:edit:change",
  /** page → editor */
  error: "deco:edit:error",
  /** page → editor, only when the latest `start` listed `pick-asset` and isn't read-only */
  pickAsset: "deco:edit:pick-asset",
  /** editor → page, the answer to one `pick-asset` */
  asset: "deco:edit:asset",
} as const);

/** What an editor can do for the page, listed in `start`'s `capabilities`. */
export const EDIT_CAPABILITY = Object.freeze({
  pickAsset: "pick-asset",
} as const);

export const EDIT_ASSET_KINDS = Object.freeze(["image", "video", "file"] as const);
export type EditAssetKind = (typeof EDIT_ASSET_KINDS)[number];

/** The editor drops a `change` bigger than this (JSON bytes); the page doesn't send one. */
export const EDIT_MAX_CHANGE_BYTES = 1024 * 1024;

export type SectionProps = Record<string, unknown>;

export interface EditReadyMessage {
  type: "deco:edit:ready";
  version: typeof EDIT_PROTOCOL_VERSION;
  keys: string[];
}

export interface EditStartMessage {
  type: "deco:edit:start";
  version: typeof EDIT_PROTOCOL_VERSION;
  sectionIndex: number;
  manifestKey: string;
  /** The section's saved props, without `__resolveType`. */
  props: SectionProps;
  locale: string;
  readOnly: boolean;
  capabilities: string[];
}

export interface EditUpdateMessage {
  type: "deco:edit:update";
  sectionIndex: number;
  props: SectionProps;
}

export interface EditStopMessage {
  type: "deco:edit:stop";
}

export interface EditChangeMessage {
  type: "deco:edit:change";
  sectionIndex: number;
  value: SectionProps;
}

export interface EditErrorMessage {
  type: "deco:edit:error";
  sectionIndex: number;
  message: string;
}

export interface EditPickAssetMessage {
  type: "deco:edit:pick-asset";
  requestId: string;
  accept: EditAssetKind;
}

export interface EditAssetMessage {
  type: "deco:edit:asset";
  requestId: string;
  url: string | null;
}

export type PageToEditorMessage =
  | EditReadyMessage
  | EditChangeMessage
  | EditErrorMessage
  | EditPickAssetMessage;

export type EditorToPageMessage =
  | EditStartMessage
  | EditUpdateMessage
  | EditStopMessage
  | EditAssetMessage;

/** A JSON object: not null, not an array, a plain object (what `structuredClone` of JSON gives). */
function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

const isIndex = (value: unknown): value is number =>
  typeof value === "number" && Number.isInteger(value) && value >= 0;

/** Props as the page may keep them: a plain object without `__resolveType`. */
function isProps(value: unknown): value is SectionProps {
  return isPlainObject(value) && !Object.hasOwn(value, "__resolveType");
}

/**
 * The editor's message, checked, or `null` when `data` isn't one of them. A malformed
 * `capabilities` counts as none (the `start` itself still applies), as the widget host does.
 */
export function parseEditorMessage(data: unknown): EditorToPageMessage | null {
  if (!isPlainObject(data)) return null;
  switch (data.type) {
    case EDIT_MESSAGE.start: {
      const { version, sectionIndex, manifestKey, props, locale, readOnly, capabilities } = data;
      if (
        version !== EDIT_PROTOCOL_VERSION ||
        !isIndex(sectionIndex) ||
        typeof manifestKey !== "string" ||
        manifestKey === "" ||
        !isProps(props) ||
        typeof locale !== "string" ||
        typeof readOnly !== "boolean"
      ) {
        return null;
      }
      return {
        type: EDIT_MESSAGE.start,
        version,
        sectionIndex,
        manifestKey,
        props,
        locale,
        readOnly,
        capabilities: Array.isArray(capabilities)
          ? capabilities.filter((c): c is string => typeof c === "string")
          : [],
      };
    }
    case EDIT_MESSAGE.update: {
      const { sectionIndex, props } = data;
      if (!isIndex(sectionIndex) || !isProps(props)) return null;
      return { type: EDIT_MESSAGE.update, sectionIndex, props };
    }
    case EDIT_MESSAGE.stop:
      return { type: EDIT_MESSAGE.stop };
    case EDIT_MESSAGE.asset: {
      const { requestId, url } = data;
      if (typeof requestId !== "string" || (url !== null && typeof url !== "string")) return null;
      return { type: EDIT_MESSAGE.asset, requestId, url };
    }
    default:
      return null;
  }
}

/**
 * Why `value` can't go out as a `change` (`null` when it can): not a plain object, carries
 * `__resolveType`, isn't JSON, or is bigger than {@link EDIT_MAX_CHANGE_BYTES}.
 */
export function changeProblem(value: unknown): string | null {
  if (!isProps(value)) return "the props must be a plain object without __resolveType";
  let json: string;
  try {
    json = JSON.stringify(value);
  } catch {
    return "the props are not JSON";
  }
  if (new TextEncoder().encode(json).length > EDIT_MAX_CHANGE_BYTES) {
    return `the props are bigger than ${EDIT_MAX_CHANGE_BYTES} bytes`;
  }
  return null;
}

/** The DOM node the editor's wireframe aligned to section `sectionIndex` (`data-deco-section-index`). */
export function sectionSelector(manifestKey: string, sectionIndex: number): string {
  return `[data-manifest-key="${cssString(manifestKey)}"][data-deco-section-index="${sectionIndex}"]`;
}

/** `value` escaped for a double-quoted CSS string. */
function cssString(value: string): string {
  return value
    .replace(/["\\]/g, "\\$&")
    .replace(/[\n\r\f]/g, (c) => `\\${c.charCodeAt(0).toString(16)} `);
}
