# Product Tours

The existing project cards on `/portfolio` show a **View Product Tour** button when a tour is published. Each button opens the project's tour at `/portfolio/tours/<slug>`. Older public tour links redirect to their Portfolio locations.

## Manage tours

1. Sign in to the existing admin panel and open **Product Tours**.
2. Select **New tour**, choose an existing portfolio project, and select **Create tour**.
3. Select supported platforms. Upload PNG, JPEG or WebP screenshots up to 4 MB each. Set each screenshot's platform, title, caption and alt text. Use a drag handle or the arrow buttons to reorder the images, then choose a cover.
4. Add walkthrough steps, key features and use cases. Set optional descriptions and search metadata. The portfolio description supplies a default, and the cover supplies the social preview image.
5. Select **Preview tour** to review the current edits, **Save draft** to continue later, or **Publish tour** to make the tour visible. Both the tour and its portfolio project need to be published for the public listing, detail page, screenshots and sitemap entry to appear. **Save changes** updates a live tour. **Unpublish tour** takes it offline and retains the saved content.

## Storage and deployment

- Each tour is an optional field on its existing document in the `portfolioProjects` collection. The portfolio project ID is the relationship. The slug is created on the first save and stays stable if the project title changes.
- The application creates the sparse, unique `tour.slug` index on the first save. GridFS creates the `product_tour_images.files` and `product_tour_images.chunks` collections when screenshots are first uploaded. No data migration or additional secrets are required.
- Screenshot uploads are decoded, validated and encoded as WebP at full, card and thumbnail sizes. Every image response checks publication or the existing admin token. Public pages render from MongoDB as requested, including the sitemap.
- The catalog fills as administrators publish tours using actual product screenshots. Test fixtures use a separate local database that the test runner removes on exit.
- Global icons use the existing square KenoraTech logo. To regenerate the PNG and ICO files after a logo update, run `node scripts/generate-icons.mjs`. Next.js declares the icons in the root layout and serves the mobile icons from the manifest.

## Verification

Run the checks with Node.js 20.19 or later.

```sh
npm ci
npm run lint
npm run typecheck
npm run build
npm test
```

The end-to-end suite starts the production build against a disposable MongoDB instance. The first run downloads a MongoDB binary to the ignored dependency cache. On Windows, the suite can use installed Chrome or Edge. To use another local Chromium executable, set `TOUR_TEST_CHROMIUM`. On a machine without Chromium, install the Playwright browser with `npx playwright-core install chromium`.

Set `TOUR_TEST_ARTIFACTS=1` when running the suite to save Portfolio and tour screenshots under `client/.next/product-tour-test/`.
