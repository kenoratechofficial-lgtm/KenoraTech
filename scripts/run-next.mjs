import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { resolve } from "node:path";

const secretFile = resolve("secrets/.env.local");
const nextCli = resolve("node_modules/next/dist/bin/next");
const args = [];

if (existsSync(secretFile)) args.push(`--env-file=${secretFile}`);
args.push(nextCli, ...process.argv.slice(2));

const nextProcess = spawn(process.execPath, args, { stdio: "inherit", windowsHide: true });

nextProcess.on("error", (error) => {
  console.error("Could not start Next.js:", error.message);
  process.exitCode = 1;
});

nextProcess.on("exit", (code, signal) => {
  process.exitCode = code ?? (signal ? 1 : 0);
});
