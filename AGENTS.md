# TAMU Canopy exhibit: agent guide

This repository is a Texas A&M University Libraries exhibit built with Canopy, or the template such exhibits start from. Canopy is a static site generator that builds pages from IIIF Collections and Manifests plus MDX files.

This file holds only what is specific to our exhibits. For Canopy itself (component props, `canopy.yml` options, search, theming), read the docs rather than guessing: https://nulib-ds.github.io/canopy/docs/

## Accessibility comes first

Everything we publish must meet WCAG 2.2 Level AA. If a request would break that, say so and offer a version that conforms.

- **Headings:** one `h1` per page, no skipped levels. `<LandingHero>` and `<Interstitials.Hero>` render the page's `h1`, so don't add a `# Heading` to a page that uses one.
- **Images:** describe meaningful images in `alt`. Use `alt=""` only for decoration, or where the same link already has a visible text title.
- **Links and language:** link text names its destination. Mark passages in another language with `lang`.
- **Color:** 4.5:1 for text; 3:1 for large text, icons, control edges and focus rings. Never remove a focus outline.
- **Custom components:** usable by keyboard, with a visible focus and an accessible name. Nothing moves on its own without a pause control.

Canopy tests its own components, not ours. Check anything in `app/components/` by hand. Known issues in Canopy itself: https://github.com/nulib-ds/canopy/blob/main/ACCESSIBILITY.md

## Commands

Use Node 24 (`nvm use` reads `.nvmrc`). An older Node can fail with a misleading Tailwind `Cannot find native binding` error.

- `npm install`: install dependencies
- `npm run dev`: build, then preview at http://localhost:5001
- `npm run build`: production build into `site/`

Builds fetch live IIIF data, so they need network access. There is no test suite: a clean build plus a look at the changed pages is the check. Read the build output, because Canopy reports problems there without failing.

If a manifest changed upstream but the site did not, delete `.cache/iiif/` and rebuild.

## Where things live

| Path | What it is |
| --- | --- |
| `canopy.yml` | Site title, IIIF sources, metadata facets, featured works, search |
| `content/navigation.yml` | Header menu |
| `content/**/*.mdx` | Pages. `_layout.mdx` wraps its folder; `_app.mdx` wraps the site |
| `content/works/_layout.mdx` | Template for every item page; receives `props.manifest` |
| `app/components/` | Our components, registered in `mdx.tsx` |
| `app/styles/_custom.css` | Our styles and the maroon color scale |
| `assets/` | Static files, copied to the site root (`assets/images/a.jpg` becomes `/images/a.jpg`) |

Never edit these:

- `site/` and `.cache/`, which are generated
- `app/styles/aux-chrome.css`, which is generated from Aggie UX; its header comment says how
- anything in `node_modules/`

## Rules for our exhibits

- **Title and menu have one home each.** Set the title only in `canopy.yml` and the menu only in `content/navigation.yml`. `<AUXHeader>` reads both, so don't repeat them in `_app.mdx`.
- **Items come from Digital Collections.** Use Archipelago URLs: `https://digitalcollections.library.tamu.edu/do/<uuid>/metadata/iiifmanifest/default.jsonld` for an item, and `.../metadata/iiifmanifest3collection/default.jsonld` for a collection.
- **No legacy services.** Never add URLs from `api.library.tamu.edu`, for manifests or for images. We are retiring that service.
- **Fix metadata at the source.** If an item's title, date or rights are wrong, report it so the Digital Collections record can be corrected. Don't patch it in the exhibit.
- **Curators' words are theirs.** Don't rewrite, summarize or invent exhibit text, credits, captions or rights statements. If text is missing, ask. Don't publish a placeholder.
- **Internal links are root-relative** (`/about`, not a full URL). Canopy adds the base path at build time. Browser code that fetches files must add the base path itself; `MapWithDateSlider.client.tsx` shows how.
- **Analytics stay on.** `<GoogleAnalytics>` in the `Head` of `content/_app.mdx` tracks every page. Don't remove it, add a second tag, or change the ID unless asked.
- **Keep the header, footer and brand styles the same across exhibits.** If one needs fixing, fix it in `tamulib-dc-labs/tamu-canopy-template` too.
- **Keep importing Canopy as `@canopy-iiif/app`.** That name works in Canopy 2. Moving to `@nulib/canopy` is a separate change, made in the template first.

## Pages

Every page needs `title` and `description` in its frontmatter, and `image` for link previews. List the works a page discusses under `referencedManifests`; `<ReferencedItems>` and `<Slideshow>` both read that list.

```mdx
---
title: "The Jabberwock"
description: "Illustrations of the Jabberwock and Alice's encounter with it."
image: https://digitalcollections.library.tamu.edu/iiif/2/<image-id>/full/!1200,630/0/default.jpg
referencedManifests:
  - https://digitalcollections.library.tamu.edu/do/<uuid>/metadata/iiifmanifest/default.jsonld
---

# The Jabberwock

<Slideshow label="The Jabberwock" />
```

Canopy orders section navigation by file name. If curators want another order, say so before building it; that needs a custom sidebar component.

## Our components

Use what Canopy provides first, then one of these, and write something new last.

| Component | Use it for |
| --- | --- |
| `<LandingHero>` | Homepage banner. Uses a featured work unless `image` is set; give `imageAlt` with `image` |
| `<Slideshow label="...">` | Carousel of the page's `referencedManifests`. `label` names it for screen readers |
| `<BeforeAfter>`, `<OpacityCompare>` | Comparing two images |
| `<MapWithDateSlider>` | Map of works filtered by year. Needs `navPlace` data in the manifests |
| `<StoryMapJS>` | Knight Lab StoryMap embed |
| `<ManifestHomepage>` | Link from a work page back to the item's own homepage |
| `<LogoStrip>` | Logo band with one link |
| `<AUXHeader>`, `<TAMUFooter>` | Site header and footer, already in `_app.mdx` |

To add one, create `Name.tsx` and register it under `components` in `app/components/mdx.tsx`. If it needs `window` or `document`, name it `Name.client.tsx`, register it under `clientComponents`, and touch the DOM only inside effects. Put reusable JSX here, not inline in MDX.

## Before calling a change done

1. `npm run build` finishes, and you have read its warnings.
2. The changed pages look right at desktop and phone widths.
3. Tab through anything interactive you touched.
4. For a new exhibit, no template content remains: sample pages in `content/about/`, Northwestern collections in `canopy.yml`, or `TODO` comments.
5. For a new exhibit, the built `site/index.html` contains the Google Analytics ID.
