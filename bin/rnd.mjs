#!/usr/bin/env node
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const manifest = new URL(import.meta.resolve('@p10i/rundown/package.json'));
const cli = new URL(JSON.parse(await readFile(manifest, 'utf8')).bin.rundown, manifest);
const catalog = fileURLToPath(new URL('../sources/commands.md', import.meta.url));
if (process.argv.includes('--mcp')) console.log = console.info = console.debug = console.error;
process.argv.splice(1, 1, fileURLToPath(cli), '--commands', catalog);
await import(cli.href);
