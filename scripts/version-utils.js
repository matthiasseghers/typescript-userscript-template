import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const versionPattern = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;

const projectRoot = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

export function resolveProjectRoot(args, expectedArgumentCount) {
  const rootFlag = args.indexOf('--root');
  if (rootFlag !== -1) {
    const rootValue = args[rootFlag + 1];
    if (!rootValue || args.length !== expectedArgumentCount + 2) return null;
    const root = path.resolve(rootValue);
    args.splice(rootFlag, 2);
    return args.length === expectedArgumentCount ? root : null;
  }

  return args.length === expectedArgumentCount ? projectRoot : null;
}
