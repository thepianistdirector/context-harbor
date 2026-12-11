import { posix, win32 } from "node:path";

export function defaultArchiveDir({ platform, env, homedir }: {
  platform: NodeJS.Platform; env: NodeJS.ProcessEnv; homedir: string;
}): string {
  const path = platform === "win32" ? win32 : posix;
  const override = env.CONTEXT_HARBOR_HOME;
  if (override !== undefined) {
    if (!path.isAbsolute(override)) throw new Error("CONTEXT_HARBOR_HOME must be an absolute path");
    return override;
  }
  if (platform === "win32") {
    return path.join(env.APPDATA || path.join(homedir, "AppData", "Roaming"), "Context Harbor");
  }
  if (platform === "darwin") return path.join(homedir, "Library", "Application Support", "Context Harbor");
  const xdg = env.XDG_DATA_HOME;
  const base = xdg && path.isAbsolute(xdg) ? xdg : path.join(homedir, ".local", "share");
  return path.join(base, "context-harbor");
}
