// The site's form widgets, by the name a type's `@widget` gives. The deco Editor frames
// /deco/widgets/<name> (src/routes/deco/widgets/$name.tsx) in place of the field's default form,
// so a widget edits every field of its value. They are styled to read as part of the editor's
// form (its colors, radii and type scale), not as part of the storefront.
import { defineWidget } from "@decocms/blocks/widget";
import { useRef, useState, type CSSProperties, type ReactNode } from "react";
import { flushSync } from "react-dom";
import type { HotspotBanner, HotspotPin } from "./sections/Capy/HotspotBanner";

// The editor's light theme.
const ui = {
  fg: "#0a0a09",
  muted: "#676664",
  subtle: "#a4a3a1",
  border: "#edecea",
  input: "#e4e3e1",
  card: "#fffffd",
  soft: "#f5f4f2",
  lime: "#d0ec1a",
  forest: "#07401a",
  danger: "#df2225",
  font: 'Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif',
};

const TEXT = {
  en: {
    image: "Image",
    choose: "Choose image",
    change: "Change image",
    choosing: "Choosing…",
    empty: "No image yet",
    hint: "Click the image to add a pin. Drag a pin to move it.",
    pins: "Pins",
    noPins: "No pins yet. Click the image to add one.",
    pin: "Pin",
    name: "Name",
    namePlaceholder: "Product name",
    link: "Link",
    remove: "Remove pin",
    move: "drag to move",
  },
  pt: {
    image: "Imagem",
    choose: "Escolher imagem",
    change: "Trocar imagem",
    choosing: "Escolhendo…",
    empty: "Nenhuma imagem ainda",
    hint: "Clique na imagem para adicionar um pin. Arraste um pin para mover.",
    pins: "Pins",
    noPins: "Nenhum pin ainda. Clique na imagem para adicionar.",
    pin: "Pin",
    name: "Nome",
    namePlaceholder: "Nome do produto",
    link: "Link",
    remove: "Remover pin",
    move: "arraste para mover",
  },
};

const round = (n: number) => Math.round(Math.min(100, Math.max(0, n)) * 10) / 10;

const label: CSSProperties = { fontSize: 13, fontWeight: 500, color: ui.muted };
const secondaryButton: CSSProperties = {
  font: `500 13px/1 ${ui.font}`,
  color: ui.fg,
  background: ui.card,
  border: `1px solid ${ui.input}`,
  borderRadius: 10,
  height: 32,
  padding: "0 12px",
  display: "inline-flex",
  alignItems: "center",
  gap: 6,
  cursor: "pointer",
};
const textInput: CSSProperties = {
  font: `14px ${ui.font}`,
  color: ui.fg,
  background: ui.card,
  border: `1px solid ${ui.input}`,
  borderRadius: 10,
  height: 36,
  padding: "0 10px",
  width: "100%",
  boxSizing: "border-box",
  outline: "none",
};

function Icon({ d, size = 15 }: { d: string; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={d} />
    </svg>
  );
}
const IMAGE_ICON =
  "M4 16l4.6-4.6a2 2 0 0 1 2.8 0L16 16m-2-2 1.6-1.6a2 2 0 0 1 2.8 0L20 14M6 20h12a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2z";
const TRASH_ICON = "M4 7h16M10 11v6M14 11v6M5 7l1 12a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2l1-12M9 7V4h6v3";

function Section({
  title,
  count,
  children,
}: {
  title: string;
  count?: number;
  children: ReactNode;
}) {
  return (
    <section style={{ display: "grid", gap: 8 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <span style={label}>{title}</span>
        {count !== undefined && (
          <span
            style={{
              fontSize: 12,
              color: ui.muted,
              background: ui.soft,
              borderRadius: 999,
              padding: "1px 7px",
            }}
          >
            {count}
          </span>
        )}
      </div>
      {children}
    </section>
  );
}

function Badge({ n, size = 22 }: { n: number; size?: number }) {
  return (
    <span
      style={{
        width: size,
        height: size,
        borderRadius: "50%",
        background: ui.lime,
        color: ui.forest,
        border: `2px solid ${ui.forest}`,
        display: "inline-grid",
        placeItems: "center",
        font: `700 12px/1 ${ui.font}`,
        boxSizing: "border-box",
        flex: "none",
      }}
    >
      {n}
    </span>
  );
}

/**
 * The banner's image and its pins. Choose the image (the editor's asset picker, with upload),
 * click the image to add a pin, drag a pin to move it, and give each pin its name and link.
 */
const hotspots = defineWidget<HotspotBanner>(({ value, onChange, readOnly, pickAsset, locale }) => {
  const t = locale.toLowerCase().startsWith("pt") ? TEXT.pt : TEXT.en;

  // The latest value: an editor `init` can arrive while the picker is open, so the next value is
  // built from this, never from the render that started the pick.
  const latest = useRef(value);
  latest.current = value;
  const save = (next: Partial<HotspotBanner>) =>
    onChange({ image: "", pins: [], ...latest.current, ...next });
  const pins = value?.pins ?? [];
  const setPin = (index: number, patch: Partial<HotspotPin>) =>
    save({
      pins: (latest.current?.pins ?? []).map((p, i) => (i === index ? { ...p, ...patch } : p)),
    });

  const [picking, setPicking] = useState(false);
  const choose = useRef<HTMLButtonElement>(null);
  const pick = async () => {
    setPicking(true);
    const url = await pickAsset({ accept: "image" });
    flushSync(() => setPicking(false));
    choose.current?.focus();
    if (url) save({ image: url });
  };

  // While dragging, the pin moves locally; the value is saved once, on release.
  const box = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState<{
    index: number;
    x: number;
    y: number;
  } | null>(null);
  const at = (event: { clientX: number; clientY: number }) => {
    const r = box.current!.getBoundingClientRect();
    return {
      x: round(((event.clientX - r.left) / r.width) * 100),
      y: round(((event.clientY - r.top) / r.height) * 100),
    };
  };

  const chooseButton = (
    <button
      ref={choose}
      type="button"
      style={secondaryButton}
      disabled={readOnly || picking}
      onClick={pick}
    >
      <Icon d={IMAGE_ICON} />
      {picking ? t.choosing : value?.image ? t.change : t.choose}
    </button>
  );

  return (
    <div
      style={{
        font: `14px/1.45 ${ui.font}`,
        color: ui.fg,
        display: "grid",
        gap: 18,
        padding: 1,
      }}
    >
      <Section title={t.image}>
        {value?.image ? (
          <div
            style={{
              border: `1px solid ${ui.input}`,
              borderRadius: 14,
              background: ui.card,
              overflow: "hidden",
            }}
          >
            <div
              ref={box}
              style={{
                position: "relative",
                userSelect: "none",
                cursor: readOnly ? "default" : "crosshair",
                background: ui.soft,
              }}
              onClick={(event) => {
                if (readOnly || event.target !== event.currentTarget.firstChild) return;
                const { x, y } = at(event);
                save({
                  pins: [...(latest.current?.pins ?? []), { x, y, href: "/", label: "" }],
                });
              }}
            >
              <img
                src={value.image}
                alt=""
                draggable={false}
                style={{ display: "block", width: "100%", height: "auto" }}
              />
              {pins.map((pin, index) => {
                const p = drag?.index === index ? drag : pin;
                return (
                  <button
                    key={index}
                    type="button"
                    disabled={readOnly}
                    title={pin.label || `${t.pin} ${index + 1}`}
                    aria-label={`${t.pin} ${index + 1}: ${t.move}`}
                    onPointerDown={(event) => {
                      if (readOnly) return;
                      event.currentTarget.setPointerCapture(event.pointerId);
                      setDrag({ index, ...at(event) });
                    }}
                    onPointerMove={(event) =>
                      drag?.index === index && setDrag({ index, ...at(event) })
                    }
                    onPointerUp={() => {
                      if (drag?.index === index) setPin(index, { x: drag.x, y: drag.y });
                      setDrag(null);
                    }}
                    style={{
                      position: "absolute",
                      left: `${p.x}%`,
                      top: `${p.y}%`,
                      transform: "translate(-50%, -50%)",
                      padding: 0,
                      border: 0,
                      background: "none",
                      borderRadius: "50%",
                      boxShadow: "0 2px 8px rgba(0,0,0,.35)",
                      cursor: readOnly ? "default" : drag?.index === index ? "grabbing" : "grab",
                      touchAction: "none",
                    }}
                  >
                    <Badge n={index + 1} size={26} />
                  </button>
                );
              })}
            </div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 10,
                padding: "10px 12px",
                borderTop: `1px solid ${ui.border}`,
              }}
            >
              <span
                style={{
                  fontSize: 13,
                  fontWeight: 500,
                  minWidth: 0,
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}
              >
                {value.image.split("/").pop()}
              </span>
              {chooseButton}
            </div>
          </div>
        ) : (
          <div
            style={{
              border: `1px dashed ${ui.input}`,
              borderRadius: 14,
              padding: "28px 12px",
              display: "grid",
              justifyItems: "center",
              gap: 10,
              color: ui.muted,
              fontSize: 13,
            }}
          >
            <Icon d={IMAGE_ICON} size={22} />
            {t.empty}
            {chooseButton}
          </div>
        )}
        {value?.image && !readOnly && (
          <span style={{ fontSize: 12.5, color: ui.muted }}>{t.hint}</span>
        )}
      </Section>

      <Section title={t.pins} count={pins.length}>
        {pins.length === 0 ? (
          <div
            style={{
              fontSize: 13,
              color: ui.muted,
              background: ui.soft,
              borderRadius: 12,
              padding: "12px 14px",
            }}
          >
            {t.noPins}
          </div>
        ) : (
          <ol
            style={{
              margin: 0,
              padding: 0,
              listStyle: "none",
              display: "grid",
              gap: 8,
            }}
          >
            {pins.map((pin, index) => (
              <li
                key={index}
                style={{
                  border: `1px solid ${ui.border}`,
                  borderRadius: 12,
                  background: ui.card,
                  padding: 12,
                  display: "grid",
                  gap: 10,
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <Badge n={index + 1} />
                  <span
                    style={{
                      fontWeight: 500,
                      flex: 1,
                      minWidth: 0,
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {pin.label || `${t.pin} ${index + 1}`}
                  </span>
                  <button
                    type="button"
                    disabled={readOnly}
                    title={t.remove}
                    aria-label={`${t.remove} ${index + 1}`}
                    onClick={() =>
                      save({
                        pins: (latest.current?.pins ?? []).filter((_, i) => i !== index),
                      })
                    }
                    style={{
                      ...secondaryButton,
                      width: 32,
                      padding: 0,
                      justifyContent: "center",
                      color: ui.muted,
                      border: "1px solid transparent",
                      background: "none",
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.color = ui.danger)}
                    onMouseLeave={(e) => (e.currentTarget.style.color = ui.muted)}
                  >
                    <Icon d={TRASH_ICON} />
                  </button>
                </div>
                <label style={{ display: "grid", gap: 4 }}>
                  <span style={label}>{t.name}</span>
                  <input
                    style={textInput}
                    placeholder={t.namePlaceholder}
                    value={pin.label ?? ""}
                    readOnly={readOnly}
                    onChange={(event) => setPin(index, { label: event.target.value })}
                  />
                </label>
                <label style={{ display: "grid", gap: 4 }}>
                  <span style={label}>{t.link}</span>
                  <input
                    style={textInput}
                    placeholder="/products/…"
                    value={pin.href}
                    readOnly={readOnly}
                    onChange={(event) => setPin(index, { href: event.target.value })}
                  />
                </label>
              </li>
            ))}
          </ol>
        )}
      </Section>
    </div>
  );
});

export const widgets = { hotspots };
