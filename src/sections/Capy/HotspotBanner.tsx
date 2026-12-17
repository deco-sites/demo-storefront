/** Hotspot Banner: an image with pins, each one linking to a product. Edited with the `hotspots` site widget. */
import type { ImageWidget } from "~/types/widgets";

/** A pin on the image: where it sits, in % of the image's width and height. */
export interface HotspotPin {
  /** @title Horizontal (%) */
  x: number;
  /** @title Vertical (%) */
  y: number;
  /** @title Product link */
  href: string;
  /** @title Label */
  label?: string;
}

/**
 * @title Banner with pins
 * @widget hotspots
 */
export interface HotspotBanner {
  /** @title Image */
  image: ImageWidget;
  /** @title Pins */
  pins: HotspotPin[];
}

// The editor shows a widget on a field, not on a section's own props: the banner is one field.
export interface Props {
  /** @title Banner */
  banner: HotspotBanner;
}

export default function HotspotBannerSection({ banner }: Props) {
  const pins = banner.pins ?? [];
  return (
    <div className="wrap" data-section="HotspotBanner">
      <figure style={{ position: "relative", margin: 0 }}>
        {banner.image && (
          <img
            src={banner.image}
            alt=""
            style={{ display: "block", width: "100%", height: "auto" }}
          />
        )}
        {pins.map((pin, index) => (
          <a
            key={index}
            href={pin.href}
            aria-label={pin.label || `Pin ${index + 1}`}
            title={pin.label}
            style={{
              position: "absolute",
              left: `${pin.x}%`,
              top: `${pin.y}%`,
              width: 28,
              height: 28,
              marginLeft: -14,
              marginTop: -14,
              borderRadius: "50%",
              background: "#fff",
              boxShadow: "0 2px 10px rgba(0,0,0,.35)",
              display: "grid",
              placeItems: "center",
              font: "600 13px/1 system-ui, sans-serif",
              color: "#111",
              textDecoration: "none",
            }}
          >
            {index + 1}
          </a>
        ))}
      </figure>
    </div>
  );
}
