// The site's form widgets, by the name a type's `@widget` gives. The deco Editor frames
// /deco/widgets/<name> (src/routes/deco/widgets/$name.tsx) in place of the field's default form,
// so a widget edits every field of its value.
import { defineWidget } from "@decocms/blocks/widget";
import { useRef, useState, type CSSProperties } from "react";
import { flushSync } from "react-dom";
import type { HotspotBanner, HotspotPin } from "./sections/Capy/HotspotBanner";

const round = (n: number) => Math.round(Math.min(100, Math.max(0, n)) * 10) / 10;

const font: CSSProperties = {
  font: "13px/1.4 system-ui, -apple-system, sans-serif",
  color: "#16150f",
};
const button: CSSProperties = {
  font: "600 12px/1 system-ui, sans-serif",
  border: "1px solid #e6e4dc",
  background: "#fff",
  borderRadius: 8,
  padding: "7px 10px",
  cursor: "pointer",
};
const input: CSSProperties = {
  font: "13px system-ui, sans-serif",
  border: "1px solid #e6e4dc",
  borderRadius: 8,
  padding: "6px 8px",
  width: "100%",
  boxSizing: "border-box",
};

/**
 * The banner's image and its pins. Choose the image (the editor's asset picker, with upload),
 * click the image to add a pin, drag a pin to move it, and give each pin its link and label.
 */
const hotspots = defineWidget<HotspotBanner>(({ value, onChange, readOnly, pickAsset }) => {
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

  return (
    <div style={{ ...font, display: "grid", gap: 10, padding: 2 }}>
      <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
        <button
          ref={choose}
          type="button"
          style={button}
          disabled={readOnly || picking}
          onClick={pick}
        >
          {picking ? "Choosing…" : value?.image ? "Change image" : "Choose image"}
        </button>
        {value?.image && (
          <span
            style={{
              color: "#7d796f",
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            {value.image.split("/").pop()}
          </span>
        )}
      </div>

      {value?.image ? (
        <div
          ref={box}
          style={{
            position: "relative",
            userSelect: "none",
            cursor: readOnly ? "default" : "crosshair",
            borderRadius: 8,
            overflow: "hidden",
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
                title={pin.label || `Pin ${index + 1}`}
                aria-label={`Pin ${index + 1}: drag to move`}
                onPointerDown={(event) => {
                  if (readOnly) return;
                  event.currentTarget.setPointerCapture(event.pointerId);
                  setDrag({ index, ...at(event) });
                }}
                onPointerMove={(event) => drag?.index === index && setDrag({ index, ...at(event) })}
                onPointerUp={() => {
                  if (drag?.index === index) setPin(index, { x: drag.x, y: drag.y });
                  setDrag(null);
                }}
                style={{
                  position: "absolute",
                  left: `${p.x}%`,
                  top: `${p.y}%`,
                  width: 28,
                  height: 28,
                  marginLeft: -14,
                  marginTop: -14,
                  borderRadius: "50%",
                  border: "2px solid #07401a",
                  background: "#d0ec1a",
                  color: "#07401a",
                  font: "700 13px/1 system-ui, sans-serif",
                  cursor: readOnly ? "default" : "grab",
                  touchAction: "none",
                }}
              >
                {index + 1}
              </button>
            );
          })}
        </div>
      ) : (
        <p style={{ margin: 0, color: "#7d796f" }}>Choose an image, then click it to add pins.</p>
      )}

      {pins.length > 0 && (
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
                display: "grid",
                gridTemplateColumns: "24px 1fr 1fr auto",
                gap: 6,
                alignItems: "center",
              }}
            >
              <strong style={{ textAlign: "center" }}>{index + 1}</strong>
              <input
                style={input}
                placeholder="Label"
                aria-label={`Label of pin ${index + 1}`}
                value={pin.label ?? ""}
                readOnly={readOnly}
                onChange={(event) => setPin(index, { label: event.target.value })}
              />
              <input
                style={input}
                placeholder="/products/…"
                aria-label={`Link of pin ${index + 1}`}
                value={pin.href}
                readOnly={readOnly}
                onChange={(event) => setPin(index, { href: event.target.value })}
              />
              <button
                type="button"
                style={button}
                disabled={readOnly}
                aria-label={`Remove pin ${index + 1}`}
                onClick={() =>
                  save({
                    pins: (latest.current?.pins ?? []).filter((_, i) => i !== index),
                  })
                }
              >
                Remove
              </button>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
});

export const widgets = { hotspots };
