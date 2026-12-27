import assert from "node:assert/strict";
import { mkdir, readdir, readFile } from "node:fs/promises";
import { join, relative } from "node:path";
import test from "node:test";
import { ObjectId } from "mongodb";
import sharp from "sharp";
import { productTourFixture } from "./product-tour-fixture.mjs";

const adminRoute = "/api/admin/product-tours";
const tourPath = "/portfolio/tours/kenora-track-test";

test("Production build stages all public assets where Vercel collects them", async () => {
  const sourceDirectory = "client/public";
  const entries = await readdir(sourceDirectory, { recursive: true, withFileTypes: true });
  for (const entry of entries.filter(entry => entry.isFile())) {
    const source = join(entry.parentPath, entry.name);
    const asset = relative(sourceDirectory, source);
    const staged = await readFile(join("public", asset));
    assert.ok(staged.equals(await readFile(source)), `${asset} must match the original public asset`);
  }
});

test("Portfolio Product Tour action stays beside Learn More on desktop and mobile", { timeout: 120_000 }, async t => {
  const { browser, origin, adminToken, image } = await productTourFixture(t);
  const admin = await browser.newPage();
  const visitor = await browser.newPage();
  const auth = { Authorization: `Bearer ${adminToken}` };
  const projectResponse = await admin.request.post(origin + "/api/portfolio", {
    headers: auth,
    data: {
      title: "Alignment Test Project", category: "App", description: "A project for testing portfolio actions.",
      result: "Responsive project actions", tags: ["test"], status: "published", projectType: "app",
      androidUrl: "https://example.test/android", websiteUrl: "https://example.test/project"
    }
  });
  assert.equal(projectResponse.status(), 201, await projectResponse.text());
  const projectId = (await projectResponse.json()).project.id;
  const uploadResponse = await admin.request.post(`${origin}${adminRoute}/${projectId}/screenshots`, {
    headers: auth, multipart: { image: await image("portfolio-tour-button.png") }
  });
  assert.equal(uploadResponse.status(), 200, await uploadResponse.text());
  const { imageId } = await uploadResponse.json();
  const saveResponse = await admin.request.put(`${origin}${adminRoute}/${projectId}`, {
    headers: auth,
    data: {
      revision: "", status: "published", shortDescription: "A responsive test product.",
      description: "A test product used to verify the Portfolio card action layout.",
      platforms: ["website"], isGame: false, coverId: imageId,
      screenshots: [{ imageId, platform: "website", title: "Project overview", description: "Project screenshot.", alt: "Project overview screenshot" }],
      steps: [{ title: "Open the product", description: "Review the product overview." }],
      features: ["Responsive layout"], useCases: ["Portfolio layout verification"],
      seoTitle: "Alignment test", seoDescription: "A responsive Portfolio action layout test."
    }
  });
  assert.equal(saveResponse.status(), 200, await saveResponse.text());

  await visitor.goto(origin + "/portfolio");
  const projects = visitor.getByRole("region", { name: "Projects", exact: true });
  const card = projects.locator("article").filter({ has: visitor.getByRole("heading", { name: "Alignment Test Project", exact: true }) });
  const learnMore = card.getByRole("button", { name: /Learn more/ });
  const tour = card.getByRole("link", { name: "View Product Tour", exact: true });
  assert.equal(await tour.getAttribute("href"), "/portfolio/tours/alignment-test-project");

  for (const width of [1440, 820, 390]) {
    await visitor.setViewportSize({ width, height: 900 });
    const noOverflow = await visitor.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
    assert.equal(noOverflow, true, `${width}px Portfolio`);
    const learnMoreBox = await learnMore.boundingBox();
    const tourBox = await tour.boundingBox();
    assert.ok(learnMoreBox && tourBox, `${width}px actions are visible`);
    assert.ok(tourBox.x >= learnMoreBox.x + learnMoreBox.width, `${width}px Product Tour is to the right of Learn More`);
    assert.ok(Math.abs((tourBox.y + tourBox.height / 2) - (learnMoreBox.y + learnMoreBox.height / 2)) <= 2, `${width}px actions share a row`);
  }
});

test("Product Tour works against the production build and MongoDB", { timeout: 240_000 }, async t => {
  const { browser, db, origin, adminToken, image, stopDatabase } = await productTourFixture(t);
  const admin = await browser.newPage({ viewport: { width: 1440, height: 1000 }, reducedMotion: "reduce" });
  const visitor = await browser.newPage({ viewport: { width: 1440, height: 1000 }, reducedMotion: "reduce" });
  const projects = visitor.getByRole("region", { name: "Projects", exact: true });
  for (const page of [admin, visitor]) page.setDefaultTimeout(12_000);
  const auth = { Authorization: `Bearer ${adminToken}` };
  const fatalErrors = [];
  for (const page of [admin, visitor]) page.on("pageerror", error => fatalErrors.push(error.message));
  const baseProject = {
    title: "Kenora Track Test", category: "App", description: "Attendance tracking for a distributed team.",
    result: "Attendance reports", tags: ["attendance"], status: "published", projectType: "app",
    androidUrl: "https://example.test/android", websiteUrl: "https://example.test/track"
  };

  async function createProject(fields) {
    const response = await admin.request.post(origin + "/api/portfolio", { headers: auth, data: { ...baseProject, ...fields } });
    assert.equal(response.status(), 201, await response.text());
    return (await response.json()).project.id;
  }

  const projectId = await createProject({});
  const gameId = await createProject({ title: "Orbital Relay Test", category: "Game" });
  const draftId = await createProject({ title: "Private Portfolio Test", status: "draft" });
  const api = `${adminRoute}/${projectId}`;
  const desktop1 = await image("attendance.png");
  const desktop2 = await image("reports.png");
  const phone = await image("android.png", 500, 960);
  const windows = await image("windows.png", 900, 560);
  let imageId;
  let savedRevision;

  async function check(name, run) {
    let passed = false;
    await t.test(name, async () => { await run(); passed = true; });
    assert.ok(passed, `Stop after failed workflow check: ${name}`);
  }

  async function upload(path, file) {
    return admin.request.post(origin + path + "/screenshots", { headers: auth, multipart: { image: file } });
  }

  async function tourCall(path, options = {}) {
    return admin.request.fetch(origin + path, { ...options, headers: auth });
  }

  function projectCard(title) {
    return projects.locator("article").filter({ has: visitor.getByRole("heading", { name: title, exact: true }) });
  }

  function tourLink(title) {
    return projectCard(title).getByRole("link", { name: "View Product Tour", exact: true });
  }

  async function assertPublicMissing(path) {
    assert.equal((await visitor.request.get(origin + path)).status(), 404, path);
  }

  async function assertScreenshot(id, size, maximum) {
    const response = await visitor.request.get(`${origin}/product-tour/media/${id}?size=${size}`);
    assert.equal(response.status(), 200);
    assert.equal(response.headers()["content-type"], "image/webp");
    assert.match(response.headers()["cache-control"], /no-store/);
    const { format, width, height } = await sharp(await response.body()).metadata();
    assert.equal(format, "webp");
    assert.ok(Math.max(width, height) <= maximum);
  }

  await check("existing Portfolio, public menus and admin authorization", async () => {
    await visitor.goto(origin);
    const headerLogo = visitor.locator('header img[alt="Kenora Tech"]');
    const logoResult = await headerLogo.evaluate(async image => {
      image.loading = "eager";
      await image.decode();
      return { loaded: image.naturalWidth > 0, path: new URL(image.currentSrc).pathname };
    });
    assert.equal(logoResult.loaded, true, "header logo loads successfully");
    assert.match(logoResult.path, /^\/_next\/static\/media\/kenora-tech-logo\./, "header logo uses its bundled static asset");
    const nav = visitor.getByRole("navigation", { name: "Main navigation" });
    assert.equal(await nav.getByRole("link", { name: "Product Tour", exact: true }).count(), 0);
    await nav.getByRole("link", { name: "Portfolio", exact: true }).click();
    await visitor.waitForURL(origin + "/portfolio");
    await projectCard(baseProject.title).waitFor();
    assert.equal(await tourLink(baseProject.title).count(), 0);
    assert.equal(await visitor.getByRole("heading", { name: "Explore Our Products" }).count(), 0);
    assert.equal(await visitor.getByRole("link", { name: "Explore product tours" }).count(), 0);
    assert.equal(await nav.getByRole("link", { name: "Portfolio", exact: true }).getAttribute("aria-current"), "page");
    const footer = visitor.getByRole("contentinfo");
    assert.equal(await footer.getByRole("link", { name: "Product Tour", exact: true }).count(), 0);
    await assertPublicMissing("/portfolio/tours/no-such-product");
    const legacy = await visitor.request.get(origin + "/product-tour", { maxRedirects: 0 });
    assert.equal(legacy.status(), 308);
    assert.equal(legacy.headers().location, "/portfolio");

    for (const [method, path] of [["GET", adminRoute], ["PUT", api], ["DELETE", api], ["POST", api + "/screenshots"]]) {
      assert.equal((await visitor.request.fetch(origin + path, { method })).status(), 401);
    }
    assert.equal((await upload(api, { name: "fake.png", mimeType: "image/png", buffer: Buffer.from("This file is not an image.") })).status(), 400);
    assert.equal((await upload(api, { ...desktop1, mimeType: "image/svg+xml" })).status(), 400);
    assert.equal((await upload(api, { ...desktop1, buffer: Buffer.alloc(4 * 1024 * 1024 + 1) })).status(), 413);

    await admin.goto(origin + "/admin/product-tours");
    await admin.getByLabel("Admin token").fill(adminToken);
    await admin.getByRole("button", { name: "Unlock Dashboard" }).click();
    await admin.getByRole("navigation", { name: "Admin navigation" }).getByRole("link", { name: "Product Tours" }).waitFor();
    await admin.getByRole("button", { name: "New tour" }).click();
    await admin.getByLabel("Portfolio project", { exact: true }).selectOption(projectId);
    await admin.getByRole("button", { name: "Create tour" }).click();
  });

  await check("multi-upload, ordering, private preview and persisted draft", async () => {
    const editor = admin.getByRole("region", { name: "Tour editor" });
    await editor.getByRole("button", { name: "Publish tour", exact: true }).click();
    await editor.getByRole("alert").filter({ hasText: "upload at least one screenshot" }).waitFor();
    await editor.getByLabel("Short description").fill("Attendance and reports in one place.");
    await editor.getByLabel("Product description").fill("Review attendance, team records and shift reports.");
    await editor.getByLabel("Android", { exact: true }).check();
    await editor.getByLabel("Windows", { exact: true }).check();
    const uploader = editor.getByLabel("Upload screenshots");
    await uploader.setInputFiles([desktop1, desktop2]);
    await editor.getByLabel("Screenshot title").nth(1).waitFor();
    await editor.getByLabel("Upload platform").selectOption("android");
    await uploader.setInputFiles(phone);
    await editor.getByLabel("Screenshot title").nth(2).waitFor();
    await editor.getByLabel("Upload platform").selectOption("windows");
    await uploader.setInputFiles(windows);
    await editor.getByLabel("Screenshot title").nth(3).waitFor();
    await admin.setViewportSize({ width: 390, height: 850 });
    assert.equal(await admin.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true, "mobile editor");
    await admin.setViewportSize({ width: 1440, height: 1000 });

    const titles = ["Attendance", "Reports", "Android home", "Windows home"];
    for (const [index, title] of titles.entries()) {
      await editor.getByLabel("Screenshot title").nth(index).fill(title);
      await editor.getByLabel("Screenshot description").nth(index).fill(`Review the ${title} screen.`);
      await editor.getByLabel("Screenshot alt text").nth(index).fill(`${title} interface`);
    }
    const screenshotRows = editor.getByRole("region", { name: "Screenshots" }).locator("ol > li");
    await screenshotRows.nth(1).getByTitle("Drag to reorder screenshot").dragTo(
      screenshotRows.nth(0).getByRole("heading", { name: "Screenshot 1", exact: true })
    );
    await admin.waitForFunction(() =>
      document.querySelector('section[aria-labelledby="screenshot-editor"] ol > li input:not([type])')?.value === "Reports"
    );
    assert.equal(await editor.getByLabel("Screenshot title").first().inputValue(), "Reports");
    await editor.getByRole("button", { name: "Move screenshot 1 down" }).click();
    await screenshotRows.nth(1).getByLabel("Cover screenshot").check();
    assert.equal(await screenshotRows.nth(0).getByLabel("Cover screenshot").isChecked(), false);
    await screenshotRows.nth(0).getByLabel("Cover screenshot").check();
    assert.equal(await editor.getByLabel("Screenshot title").first().inputValue(), "Attendance");
    assert.equal(await screenshotRows.nth(0).getByLabel("Cover screenshot").isChecked(), true);

    for (const [index, title] of ["Export the report", "Open team attendance"].entries()) {
      await editor.getByRole("button", { name: "Add step" }).click();
      await editor.getByLabel("Step title").nth(index).fill(title);
      await editor.getByLabel("Step description").nth(index).fill(`Instructions for ${title.toLowerCase()}.`);
    }
    await editor.getByRole("button", { name: "Move step 2 up" }).click();
    await editor.getByLabel("Key features").fill("Daily records\nShift summaries");
    await editor.getByLabel("Use cases").fill("Operations teams reviewing weekly coverage");
    await editor.getByLabel("SEO title").fill("Attendance walkthrough");
    await editor.getByLabel("SEO description").fill("Tour the attendance screens and reporting workflow.");

    await editor.getByRole("button", { name: "Preview tour" }).click();
    const preview = admin.getByRole("dialog", { name: "Private tour preview" });
    await preview.getByRole("heading", { name: baseProject.title }).waitFor();
    const privateImage = preview.getByRole("img", { name: "Attendance interface", exact: true });
    await privateImage.waitFor();
    await privateImage.evaluate(img => img.decode());
    await preview.getByRole("button", { name: "Close preview" }).click();
    await editor.getByRole("button", { name: "Save draft" }).click();
    await editor.getByText("Draft saved.", { exact: true }).waitFor();

    const stored = (await db.collection("portfolioProjects").findOne({ _id: new ObjectId(projectId) })).tour;
    imageId = stored.coverId;
    savedRevision = stored.revision;
    assert.deepEqual(stored.screenshots.map(shot => shot.title), titles);
    assert.deepEqual(stored.steps.map(step => step.title), ["Open team attendance", "Export the report"]);
    assert.equal(await db.collection("product_tour_images.files").countDocuments(), 12);
    await assertPublicMissing(tourPath);
    await assertPublicMissing(`/product-tour/media/${imageId}`);
    assert.equal((await tourCall(`/product-tour/media/${imageId}`)).status(), 200);

    const invalid = await tourCall(`${adminRoute}/${gameId}`, { method: "PUT", data: { ...stored, revision: "" } });
    assert.equal(invalid.status(), 400);
    assert.match((await invalid.json()).error, /another project/);

    await admin.reload();
    await admin.getByRole("button", { name: `Edit ${baseProject.title}` }).click();
    assert.equal(await editor.getByLabel("Product description").inputValue(), "Review attendance, team records and shift reports.");
    assert.equal(await editor.getByLabel("Screenshot title").nth(3).inputValue(), "Windows home");
    await editor.getByRole("button", { name: "Publish tour" }).click();
    await editor.getByText("Published changes are live.", { exact: true }).waitFor();

    const conflict = await tourCall(api, { method: "PUT", data: { ...stored, revision: savedRevision } });
    assert.equal(conflict.status(), 409);
    const unpublishedProject = await upload(`${adminRoute}/${draftId}`, phone);
    assert.equal(unpublishedProject.status(), 200, await unpublishedProject.text());
    const draftImageId = (await unpublishedProject.json()).imageId;
    const draft = await tourCall(`${adminRoute}/${draftId}`, { method: "PUT", data: {
      ...stored, status: "published", revision: "", platforms: ["android"], coverId: draftImageId,
      screenshots: [{ ...stored.screenshots[0], platform: "android", imageId: draftImageId }]
    } });
    assert.equal(draft.status(), 400);
  });

  await check("tour buttons on existing projects, responsive gallery and metadata", async () => {
    const uploadedGame = await upload(`${adminRoute}/${gameId}`, phone);
    assert.equal(uploadedGame.status(), 200, await uploadedGame.text());
    const gameCover = (await uploadedGame.json()).imageId;
    const stored = (await db.collection("portfolioProjects").findOne({ _id: new ObjectId(projectId) })).tour;
    const game = await tourCall(`${adminRoute}/${gameId}`, { method: "PUT", data: {
      ...stored, revision: "", shortDescription: "Navigate missions and collect resources.", isGame: true,
      platforms: ["android"], coverId: gameCover, screenshots: [{ ...stored.screenshots[0], platform: "android", imageId: gameCover }]
    } });
    assert.equal(game.status(), 200, await game.text());
    await assertScreenshot(gameCover, "card", 880);
    await assertScreenshot(imageId, "card", 880);
    await visitor.reload();
    await tourLink(baseProject.title).waitFor();
    await tourLink("Orbital Relay Test").waitFor();
    assert.equal(await tourLink(baseProject.title).getAttribute("href"), tourPath);
    assert.equal(await tourLink("Orbital Relay Test").getAttribute("href"), "/portfolio/tours/orbital-relay-test");
    assert.equal(await projects.getByRole("link", { name: "View Product Tour", exact: true }).count(), 2);
    assert.equal(await projectCard("Private Portfolio Test").count(), 0);
    assert.equal(await visitor.getByRole("heading", { name: "Explore Our Products" }).count(), 0);

    for (const width of [1440, 820, 390]) {
      await visitor.setViewportSize({ width, height: 900 });
      const noOverflow = await visitor.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
      assert.equal(noOverflow, true, `${width}px portfolio`);
      const actions = projectCard(baseProject.title);
      const learnMoreBox = await actions.getByRole("button", { name: /Learn more/ }).boundingBox();
      const tourBox = await actions.getByRole("link", { name: /View Product Tour/ }).boundingBox();
      const tourIsBesideLearnMore = learnMoreBox !== null && tourBox !== null &&
        tourBox.x >= learnMoreBox.x + learnMoreBox.width &&
        Math.abs((tourBox.y + tourBox.height / 2) - (learnMoreBox.y + learnMoreBox.height / 2)) <= 2;
      assert.equal(tourIsBesideLearnMore, true, `${width}px tour button beside Learn More: ${JSON.stringify({ learnMoreBox, tourBox })}`);
    }

    const toggle = visitor.getByRole("button", { name: "Toggle menu" });
    await toggle.click();
    const mobile = visitor.getByRole("navigation", { name: "Mobile navigation" });
    assert.equal(await mobile.getByRole("link", { name: "Product Tour", exact: true }).count(), 0);
    await mobile.getByRole("link", { name: "Portfolio", exact: true }).click();
    assert.equal(await toggle.getAttribute("aria-expanded"), "false");

    await tourLink(baseProject.title).click();
    await visitor.getByRole("heading", { name: baseProject.title, level: 1 }).waitFor();
    await visitor.waitForURL(origin + tourPath);
    assert.equal(await visitor.getByRole("navigation", { name: "Breadcrumb" }).getByRole("link", { name: "Portfolio" }).getAttribute("href"), "/portfolio");
    const gallery = visitor.getByRole("region", { name: "Screenshot gallery" });
    const stage = gallery.getByRole("button", { name: "Open fullscreen screenshot" });
    await stage.getByRole("img", { name: "Attendance interface" }).waitFor();
    await stage.focus();
    await stage.press("ArrowRight");
    await stage.getByRole("img", { name: "Reports interface" }).waitFor();
    await gallery.getByRole("button", { name: "Previous screenshot", exact: true }).click();
    await gallery.getByRole("button", { name: "Screenshot 2 · Reports" }).click();
    await stage.getByRole("img", { name: "Reports interface" }).waitFor();
    await gallery.getByRole("button", { name: "Android", exact: true }).click();
    await stage.getByRole("img", { name: "Android home interface" }).waitFor();
    await gallery.getByRole("button", { name: "Windows", exact: true }).click();
    await stage.getByRole("img", { name: "Windows home interface" }).waitFor();
    await stage.click();
    const fullscreen = visitor.getByRole("dialog", { name: "Fullscreen screenshot" });
    await fullscreen.getByRole("button", { name: "Zoom in" }).click();
    await fullscreen.getByText("150%", { exact: true }).waitFor();
    await fullscreen.getByRole("button", { name: "Zoom out" }).click();
    await fullscreen.getByText("100%", { exact: true }).waitFor();
    await visitor.keyboard.press("Escape");
    await fullscreen.waitFor({ state: "hidden" });
    assert.equal(await stage.evaluate(element => element === document.activeElement), true);
    assert.equal(await visitor.locator("iframe").count(), 0);
    for (const title of ["How it works", "Key features", "Product use cases"]) {
      await visitor.getByRole("heading", { name: title }).waitFor();
    }
    for (const width of [390, 820, 1024, 1440]) {
      await visitor.setViewportSize({ width, height: 900 });
      assert.equal(await visitor.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true, `${width}px detail`);
      if (width >= 1024) {
        const header = visitor.getByRole("banner").first();
        assert.equal(await header.getByRole("link", { name: "Portfolio", exact: true }).getAttribute("aria-current"), "page");
        const navBox = await header.getByRole("navigation", { name: "Main navigation" }).boundingBox();
        const ctaBox = await header.getByRole("link", { name: "Start Your Project" }).boundingBox();
        assert.ok(navBox.x + navBox.width + 8 <= ctaBox.x, `${width}px header spacing`);
      }
    }

    assert.equal(await visitor.title(), "Attendance walkthrough | KenoraTech");
    assert.equal(await visitor.locator('meta[name="description"]').getAttribute("content"), "Tour the attendance screens and reporting workflow.");
    assert.equal(await visitor.locator('link[rel="canonical"]').getAttribute("href"), "https://www.kenoratech.com" + tourPath);
    assert.equal(await visitor.locator('meta[property="og:image"]').getAttribute("content"), `https://www.kenoratech.com/product-tour/media/${imageId}`);
    const sitemap = await (await visitor.request.get(origin + "/sitemap.xml")).text();
    assert.match(sitemap, new RegExp(tourPath));
    assert.doesNotMatch(sitemap, /<loc>[^<]+\/product-tour(?:\/|<)/);
    const legacyTour = await visitor.request.get(origin + "/product-tour/kenora-track-test");
    assert.equal(legacyTour.status(), 200);
    assert.equal(legacyTour.url(), origin + tourPath);
    await assertScreenshot(imageId, "full", 2560);
    await assertScreenshot(imageId, "card", 880);
    await assertScreenshot(imageId, "thumbnail", 256);
    if (process.env.TOUR_TEST_ARTIFACTS) {
      const output = "client/.next/product-tour-test";
      await mkdir(output, { recursive: true });
      await gallery.getByRole("button", { name: "Website", exact: true }).click();
      await stage.getByRole("img").evaluate(img => img.decode());
      await visitor.screenshot({ path: `${output}/detail.png`, fullPage: true });
      await visitor.getByRole("link", { name: "Back to Portfolio" }).click();
      await tourLink(baseProject.title).waitFor();
      await visitor.screenshot({ path: `${output}/portfolio.png`, fullPage: true });
      await visitor.setViewportSize({ width: 390, height: 850 });
      await visitor.screenshot({ path: `${output}/portfolio-mobile.png`, fullPage: true });
      await tourLink(baseProject.title).click();
      await visitor.getByRole("button", { name: "Open fullscreen screenshot" }).getByRole("img").evaluate(img => img.decode());
      await visitor.screenshot({ path: `${output}/detail-mobile.png`, fullPage: true });
      await visitor.setViewportSize({ width: 1440, height: 900 });
    }
    await visitor.getByRole("link", { name: "Back to Portfolio" }).click();
    await visitor.waitForURL(origin + "/portfolio");
    const portfolioProject = projectCard(baseProject.title);
    await portfolioProject.getByRole("link", { name: "View Product Tour" }).waitFor();
    await portfolioProject.getByRole("link", { name: "Android App" }).waitFor();
    await portfolioProject.getByRole("button", { name: /Learn more/ }).click();
    await visitor.getByRole("dialog", { name: baseProject.title }).waitFor();
    await visitor.getByRole("button", { name: "Close project details" }).click();
    await portfolioProject.getByRole("link", { name: "View Product Tour" }).click();
    await visitor.getByRole("heading", { name: baseProject.title, level: 1 }).waitFor();
  });

  await check("publish edits, hide from every public surface, and confirm deletion", async () => {
    const editor = admin.getByRole("region", { name: "Tour editor" });
    const existing = (await db.collection("portfolioProjects").findOne({ _id: new ObjectId(projectId) })).tour;
    const removedImage = existing.screenshots[1].imageId;
    await editor.getByRole("button", { name: "Remove screenshot 2", exact: true }).click();
    await editor.getByLabel("Product description").fill("A revised tour description.");
    await editor.getByRole("button", { name: "Save changes" }).click();
    await editor.getByText("Published changes are live.", { exact: true }).waitFor();
    await visitor.reload();
    await visitor.getByText("A revised tour description.", { exact: true }).waitFor();
    await assertPublicMissing(`/product-tour/media/${removedImage}`);
    assert.equal(await db.collection("product_tour_images.files").countDocuments({ "metadata.imageId": removedImage }), 0);

    const project = (await (await tourCall("/api/portfolio")).json()).projects.find(item => item.id === projectId);
    for (const status of ["draft", "published"]) {
      const response = await tourCall(`/api/portfolio/${projectId}`, { method: "PUT", data: { ...project, status } });
      assert.equal(response.status(), 200, await response.text());
      if (status === "draft") {
        await assertPublicMissing(tourPath);
        await assertPublicMissing(`/product-tour/media/${imageId}?size=card`);
      }
    }
    await editor.getByRole("button", { name: "Unpublish tour" }).click();
    await editor.getByText("Tour unpublished.", { exact: true }).waitFor();
    await assertPublicMissing(tourPath);
    for (const size of ["full", "card", "thumbnail"]) await assertPublicMissing(`/product-tour/media/${imageId}?size=${size}`);
    assert.doesNotMatch(await (await visitor.request.get(origin + "/sitemap.xml")).text(), new RegExp(tourPath));
    const publicProjects = (await (await visitor.request.get(origin + "/api/portfolio")).json()).projects;
    assert.equal(publicProjects.find(item => item.id === projectId).tourSlug, undefined);
    assert.equal(publicProjects.find(item => item.id === projectId).tour, undefined);
    await visitor.goto(origin + "/portfolio");
    await projectCard(baseProject.title).waitFor();
    assert.equal(await tourLink(baseProject.title).count(), 0);
    await tourLink("Orbital Relay Test").waitFor();
    assert.equal((await tourCall(`/product-tour/media/${imageId}`)).status(), 200);

    admin.once("dialog", dialog => dialog.dismiss());
    await editor.getByRole("button", { name: "Delete tour" }).click();
    assert.ok(await db.collection("portfolioProjects").findOne({ _id: new ObjectId(projectId), tour: { $exists: true } }));
    admin.once("dialog", dialog => dialog.accept());
    await editor.getByRole("button", { name: "Delete tour" }).click();
    await editor.waitFor({ state: "hidden" });
    const remaining = await db.collection("portfolioProjects").findOne({ _id: new ObjectId(projectId) });
    assert.equal(remaining.tour, undefined);
    assert.equal(remaining.title, baseProject.title);
    assert.equal(await db.collection("product_tour_images.files").countDocuments({ "metadata.projectId": remaining._id }), 0);
    await admin.setViewportSize({ width: 390, height: 850 });
    await admin.getByRole("button", { name: "Open admin navigation" }).click();
    await admin.getByRole("link", { name: "Product Tours", exact: true }).click();
    await admin.getByRole("heading", { name: "Product Tours", exact: true }).waitFor();
    await admin.setViewportSize({ width: 1440, height: 1000 });
  });

  await check("site icons and manifest on static and dynamic pages", async () => {
    for (const route of ["/about", "/portfolio/tours/orbital-relay-test"]) {
      await visitor.goto(origin + route);
      assert.equal(await visitor.locator('link[rel="icon"][href="/favicon-32x32.png"]').count(), 1);
      assert.equal(await visitor.locator('link[rel="apple-touch-icon"][href="/icon-192x192.png"]').count(), 1);
      assert.equal(await visitor.locator('link[rel="manifest"][href="/manifest.webmanifest"]').count(), 1);
    }
    const manifest = await (await visitor.request.get(origin + "/manifest.webmanifest")).json();
    assert.deepEqual(manifest.icons.map(icon => icon.sizes), ["192x192", "512x512"]);
    for (const size of [16, 32, 192, 512]) {
      const prefix = size <= 32 ? "favicon" : "icon";
      const icon = await visitor.request.get(`${origin}/${prefix}-${size}x${size}.png`);
      const { width, height } = await sharp(await icon.body()).metadata();
      assert.equal(width, size);
      assert.equal(height, size);
    }
    const ico = await visitor.request.get(origin + "/favicon.ico");
    assert.equal((await ico.body()).readUInt16LE(4), 2);
    assert.deepEqual(fatalErrors, []);
  });

  await check("existing pages and API routes work after source relocation", async () => {
    const pages = [
      "/", "/about", "/services", "/portfolio", "/pricing", "/process", "/faq",
      "/contact", "/careers", "/book-consultation", "/leadership/raj-patel",
      "/privacy-policy", "/terms-and-conditions", "/cookie-policy", "/copyright-notice",
      "/admin/dashboard", "/admin/projects", `/admin/projects/${projectId}`,
      "/admin/jobs", "/admin/applications", "/admin/leadership", "/admin/team",
      "/admin/messages", "/admin/appointments", "/admin/pricing", "/admin/services"
    ];
    for (const path of pages) {
      const response = await visitor.request.get(origin + path);
      assert.equal(response.status(), 200, path);
      assert.match(response.headers()["content-type"], /text\/html/, path);
    }
    const publicApis = [
      "/api/portfolio", "/api/jobs", "/api/pricing", "/api/appointments/availability",
      "/api/admin/content/services"
    ];
    for (const path of publicApis) {
      assert.equal((await visitor.request.get(origin + path)).status(), 200, path);
    }
    const privateApis = [
      "/api/admin/analytics", "/api/admin/verify", "/api/admin/leadership",
      "/api/admin/content/settings", "/api/applications", "/api/appointments",
      "/api/contact", "/api/demo-requests", "/api/maintenance-notifications"
    ];
    for (const path of privateApis) {
      assert.equal((await visitor.request.get(origin + path)).status(), 401, path);
      assert.equal((await tourCall(path)).status(), 200, path);
    }
  });

  await check("tour and admin show a recoverable database error", async () => {
    await stopDatabase();
    await visitor.reload();
    await visitor.getByRole("alert").filter({ hasText: "Unable to load the product tour" }).waitFor();
    await visitor.getByRole("button", { name: "Try again" }).waitFor();
    await admin.reload();
    await admin.getByRole("alert").filter({ hasText: /product tour request|database unavailable/i }).waitFor();
    await admin.getByRole("button", { name: "Retry" }).waitFor();
  });
});
