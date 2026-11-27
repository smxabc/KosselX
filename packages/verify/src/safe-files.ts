import {
  closeSync,
  constants,
  fstatSync,
  lstatSync,
  mkdirSync,
  openSync,
  opendirSync,
  readSync,
  realpathSync,
  writeFileSync,
  type Dirent,
  type Stats,
} from "node:fs";
import { basename, dirname, isAbsolute, relative, resolve, sep } from "node:path";

type TextRead =
  | { kind: "text"; content: string; bytes: number; raw: Uint8Array }
  | { kind: "skipped"; bytes: number };

const decoder = new TextDecoder("utf-8", { fatal: true });
const noFollow = constants.O_NOFOLLOW | constants.O_NONBLOCK;

function sameEntry(first: Stats, second: Stats): boolean {
  return first.dev === second.dev && first.ino === second.ino;
}

function hasParentSegment(path: string): boolean {
  return path.split(/[\\/]/u).includes("..");
}

export function isJsonBasename(name: string): boolean {
  return /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,100}\.json$/u.test(name) &&
    !name.includes("..");
}

export function isDirectoryBasename(name: string): boolean {
  return /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,100}$/u.test(name) && !name.includes("..");
}

export class SafeFiles {
  readonly #root: string;
  readonly #identity: Stats;

  constructor(path: string) {
    if (hasParentSegment(path)) throw new Error("Unsafe project path.");
    this.#root = resolve(path);
    this.#identity = lstatSync(this.#root);
    if (!this.#identity.isDirectory() || realpathSync(this.#root) !== this.#root) {
      throw new Error("Unsafe project directory.");
    }
  }

  static createDirectory(path: string): SafeFiles {
    if (hasParentSegment(path)) throw new Error("Unsafe output path.");
    const absolute = resolve(path);
    return new SafeFiles(dirname(absolute)).createChildDirectory(basename(absolute));
  }

  createChildDirectory(name: string): SafeFiles {
    if (!isDirectoryBasename(name)) throw new Error("Invalid output directory name.");
    const absolute = this.#path(name);
    const before = this.#checkDirectory(this.#root);
    mkdirSync(absolute, { mode: 0o700 });
    if (!sameEntry(before, this.#checkDirectory(this.#root))) {
      throw new Error("Output directory changed.");
    }
    return new SafeFiles(absolute);
  }

  #path(name: string): string {
    const absolute = resolve(this.#root, name);
    const within = relative(this.#root, absolute);
    if (isAbsolute(name) || hasParentSegment(name) ||
        within === ".." || within.startsWith(`..${sep}`) || isAbsolute(within)) {
      throw new Error("Unsafe relative path.");
    }
    return absolute;
  }

  #checkDirectory(path: string): Stats {
    const current = lstatSync(path);
    if (!current.isDirectory() || realpathSync(path) !== path ||
        !sameEntry(this.#identity, lstatSync(this.#root))) {
      throw new Error("Unsafe directory.");
    }
    return current;
  }

  readText(name: string, maxBytes: number): TextRead {
    let fd: number | undefined;
    let bytes = 0;
    try {
      const path = this.#path(name);
      const parent = dirname(path);
      const parentBefore = this.#checkDirectory(parent);
      const entry = lstatSync(path);
      if (!entry.isFile() || entry.nlink !== 1 || entry.size > maxBytes) {
        return { kind: "skipped", bytes };
      }
      fd = openSync(path, constants.O_RDONLY | noFollow);
      const opened = fstatSync(fd);
      if (!opened.isFile() || opened.nlink !== 1 || opened.size > maxBytes ||
          !sameEntry(entry, opened) || !sameEntry(parentBefore, this.#checkDirectory(parent))) {
        return { kind: "skipped", bytes };
      }

      const buffer = Buffer.allocUnsafe(maxBytes);
      while (bytes < buffer.length) {
        const count = readSync(fd, buffer, bytes, buffer.length - bytes, null);
        if (count === 0) break;
        bytes += count;
      }
      const data = buffer.subarray(0, bytes);
      const final = fstatSync(fd);
      if (final.nlink !== 1 || final.size !== opened.size || final.size !== bytes ||
          final.mtimeMs !== opened.mtimeMs || final.ctimeMs !== opened.ctimeMs || data.includes(0)) {
        return { kind: "skipped", bytes };
      }
      return { kind: "text", content: decoder.decode(data), bytes, raw: data };
    } catch {
      return { kind: "skipped", bytes };
    } finally {
      if (fd !== undefined) closeSync(fd);
    }
  }

  hasNonEmptyRegularFile(name: string): boolean {
    try {
      const path = this.#path(name);
      const parent = dirname(path);
      const before = this.#checkDirectory(parent);
      const entry = lstatSync(path);
      return entry.isFile() && entry.size > 0 && entry.nlink === 1 &&
        sameEntry(before, this.#checkDirectory(parent));
    } catch {
      return false;
    }
  }

  entries(name: string, limit: number): { items: Dirent[]; truncated: boolean } {
    const path = this.#path(name);
    const before = this.#checkDirectory(path);
    const dir = opendirSync(path, { bufferSize: 32 });
    try {
      if (!sameEntry(before, this.#checkDirectory(path))) throw new Error("Directory changed.");
      const items: Dirent[] = [];
      for (let item = dir.readSync(); item !== null; item = dir.readSync()) {
        if (items.length === limit) return { items, truncated: true };
        items.push(item);
      }
      return { items, truncated: false };
    } finally {
      dir.closeSync();
    }
  }

  createJson(name: string, value: unknown): void {
    if (!isJsonBasename(name)) throw new Error("Invalid output name.");
    this.createText(name, `${JSON.stringify(value, null, 2)}\n`);
  }

  createText(name: string, content: string): void {
    this.createFile(name, content);
  }

  createFile(name: string, content: string | Uint8Array): void {
    if (!/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,100}\.(?:json|md|svg|html)$/u.test(name) || name.includes("..")) {
      throw new Error("Invalid output name.");
    }
    const path = this.#path(name);
    const before = this.#checkDirectory(this.#root);
    const fd = openSync(path, constants.O_WRONLY | constants.O_CREAT | constants.O_EXCL | noFollow, 0o600);
    try {
      const opened = fstatSync(fd);
      if (!opened.isFile() || opened.nlink !== 1 || !sameEntry(opened, lstatSync(path)) ||
          !sameEntry(before, this.#checkDirectory(this.#root))) {
        throw new Error("Output changed.");
      }
      writeFileSync(fd, content, "utf8");
    } finally {
      closeSync(fd);
    }
  }
}
