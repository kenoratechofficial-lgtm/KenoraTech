# Deployment Notes

The frontend is in `client/` and backend source is in `server/`. Run the npm commands from the repository root. The Next.js build output is `.next/` at the repository root. See [the source layout](docs/PROJECT_STRUCTURE.md) for route adapters, aliases and local environment setup.

## MongoDB Atlas

1. Create a MongoDB Atlas cluster.
2. Create a database user in **Database Access**.
3. In **Network Access**, add `0.0.0.0/0` for Vercel/Render deployments.
4. Copy the **Drivers** connection string. It must start with `mongodb+srv://`.
5. Replace username and password in the URI.
6. If your password contains special characters like `@`, `#`, `?`, `/`, `:` or spaces, URL-encode the password before putting it in `MONGODB_URI`.

Example:

```env
MONGODB_URI=mongodb+srv://username:encoded-password@cluster.mongodb.net/?retryWrites=true&w=majority
MONGODB_DB=kenora-tech
ADMIN_TOKEN=use-a-long-random-secret
```

## Vercel

In **Project Settings → Build and Deployment**, use these settings.

| Setting | Value |
| --- | --- |
| Root Directory | Leave empty (repository root) |
| Framework Preset | Next.js |
| Install Command | `npm ci --include=dev` |
| Build Command | `npm run build` |
| Output Directory | Framework default (`.next` at the repository root) |
| Node.js Version | 26.x |

The root `vercel.json` sets the framework, install command and build command. The install uses the root lockfile and includes the lint and type tools. The build runs Next.js against `client/` and copies `client/public/` into the root `public/` so Vercel can deploy the original images and icons. Keep asset sources in `client/public/`. See [Vercel's build settings](https://vercel.com/docs/builds/configure-a-build#root-directory).

For `NEXT_NO_ROUTES_MANIFEST`, confirm that the Root Directory is empty and the Output Directory override is off. Next.js writes `.next/routes-manifest.json` at the repository root, where Vercel collects it.

Set these in **Project Settings > Environment Variables**:

- `MONGODB_URI`
- `MONGODB_DB`
- `ADMIN_TOKEN`

Deploy a commit that includes the workspace and Vercel configuration. On the first deployment after changing the root, disable reuse of the existing build cache if the dashboard offers that option. Keep the existing production environment variable values. The portfolio admin is available at `/admin`.

## AdMob app-ads.txt

Keep the shared publisher list in [`client/public/app-ads.txt`](client/public/app-ads.txt). Next.js serves it at `/app-ads.txt`, and `npm run build` copies it to `public/app-ads.txt` for Vercel. Keep each authorized publisher entry once. Use `https://www.kenoratech.com` as the developer website in Google Play for every KenoraTech app that uses this publisher account. [Google AdMob setup](https://support.google.com/admob/answer/9363762)

1. Deploy the updated repository to the existing Vercel production project using the settings above. Cloudflare provides DNS for the domain, and Vercel redirects the apex to `www` while retaining the requested path.
2. Run both checks below. Each final response should be HTTP `200` with `Content-Type: text/plain` and the exact line `google.com, pub-2937970188945235, DIRECT, f08c47fec0942fa0`.

   ```sh
   curl -fsSL -D - -A Google-adstxt https://kenoratech.com/app-ads.txt
   curl -fsSL -D - -A Google-adstxt https://www.kenoratech.com/app-ads.txt
   ```

3. Verify `/robots.txt` on both hostnames permits `/app-ads.txt`. The current wildcard policy already allows it. If Cloudflare proxying is enabled in the future, preserve these paths through redirects and keep them publicly accessible. If a verified crawler is challenged, check Cloudflare Security Events for the matching rule before making a path-specific exception. [Cloudflare verified bots](https://developers.cloudflare.com/bots/concepts/bot/verified-bots/)
4. Confirm the Website link in the Arrows: Logic Escape Google Play listing uses the KenoraTech domain. In AdMob, open the game's **App settings**, choose **Verify app**, and select **Check for updates**. Allow up to 24 hours for AdMob to crawl the file. [Google AdMob app verification](https://support.google.com/admob/answer/14538460)

## Render

Use:

- Build Command: `npm install && npm run build`
- Start Command: `npm run start`
- Node version: `>=20.19.0`

Set the same environment variables:

- `MONGODB_URI`
- `MONGODB_DB`
- `ADMIN_TOKEN`

## Product Tours

Deploy the updated Next.js application with the existing `MONGODB_URI`, `MONGODB_DB` and `ADMIN_TOKEN`. The application creates the tour slug index and the screenshot bucket on first use. Run the Node.js build with Sharp's platform-specific dependencies installed. See [Product Tour setup and verification](docs/PRODUCT_TOURS.md).

## Troubleshooting

If the contact form or admin page shows a MongoDB connection error:

- Check Atlas **Network Access** includes `0.0.0.0/0`.
- Check `MONGODB_URI` starts with `mongodb+srv://`.
- Check the database username and password are correct.
- URL-encode special characters in the password.
- Redeploy after changing environment variables.
