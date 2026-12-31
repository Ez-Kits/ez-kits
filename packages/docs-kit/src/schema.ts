import { z } from "zod";

export const frameworks = ["react", "vue", "solid"] as const;
export type Framework = (typeof frameworks)[number];
export const frameworkNames: Record<Framework, string> = {
  react: "React",
  vue: "Vue",
  solid: "Solid",
};

const framework = z.enum(frameworks);
const pagePath = z
  .string()
  .regex(
    /^[a-z0-9-]+(\/[a-z0-9-]+)*$/,
    "Use a path such as guides/sequences, without .md",
  );

/** `docs/docs.json` in a library's repository. */
export const docsConfigSchema = z.strictObject({
  $schema: z.string().optional(),
  /** Without "Ez", which the site adds on the library's own pages. */
  name: z
    .string()
    .min(1)
    .regex(/^(?!Ez\b)/, 'Leave out "Ez". The site adds it where it belongs.'),
  description: z.string().min(1).max(200),
  /** What the library's home page says, besides its name and description. */
  home: z.strictObject({
    /** Says what the library is to someone who found it in a search engine. */
    headline: z.string().min(1).max(50),
    highlights: z
      .array(
        z.strictObject({
          title: z.string().min(1).max(30),
          text: z.string().min(1).max(120),
          /** The page that tells more. Every framework needs to have it. */
          page: pagePath,
        }),
      )
      .min(2)
      .max(6),
  }),
  /** Shown beside the library's name, for example "0.5 alpha". */
  status: z.string().min(1),
  /** npm name, with {framework} where the framework goes. */
  package: z.string().min(1),
  repository: z.url(),
  frameworks: z.array(framework).min(1),
  /**
   * For a library whose docs differ by platform, such as web and iOS. Each docs
   * page gets a switcher, and the sidebar shows the groups of one platform.
   */
  platforms: z
    .array(z.strictObject({ id: z.string().regex(/^[a-z0-9-]+$/), name: z.string().min(1).max(20) }))
    .min(2)
    .optional(),
  sidebar: z
    .array(
      z.strictObject({
        title: z.string().min(1),
        /** Ids from `platforms`. Leave out for a group that every platform has. */
        platforms: z.array(z.string()).min(1).optional(),
        pages: z.array(pagePath).min(1),
      }),
    )
    .min(1),
  /** Old page path to new page path, applied for every framework. */
  redirects: z.record(z.string(), pagePath).default({}),
});
export type DocsConfig = z.infer<typeof docsConfigSchema>;

/** The platforms that see a sidebar group. Empty for a library without platforms. */
export const platformsOf = (
  group: { platforms?: string[] },
  platforms: { id: string }[] = [],
) => group.platforms ?? platforms.map(({ id }) => id);

/** The block at the top of every page. */
export const frontmatterSchema = z.strictObject({
  title: z.string().min(1).max(60),
  /** A shorter title for the sidebar, such as "Accounts" for "Accounts on iOS". */
  sidebarTitle: z.string().min(1).max(60).optional(),
  description: z.string().min(1).max(200),
  /** Leave out when the page covers every framework of the library. */
  frameworks: z.array(framework).min(1).optional(),
  /**
   * Every guide ends with a live demo that runs its code. Set to false for a
   * guide without code to run, such as a list of errors.
   */
  demo: z.literal(false).optional(),
  /** Pages whose code this page's code needs, such as the installation. */
  buildsOn: z.array(pagePath).min(1).optional(),
});
export type Frontmatter = z.infer<typeof frontmatterSchema>;
