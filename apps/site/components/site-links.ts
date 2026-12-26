import homes from "@/generated/homes.json";

export const siteLinks = homes.map(({ slug, name }) => ({
  slug,
  name,
  href: `/${slug}`,
}));
