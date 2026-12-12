import {
  closeSync, constants, fstatSync, fsyncSync, linkSync, lstatSync, openSync,
  readSync, unlinkSync, writeFileSync,
} from "node:fs";
import { randomUUID } from "node:crypto";
import { requireValid } from "./pack.js";

const limit = 2 ** 20;

// One explicitly named local file. No directory walk or source lookup.
export function readText(file: string): string {
  requireValid(lstatSync(file).isFile());
  const fd = openSync(file, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
  try {
    const info = fstatSync(fd);
    requireValid(info.isFile() && info.size <= limit);
    const bytes = Buffer.alloc(info.size + 1);
    let n = 0;
    while (n < bytes.length) {
      const count = readSync(fd, bytes, n, bytes.length - n, null);
      if (!count) break;
      n += count;
    }
    requireValid(n === info.size);
    return new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes.subarray(0, n));
  } finally {
    closeSync(fd);
  }
}

// Link a finished file into place without replacing an existing file or link.
export function saveNew(file: string, text: string) {
  requireValid(Buffer.byteLength(text) <= limit);
  const temp = file + "." + randomUUID() + ".tmp";
  const fd = openSync(temp, "wx", 0o600);
  try {
    try {
      writeFileSync(fd, text);
      fsyncSync(fd);
    } finally {
      closeSync(fd);
    }
    linkSync(temp, file);
  } finally {
    unlinkSync(temp);
  }
}
