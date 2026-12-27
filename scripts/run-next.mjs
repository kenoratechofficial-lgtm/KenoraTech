import { spawn } from "node:child_process";
import { cpSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = fileURLToPath(new URL("../", import.meta.url));
const clientRoot = resolve(projectRoot, "client");
const secretFile = resolve(projectRoot, "server/secrets/.env.local");
const nextCli = resolve(projectRoot, "node_modules/next/dist/bin/next");
const [command, ...options] = process.argv.slice(2);
const args = [];

// Vercel collects public files from the root alongside the .next output.
if (command === "build") {
  cpSync(resolve(clientRoot, "public"), resolve(projectRoot, "public"), { recursive: true });
}

if (existsSync(secretFile)) args.push(`--env-file=${secretFile}`);
args.push(nextCli, command, clientRoot, ...options);

const nextProcess = spawn(process.execPath, args, { cwd: projectRoot, stdio: "inherit", windowsHide: true });

nextProcess.on("error", (error) => {
  console.error("Could not start Next.js:", error.message);
  process.exitCode = 1;
});

nextProcess.on("exit", (code, signal) => {
  process.exitCode = code ?? (signal ? 1 : 0);
});
