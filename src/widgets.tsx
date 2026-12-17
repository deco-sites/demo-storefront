// The site's form widgets, by the name a type's `@widget` gives. The deco Editor frames
// /deco/widgets/<name> (src/routes/deco/widgets/$name.tsx) above the field's default form.
import { defineWidget } from "@decocms/blocks/widget";
import type { HotspotBanner } from "./sections/Capy/HotspotBanner";

const round = (n: number) => Math.round(n * 10) / 10;

/** Click the image to add a pin there (x/y in %); click a pin to remove it. The form below edits each pin's link. */
const hotspots = defineWidget<HotspotBanner>(({ value, onChange, readOnly }) => {
  if (!value?.image) {
    return (
      <p style={{ font: "14px system-ui, sans-serif", margin: 8 }}>
        Choose the image in the form below, then click it to add pins.
      </p>
    );
  }
  const pins = value.pins ?? [];
  return (
    <div
      style={{
        position: "relative",
        userSelect: "none",
        cursor: readOnly ? "default" : "crosshair",
      }}
    >
      <img
        src={value.image}
        alt=""
        draggable={false}
        style={{ display: "block", width: "100%", height: "auto" }}
        onClick={(event) => {
          if (readOnly) return;
          const box = event.currentTarget.getBoundingClientRect();
          const x = round(((event.clientX - box.left) / box.width) * 100);
          const y = round(((event.clientY - box.top) / box.height) * 100);
          onChange({ ...value, pins: [...pins, { x, y, href: "/" }] });
        }}
      />
      {pins.map((pin, index) => (
        <button
          key={index}
          type="button"
          disabled={readOnly}
          title="Remove this pin"
          onClick={() => onChange({ ...value, pins: pins.filter((_, i) => i !== index) })}
          style={{
            position: "absolute",
            left: `${pin.x}%`,
            top: `${pin.y}%`,
            width: 28,
            height: 28,
            marginLeft: -14,
            marginTop: -14,
            borderRadius: "50%",
            border: "2px solid #07401a",
            background: "#d0ec1a",
            color: "#07401a",
            font: "700 13px/1 system-ui, sans-serif",
            cursor: readOnly ? "default" : "pointer",
          }}
        >
          {index + 1}
        </button>
      ))}
    </div>
  );
});

export const widgets = { hotspots };
