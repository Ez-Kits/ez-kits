// Set by Cloudflare Pages builds. Every other build targets the "ez-kits" Worker.
const isCloudflarePages = !!process.env.CF_PAGES;

// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
	modules: [
		"@nuxt/image",
		"@nuxt/icon",
		"@nuxt/fonts",
		"@nuxt/eslint",
		"@nuxt/ui",
		"@nuxtjs/mdc",
		"nuxt-og-image",
	],
	css: ["~/assets/css/main.css"],
	compatibilityDate: "2024-11-01",
	devtools: { enabled: true },
	experimental: {
		typedPages: true,
	},
	components: {
		// only these are resolved by name, at runtime, by MDCRenderer
		dirs: [
			{ path: "~/components/prose", global: true },
			{ path: "~/components/mdc", global: true },
			"~/components",
		],
	},
	mdc: {
		headings: {
			anchorLinks: true,
		},
	},
	nitro: {
		// explicit: nuxt-og-image doesn't see the preset Nitro auto-detects in CI,
		// so it asks for the native takumi renderer instead of the wasm one
		preset: isCloudflarePages ? "cloudflare-pages" : "cloudflare-module",
		cloudflare: {
			nodeCompat: true,
			// generates the config that `wrangler deploy` reads
			deployConfig: !isCloudflarePages,
			wrangler: isCloudflarePages
				? undefined
				: {
						name: "ez-kits",
						workers_dev: true,
						// required by `wrangler preview`, which builds pull requests
						previews: {},
					},
		},
	},
	routeRules: {
		// not "/**/docs/**": a mid-path ** matches nothing on the server but everything on the client
		"/*/*/docs/**": {
			isr: 3600,
		},
	},
	site: {
		url: "https://ez-kits.org",
		name: "Ez Kits",
	},
	app: {
		head: {
			link: [{ rel: "icon", type: "image/x-icon", href: "/favicon.ico" }],
		},
	},
});
