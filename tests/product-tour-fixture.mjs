import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { once } from "node:events";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { createServer } from "node:net";
import { setTimeout as delay } from "node:timers/promises";
import { MongoMemoryServer } from "mongodb-memory-server-core";
import { MongoClient } from "mongodb";
import { chromium } from "playwright-core";
import sharp from "sharp";

async function listenPort() {
  const listener = createServer().listen(0, "127.0.0.1");
  await once(listener, "listening");
  const { port } = listener.address();
  await new Promise((done, reject) => listener.close(error => error ? reject(error) : done()));
  return port;
}

export async function productTourFixture(t) {
  if (!existsSync("client/.next/BUILD_ID")) throw new Error("Run the production build before running the browser suite.");
  const mongo = await MongoMemoryServer.create({
    binary: { downloadDir: resolve("node_modules/.cache/mongodb-binaries") },
    instance: { ip: "127.0.0.1", storageEngine: "wiredTiger" }
  });
  t.after(() => mongo.stop());
  const uri = mongo.getUri();
  const client = await MongoClient.connect(uri);
  t.after(() => client.close());
  const db = client.db("product_tour_e2e");
  const adminToken = randomBytes(32).toString("hex");
  const port = await listenPort();
  const origin = `http://127.0.0.1:${port}`;
  const app = spawn(process.execPath, [
    resolve("node_modules/next/dist/bin/next"), "start", resolve("client"), "--hostname", "127.0.0.1", "--port", String(port)
  ], {
    env: { ...process.env, MONGODB_URI: uri, MONGODB_DB: db.databaseName, ADMIN_TOKEN: adminToken },
    stdio: ["ignore", "pipe", "pipe"],
    windowsHide: true
  });
  let log = "";
  let startError;
  for (const stream of [app.stdout, app.stderr]) stream.on("data", data => { log = (log + data).slice(-5000); });
  app.on("error", error => { startError = error; });
  t.after(async () => {
    if (app.exitCode === null && app.signalCode === null && app.pid) {
      const closed = once(app, "close");
      app.kill();
      await closed;
    }
    if (t.signal.aborted) t.diagnostic(log);
  });

  let ready = false;
  for (let attempt = 0; attempt < 80 && !startError && app.exitCode === null; attempt++) {
    try {
      const response = await fetch(`${origin}/manifest.webmanifest`, { signal: AbortSignal.timeout(1000) });
      await response.arrayBuffer();
      if (response.ok) {
        ready = true;
        break;
      }
    } catch {
      // Retry when startup delays either the response headers or its body.
    }
    await delay(250);
  }
  if (!ready) throw new Error(`Next.js failed to start. ${startError || log}`);

  const executablePath = process.env.TOUR_TEST_CHROMIUM ?? (process.platform === "win32" ? [
    resolve(process.env.ProgramFiles || "C:/Program Files", "Google/Chrome/Application/chrome.exe"),
    resolve(process.env["ProgramFiles(x86)"] || "C:/Program Files (x86)", "Microsoft/Edge/Application/msedge.exe")
  ].find(existsSync) : undefined);
  const browser = await chromium.launch({ executablePath, headless: true });
  t.after(() => browser.close());
  async function image(name = "screenshot.png", width = 1200, height = 675) {
    const buffer = await sharp("client/public/kenora-tech-logo.png").resize(width, height, { fit: "contain" }).png().toBuffer();
    return { name, mimeType: "image/png", buffer };
  }
  return { browser, db, origin, adminToken, image, stopDatabase: () => mongo.stop() };
}
