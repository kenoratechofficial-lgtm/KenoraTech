import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = fileURLToPath(new URL("../", import.meta.url));
const secretFile = resolve(projectRoot, "server/secrets/.env.local");
const nextCli = resolve(projectRoot, "node_modules/next/dist/bin/next");
const [command, ...options] = process.argv.slice(2);
const args = [];

if (existsSync(secretFile)) args.push(`--env-file=${secretFile}`);
args.push(nextCli, command, resolve(projectRoot, "client"), ...options);

const nextProcess = spawn(process.execPath, args, { cwd: projectRoot, stdio: "inherit", windowsHide: true });

nextProcess.on("error", (error) => {
  console.error("Could not start Next.js:", error.message);
  process.exitCode = 1;
});

nextProcess.on("exit", (code, signal) => {
  process.exitCode = code ?? (signal ? 1 : 0);
});
