import path from 'node:path';
import fs from 'fs-extra';
import signale from 'signale';
import { $ } from 'zx';
import { getEntries, getPackages } from './utils.mjs';

const packages = getPackages();

async function generateDts() {
  try {
    await $`pnpm tsc --project tsconfig.build.json`;

    for (const pkg of packages) {
      const tempPath = path.join(process.cwd(), `temp/types/packages/${pkg}/src`);
      const targetDir = path.join(process.cwd(), `packages/${pkg}/dist/types`);

      if (fs.existsSync(tempPath)) {
        await fs.ensureDir(targetDir);
        await fs.copy(tempPath, targetDir);

        for (const entry of getEntries(pkg)) {
          await fs.copy(
            path.join(targetDir, `${entry}.d.ts`),
            path.join(targetDir, `${entry}.d.mts`)
          );
        }
      }
    }

    // Clean temp directory
    await fs.remove(path.join(process.cwd(), 'temp'));
  } catch (err) {
    signale.error('Failed to generate d.ts files');
    signale.error(err);
    process.exit(1);
  }
}

generateDts();
