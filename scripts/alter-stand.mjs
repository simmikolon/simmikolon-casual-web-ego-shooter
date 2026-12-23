// Ein alter Git-Stand als Kopie in smoke-out/alt-<commit>: nur die Dateien aus git, node_modules verlinkt.
// Gebraucht von diff-lauf.mjs und balance.mjs.
import { execFileSync, execSync } from 'node:child_process';
import { existsSync, mkdirSync, renameSync, rmSync, symlinkSync } from 'node:fs';
import { join } from 'node:path';

export const oldStand = (root, ref) => {
  const sha = execFileSync('git', ['rev-parse', '--short', '--verify', `${ref}^{commit}`], { cwd: root }).toString().trim();
  const dir = join(root, 'smoke-out', 'alt-' + sha);
  if (!existsSync(dir)) {
    // erst daneben auspacken, dann umbenennen: so dürfen mehrere Läufe zugleich beginnen
    const fresh = `${dir}-${process.pid}`;
    mkdirSync(fresh, { recursive: true });
    execSync(`git archive ${sha} | tar -x -C "${fresh}"`, { cwd: root, shell: '/bin/bash' });
    symlinkSync(join(root, 'node_modules'), join(fresh, 'node_modules'));
    try {
      renameSync(fresh, dir);
    } catch (e) {
      rmSync(fresh, { recursive: true });
      if (!existsSync(dir)) throw e;
    }
  }
  return { sha, dir };
};
