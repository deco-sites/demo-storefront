/**
 * Hotspot Banner: an image with pins, each one linking to a product. Hovering or focusing a pin shows
 * a preview card of its product (photo in the linked color, name, color and price). Edited with the
 * `hotspots` site widget (src/widgets.tsx).
 */
import { useState } from "react";
import type { ImageWidget } from "~/types/widgets";
import type { ProductDetailsPage } from "~/vendor/commerce/types";
import { type CardProduct, money, sized, toCard } from "~/sdk/capyProduct";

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

/** What a pin's preview card shows. */
interface PinPreview {
  title: string;
  price: string;
  image?: string;
  color?: string;
  swatch?: string;
}

type ViewProps = Props & { previews: (PinPreview | null)[] };

/** The product handle and color a pin's link names (`/products/<handle>?color=<name>`), if any. */
export function pinTarget(href: string): { handle: string; color?: string } | null {
  let url: URL;
  try {
    url = new URL(href, "https://site.invalid");
  } catch {
    return null;
  }
  const handle = /^\/products\/([^/]+)\/?$/.exec(url.pathname)?.[1];
  if (!handle) return null;
  return {
    handle: decodeURIComponent(handle),
    color: url.searchParams.get("color") ?? undefined,
  };
}

function previewOf(card: CardProduct, color: string | undefined): PinPreview {
  const picked =
    card.colors.find((c) => c.name.toLowerCase() === color?.toLowerCase()) ?? card.colors[0];
  return {
    title: card.title,
    price: money(card.price, card.currency),
    image: sized(picked?.image, 320),
    color: picked?.name,
    swatch: picked?.swatch,
  };
}

/**
 * Runs on the server (.deco/index.ts) with each pin's product, fetched by the handle in its link:
 * one preview per pin, null for a pin whose link names no product the store has.
 */
export function loader(props: Props, pages: (ProductDetailsPage | null)[]): ViewProps {
  const pins = props.banner.pins ?? [];
  return {
    ...props,
    previews: pins.map((pin, i) => {
      const product = pages[i]?.product;
      return product ? previewOf(toCard(product), pinTarget(pin.href)?.color) : null;
    }),
  };
}

export default function HotspotBannerSection({ banner, previews = [] }: ViewProps) {
  const pins = banner.pins ?? [];
  const [open, setOpen] = useState<number | null>(null);
  return (
    <div className="hotspot-sec" data-section="HotspotBanner">
      <div className="wrap">
        <figure style={{ position: "relative", margin: 0 }}>
          {banner.image && (
            <img
              src={banner.image}
              alt=""
              style={{
                display: "block",
                width: "100%",
                height: "auto",
                borderRadius: 18,
              }}
            />
          )}
          {pins.map((pin, index) => {
            const preview = previews[index] ?? null;
            const name = preview?.title ?? pin.label;
            // The accessible name starts with the number shown in the circle (WCAG 2.5.3).
            const label = name ? `${index + 1}. ${name}` : `Pin ${index + 1}`;
            const shown = open === index;
            // The card opens away from the nearest edges, so it stays inside the image.
            const below = pin.y < 45;
            const alignRight = pin.x > 65;
            const alignLeft = pin.x < 35;
            return (
              <div
                key={index}
                style={{
                  position: "absolute",
                  left: `${pin.x}%`,
                  top: `${pin.y}%`,
                  zIndex: shown ? 3 : 2,
                }}
                onMouseEnter={() => setOpen(index)}
                onMouseLeave={() => setOpen((o) => (o === index ? null : o))}
              >
                <a
                  href={pin.href}
                  aria-label={label}
                  onFocus={() => setOpen(index)}
                  onBlur={() => setOpen((o) => (o === index ? null : o))}
                  style={{
                    position: "absolute",
                    left: -16,
                    top: -16,
                    width: 32,
                    height: 32,
                    borderRadius: "50%",
                    background: shown ? "var(--lime, #d0ec1a)" : "#fff",
                    color: shown ? "var(--forest, #07401a)" : "#111",
                    boxShadow: shown
                      ? "0 0 0 6px rgba(208, 236, 26, .35), 0 4px 14px rgba(0,0,0,.35)"
                      : "0 0 0 6px rgba(255,255,255,.35), 0 2px 10px rgba(0,0,0,.35)",
                    display: "grid",
                    placeItems: "center",
                    font: "600 13px/1 system-ui, sans-serif",
                    textDecoration: "none",
                    transition: "background .2s, box-shadow .2s, transform .2s",
                    transform: shown ? "scale(1.08)" : "none",
                  }}
                >
                  {index + 1}
                </a>
                {preview && (
                  <a
                    href={pin.href}
                    tabIndex={-1}
                    aria-hidden={!shown}
                    style={{
                      position: "absolute",
                      [below ? "top" : "bottom"]: 26,
                      left: alignLeft ? -20 : alignRight ? undefined : -110,
                      right: alignRight ? -20 : undefined,
                      width: 220,
                      display: "grid",
                      gridTemplateColumns: "72px 1fr",
                      gap: 12,
                      alignItems: "center",
                      padding: 10,
                      borderRadius: 16,
                      background: "rgba(255,255,255,.96)",
                      backdropFilter: "blur(8px)",
                      boxShadow: "0 12px 32px rgba(0,0,0,.22)",
                      color: "#16150f",
                      textDecoration: "none",
                      opacity: shown ? 1 : 0,
                      pointerEvents: shown ? "auto" : "none",
                      transform: shown ? "translateY(0)" : `translateY(${below ? -6 : 6}px)`,
                      transition: "opacity .18s ease, transform .18s ease",
                    }}
                  >
                    <span
                      style={{
                        width: 72,
                        height: 72,
                        borderRadius: 12,
                        background: "#f3eee2",
                        overflow: "hidden",
                        display: "block",
                      }}
                    >
                      {preview.image && (
                        <img
                          src={preview.image}
                          alt=""
                          loading="lazy"
                          style={{
                            width: "100%",
                            height: "100%",
                            objectFit: "cover",
                          }}
                        />
                      )}
                    </span>
                    <span style={{ display: "grid", gap: 4, minWidth: 0 }}>
                      <span style={{ font: "600 14px/1.25 system-ui, sans-serif" }}>
                        {preview.title}
                      </span>
                      {preview.color && (
                        <span
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: 6,
                            font: "12px/1 system-ui, sans-serif",
                            color: "#676664",
                          }}
                        >
                          {preview.swatch && (
                            <span
                              style={{
                                width: 10,
                                height: 10,
                                borderRadius: "50%",
                                background: preview.swatch,
                                boxShadow: "inset 0 0 0 1px rgba(0,0,0,.15)",
                              }}
                            />
                          )}
                          {preview.color}
                        </span>
                      )}
                      <span style={{ font: "600 14px/1 system-ui, sans-serif" }}>
                        {preview.price}
                      </span>
                      <span
                        style={{
                          font: "500 12px/1 system-ui, sans-serif",
                          color: "#07401a",
                        }}
                      >
                        View product →
                      </span>
                    </span>
                  </a>
                )}
              </div>
            );
          })}
        </figure>
      </div>
    </div>
  );
}
