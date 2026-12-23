# Next.js adapter contract

The Next.js adapter must give the same site from the same site manifest as the WordPress adapter: same pages and
sections, same design tokens and the same HTML class names, so the component CSS is shared. Everything below is
**planned**; only `@grepic/spec` exists.

| Contract (spec) | WordPress adapter (done) | Next.js adapter (planned) |
|---|---|---|
| Design preset + overrides | PHP `Presets` + `TokenCompiler` | `@grepic/spec` (done and tested) → CSS in the root layout |
| Component contract | dynamic block `grepic/<id>` | React server component per contract (`components/<id>.tsx`), props typed from the props schema, same `gc-<id>` / `gc-<id>--<variant>` classes |
| Content (services, projects, …) | custom post types | headless: WordPress REST `grepic/v1` or Drupal JSON:API, chosen by environment variables |
| Site manifest v1 | wizard + applier | build reads the manifest for pages, navigation and design; routes from `pages[].slug` |
| Leads | admin-post / REST with honeypot, signed token, rate limit | server action posting to the CMS endpoint; no secrets in the browser |
| SEO and structured data | `Seo`, `JsonLd` | `generateMetadata`, same JSON-LD shapes, sitemap and robots from the manifest |
| Deployment | ZIP, WP-CLI | Docker image and Node.js hosting |

This repository is public: it must only hold the open contract and fictional demo data. Client data, tender
documents and keys stay in private places.
