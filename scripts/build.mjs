// The release contains only the public site and the local seal playground.
import { cp, rm } from 'node:fs/promises';

const output = new URL('../out/', import.meta.url);
await rm(output, { recursive: true, force: true });
await cp(new URL('../public/', import.meta.url), output, { recursive: true });
