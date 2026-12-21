/**
 * Guards for the static site shell: the head tags of index.html (title,
 * description, theme color, favicon, apple-touch-icon, Open Graph and
 * Twitter cards) and the brand assets they reference. Everything is checked
 * against the source files, before the build: a missing or wrong tag only
 * shows up later, in a browser tab or a link preview.
 */

import { describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * Repo root: index.html and public/ live there. Vitest runs from the
 * project root; import.meta.url is not usable here because the jsdom
 * environment rewrites it to the dev server's http URL.
 */
const ROOT = process.cwd();

const doc = new DOMParser().parseFromString(
  readFileSync(join(ROOT, "index.html"), "utf8"),
  "text/html",
);

/** The content of a meta tag by name or property, or null. */
function meta(attr: "name" | "property", key: string): string | null {
  return (
    doc.querySelector(`meta[${attr}="${key}"]`)?.getAttribute("content") ?? null
  );
}

/** PNG dimensions from the IHDR header, or null if the file is not a PNG. */
function pngSize(path: string): { width: number; height: number } | null {
  const buf = readFileSync(path);
  const magic = [0x89, 0x50, 0x4e, 0x47];
  for (let i = 0; i < magic.length; i++) if (buf[i] !== magic[i]) return null;
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}

const SITE = "https://teige.dev/fishdoku/";

describe("site: index.html head", () => {
  it("has a title, a description and a theme color", () => {
    expect(doc.querySelector("title")?.textContent).toBe("Fishdoku");
    const description = meta("name", "description");
    expect(description).not.toBeNull();
    expect(description!.length).toBeGreaterThan(40);
    expect(meta("name", "theme-color")).toBe("#12657a");
  });

  it("links a favicon and an apple-touch-icon that exist on disk", () => {
    // SVG first, PNG fallback second: Safari before 26 ignores SVG icons.
    const icons = doc.querySelectorAll('link[rel="icon"]');
    expect(icons.length).toBe(2);
    expect(icons[0]?.getAttribute("href")).toBe("./favicon.svg");
    expect(icons[0]?.getAttribute("type")).toBe("image/svg+xml");
    expect(icons[1]?.getAttribute("href")).toBe("./icon-512.png");
    expect(icons[1]?.getAttribute("type")).toBe("image/png");
    const favicon = join(ROOT, "public/favicon.svg");
    expect(existsSync(favicon)).toBe(true);
    expect(readFileSync(favicon, "utf8")).toContain("<svg");

    expect(
      doc.querySelector('link[rel="apple-touch-icon"]')?.getAttribute("href"),
    ).toBe("./icon-512.png");
    const icon = pngSize(join(ROOT, "public/icon-512.png"));
    expect(icon).not.toBeNull();
    expect(icon!.width).toBe(512);
    expect(icon!.height).toBe(512);
  });

  it("carries Open Graph tags with absolute site URLs", () => {
    expect(meta("property", "og:type")).toBe("website");
    expect(meta("property", "og:site_name")).toBe("Fishdoku");
    expect(meta("property", "og:title")).toBe(
      "Fishdoku — a daily fish logic puzzle",
    );
    expect(meta("property", "og:description")).not.toBeNull();
    expect(meta("property", "og:url")).toBe(SITE);
    expect(meta("property", "og:image")).toBe(`${SITE}og-image.png`);
  });

  it("ships the og image at the size the tags claim", () => {
    const size = pngSize(join(ROOT, "public/og-image.png"));
    expect(size).not.toBeNull();
    expect(size!.width).toBe(Number(meta("property", "og:image:width")));
    expect(size!.height).toBe(Number(meta("property", "og:image:height")));
    expect(size!.width).toBe(1200);
    expect(size!.height).toBe(630);
  });

  it("carries a Twitter summary_large_image card", () => {
    expect(meta("name", "twitter:card")).toBe("summary_large_image");
    expect(meta("name", "twitter:title")).toBe(
      "Fishdoku — a daily fish logic puzzle",
    );
    expect(meta("name", "twitter:description")).not.toBeNull();
    expect(meta("name", "twitter:image")).toBe(`${SITE}og-image.png`);
  });
});