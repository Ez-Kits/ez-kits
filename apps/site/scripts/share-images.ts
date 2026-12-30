/** Draws the image that social apps show for each page. */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import satori from "satori";
import sharp from "sharp";
import type { Card } from "../seo.ts";

const site = fileURLToPath(new URL("..", import.meta.url));
const size = { width: 1200, height: 630 };
const font = async (name: string, file: string) => ({
  name,
  data: await readFile(join(site, "fonts", file)),
});

type Node = { type: string; props: Record<string, unknown> };
const box = (style: object, ...children: (Node | string)[]): Node => ({
  type: "div",
  props: {
    style: { display: "flex", ...style },
    children: children.length === 1 ? children[0] : children,
  },
});

/** The logo's shapes, as in SiteLogo.vue. */
const logo = (height: number): Node => ({
  type: "svg",
  props: {
    width: (height * 270) / 424,
    height,
    viewBox: "0 28 270 424",
    children: [
      {
        type: "path",
        props: {
          d: "M75 86H263L250 150H125L114 203H223L211 267H101L88 330H218L206 393H14Z",
          fill: "#12843F",
        },
      },
      {
        type: "path",
        props: {
          d: "M223 37L147 206L92 220L222 205L7 443L110 250L25 255Z",
          fill: "#FFDD1A",
          stroke: "#F0941F",
          "stroke-width": 5,
          "stroke-linejoin": "round",
        },
      },
    ],
  },
});

function titleSize({ title, library }: Card) {
  if (!library) return title.length > 9 ? 136 : 176;
  // A long name, such as useHotKeysManagerContext, cannot break.
  const word = Math.max(...title.split(" ").map((part) => part.length));
  return Math.min(title.length > 16 ? 88 : 104, Math.floor(1480 / word));
}

const layout = (card: Card) =>
  box(
    {
      ...size,
      boxSizing: "border-box",
      flexDirection: "column",
      justifyContent: "space-between",
      padding: "52px 64px 60px",
      color: "#f1f6ff",
      fontFamily: "Text",
    },
    box(
      { alignItems: "center", justifyContent: "space-between", width: "100%" },
      box(
        { alignItems: "center", gap: 18 },
        logo(68),
        box({ fontFamily: "Display", fontSize: 40 }, "Ez Kits"),
      ),
      box({ fontFamily: "Bold", fontSize: 30 }, card.library ?? ""),
    ),
    box(
      { flexDirection: "column", gap: 10 },
      box(
        {
          fontFamily: "Display",
          fontSize: titleSize(card),
          lineHeight: 1.04,
          // The color stops at the box, so it needs room for a y or a g.
          paddingBottom: "0.14em",
          letterSpacing: "-0.035em",
          // Room for the slant of the last letter.
          paddingRight: 24,
          marginLeft: -4,
          backgroundImage: "linear-gradient(100deg, #f2f8ff 30%, #a9bfe6)",
          backgroundClip: "text",
          color: "transparent",
        },
        card.title,
      ),
      box(
        {
          display: "block",
          lineClamp: 2,
          maxWidth: 1000,
          fontSize: 36,
          lineHeight: 1.32,
          color: "#c9d5ea",
        },
        card.text,
      ),
    ),
    box(
      { alignItems: "center", justifyContent: "space-between", width: "100%" },
      box(
        {
          padding: "17px 38px 19px",
          borderRadius: 99,
          background: "#ffd60a",
          color: "#171503",
          fontFamily: "Bold",
          fontSize: 32,
        },
        card.button,
      ),
      box({ fontSize: 30, color: "#c9d5ea" }, "ez-kits.org"),
    ),
  );

export async function drawShareImages(cards: Card[], out: string) {
  const fonts = await Promise.all([
    font("Display", "archivo-display.ttf"),
    font("Text", "archivo-text.ttf"),
    font("Bold", "archivo-bold.ttf"),
  ]);
  const stars = await sharp(join(site, "styles/stars.svg"))
    .resize({ ...size, fit: "cover" })
    .png()
    .toBuffer();
  const galaxy = await sharp(join(site, "public/galaxy.avif"))
    .resize({ width: 1500 })
    .extract({ left: 150, top: 60, ...size })
    .linear(0.95, 0)
    .toBuffer();
  const sky = await sharp({ create: { ...size, channels: 3, background: "#060a14" } })
    .composite([
      { input: galaxy, blend: "screen" },
      { input: stars, blend: "screen" },
    ])
    .png()
    .toBuffer();

  const waiting = [...cards];
  const work = async () => {
    for (let card = waiting.pop(); card; card = waiting.pop()) {
      const svg = await satori(layout(card) as never, { ...size, fonts });
      const file = join(out, "og", `${card.name}.jpg`);
      await mkdir(dirname(file), { recursive: true });
      await writeFile(
        file,
        await sharp(sky)
          .composite([{ input: Buffer.from(svg) }])
          .jpeg({ quality: 84, mozjpeg: true })
          .toBuffer(),
      );
    }
  };
  await Promise.all(Array.from({ length: 4 }, work));
}
