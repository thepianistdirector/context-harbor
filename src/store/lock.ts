import {
  closeSync, fstatSync, lstatSync, openSync, readFileSync, unlinkSync, writeFileSync,
} from "node:fs";
import { hostname } from "node:os";
import { join } from "node:path";

export class ArchiveLockedError extends Error {
  constructor(file: string) {
    super(`Archive locked at ${file}`);
    this.name = "ArchiveLockedError";
  }
}

function exclusive(file: string) {
  try {
    return openSync(file, "wx", 0o600);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "EEXIST") throw new ArchiveLockedError(file);
    throw error;
  }
}

function release(file: string, fd: number) {
  try {
    const owner = fstatSync(fd);
    const current = lstatSync(file, { throwIfNoEntry: false });
    if (current?.dev === owner.dev && current.ino === owner.ino) unlinkSync(file);
  } finally {
    closeSync(fd);
  }
}

function abandoned(file: string): boolean {
  try {
    if (!lstatSync(file).isFile()) return false;
    const lock = JSON.parse(readFileSync(file, "utf8"));
    if (lock.hostname !== hostname() || !Number.isSafeInteger(lock.pid) || lock.pid <= 0) return false;
    process.kill(lock.pid, 0);
    return false;
  } catch (error) {
    return (error as NodeJS.ErrnoException).code === "ESRCH";
  }
}

function acquire(file: string) {
  try {
    return exclusive(file);
  } catch (error) {
    if (!(error instanceof ArchiveLockedError) || !abandoned(file)) throw error;
    // Serialize contenders for a stale lock. Check again under the recovery lock
    // so another process's replacement is never removed on an old observation.
    const recovery = file + ".recovery";
    const guard = exclusive(recovery);
    try {
      if (!abandoned(file)) throw error;
      unlinkSync(file);
      return exclusive(file);
    } finally {
      release(recovery, guard);
    }
  }
}

export function withArchiveLock<T>(dir: string, run: () => T): T {
  const file = join(dir, "archive.lock");
  const fd = acquire(file);
  try {
    writeFileSync(fd, JSON.stringify({
      hostname: hostname(), pid: process.pid, timestamp: new Date().toISOString(),
    }));
    return run();
  } finally {
    release(file, fd);
  }
}
