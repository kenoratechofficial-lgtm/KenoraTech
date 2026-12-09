# KenoraTech Leadership and SEO

## Public executive identity

The public executive profile is `/leadership/raj-patel`. The About page presents Raj R. Patel separately from the ordinary team section, and the homepage, footer, FAQ and sitemap link to the leadership profile. Public details use the supplied name, Founder & CEO designation, Valsad location, sole-proprietorship structure, biography, philosophy and vision. No awards, qualifications, employment history, partnerships or founding dates are asserted.

The profile photo, cover photo and signature are optional. Without a portrait the pages render an initials treatment. Empty social profiles are omitted. The supplied CEO message is stored with status `draft` and is not rendered until an administrator explicitly publishes it.

## Data and admin architecture

- MongoDB collection: `leadership_profiles`, one document with slug `raj-patel`.
- Image storage: MongoDB GridFS bucket `leadership_images`.
- Admin page: `/admin/leadership`, linked from the existing admin sidebar and protected by the existing `ADMIN_TOKEN` flow.
- Admin API: `/api/admin/leadership`; it reads and saves the single profile and accepts authenticated image uploads. Image files are limited to JPG, PNG and WebP, checked against their file signature, and capped at 8 MB.
- Public page rendering: homepage, About and executive profile read the published record on the server. If the database is not configured, the public pages use the official profile details supplied for this implementation; admin edits require a working database.
- Publication: the executive page is public only when the profile is Published and visibility is enabled. The CEO message has its own Draft/Published setting.
- Profile management includes name, designation, portrait, cover, biography, message, signature, philosophy, vision, responsibilities, expertise, LinkedIn/GitHub links with an ownership-confirmed flag, SEO title/description, visibility and publication status. The public page and Person `sameAs` data include only links explicitly marked verified; changing a URL clears its verification. Replaced image files are removed from GridFS when the profile is saved.

Configure the existing `MONGODB_URI`, `MONGODB_DB` and `ADMIN_TOKEN` environment variables in the deployment environment. The feature uses the existing MongoDB backend; it does not introduce another service. Do not put database credentials or the admin token in public files.

The site uses `https://www.kenoratech.com/` as its canonical origin for the new structured data, canonical links, sitemap and robots file. Configure the production hostname/Cloudflare redirect so `www.kenoratech.com` serves the application consistently. MongoDB and GridFS routes use the Node.js runtime already used by this project. A Cloudflare deployment must run the existing Next.js Node-compatible server/runtime and provide outbound MongoDB connectivity; verify that runtime support with the selected Cloudflare adapter before deployment.

## Structured data and SEO

The root layout outputs one `Organization` and one `WebSite` node using stable identifiers:

- Organization: `https://www.kenoratech.com/#organization`
- WebSite: `https://www.kenoratech.com/#website`
- Person: `https://www.kenoratech.com/leadership/raj-patel#person`

The Organization node uses supported properties including `founder`, `employee`, `legalForm`, contact details and `PostalAddress`. It does not use a non-existent CEO property. The About page adds an `AboutPage`, the public CEO page adds a `ProfilePage`, and each page links the same Person and Organization identifiers and includes a `BreadcrumbList`. The FAQ page emits its existing `FAQPage` data plus the leadership questions. Person social profiles are included only when saved in admin. All page-specific SEO and JSON-LD are rendered on the server.

The canonical profile title and description begin with the supplied text and can be managed in the admin panel. Open Graph and Twitter metadata use the portrait when available and the company logo otherwise. `/sitemap.xml` includes the executive route only when its profile is public; `/robots.txt` points to that sitemap.

### IndexNow status

Automatic IndexNow submission is not enabled. The protocol requires a public verification file containing its site key. Automatic submission and a public key route were rejected during implementation review because they would publish credential-like key material, conflicting with the brief's instruction not to expose API keys. Do not add a key to a public bundle or environment dump. Bing Webmaster Tools supports manual sitemap and URL submission in the meantime.

## Search engine submission after deployment

Search engines decide when to crawl and index submitted URLs. Submission does not guarantee indexing or an immediate correction to a search result.

### Google Search Console

1. Open [Google Search Console](https://search.google.com/search-console/) and add the `kenoratech.com` Domain property (it covers both `www` and the apex host) or the `https://www.kenoratech.com/` URL-prefix property.
2. Follow Google's [site ownership verification](https://support.google.com/webmasters/answer/9008080) flow. For a Domain property, add the supplied DNS TXT record at the authoritative DNS provider and wait for verification.
3. Open the [Sitemaps report](https://support.google.com/webmasters/answer/7451001) and submit `https://www.kenoratech.com/sitemap.xml`.
4. In [URL Inspection](https://support.google.com/webmasters/answer/9012289), inspect and request indexing for:
   - `https://www.kenoratech.com/`
   - `https://www.kenoratech.com/about`
   - `https://www.kenoratech.com/leadership/raj-patel`
5. Use URL Inspection again later to review the selected canonical URL and crawl/index status.

### Bing Webmaster Tools

1. Open [Bing Webmaster Tools](https://www.bing.com/webmasters/) and [import the verified Google Search Console site](https://www.bing.com/webmasters/help/add-and-verify-site-12184f8b), or add `https://www.kenoratech.com/` and complete one of Bing's offered verification methods.
2. Open **Sitemaps** and submit `https://www.kenoratech.com/sitemap.xml` using Bing's [sitemap submission guide](https://www.bing.com/webmasters/help/Sitemaps-3b5cf6ed).
3. Open **URL Submission** / **Submit URLs** and submit the homepage, About page and executive profile listed above, following Bing's [URL submission guide](https://www.bing.com/webmasters/help/URL-Submission-62f2860b).
4. Review Bing's crawl and URL reports after it processes the submissions. Report incorrect knowledge or search answers through Bing's available feedback tools; website markup and URL submission cannot control generated answers.

## Files changed

- `lib/leadership.ts` — shared profile defaults, normalization, database reads, entity identifiers and Person JSON-LD.
- `app/leadership/raj-patel/page.tsx` — server-rendered executive profile and page metadata/schema.
- `components/executive-profile.tsx` — responsive leadership feature, initials portrait, message presentation and reduced-motion-aware Framer Motion.
- `app/admin/leadership/page.tsx`, `components/admin/LeadershipManager.tsx`, `app/api/admin/leadership/route.ts`, `app/api/leadership-image/[id]/route.ts` — authorized management, validation, persistence and GridFS image delivery.
- `app/layout.tsx`, `app/page.tsx`, `app/about/page.tsx`, `app/faq/page.tsx`, `lib/content.ts`, `components/sections/faq-section.tsx`, `components/layout/footer.tsx`, `components/admin/Sidebar.tsx`, `tailwind.config.ts` — shared entity graph, homepage/About/FAQ/footer/admin integration and build-time system font fallback.
- `app/sitemap.ts`, `app/robots.ts` — canonical sitemap and crawler configuration.

