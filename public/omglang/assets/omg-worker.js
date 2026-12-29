// OMG in a Web Worker.
//
// The page never runs OMG on its own thread. It posts source text here; this
// worker runs it and streams the output back, so a slow program (or one that
// never ends) leaves the page responsive and can be stopped by terminating
// the worker.
//
// Three programs can be loaded, each a single JavaScript file:
//
//   omg-web.js       The OMG compiler and the OMG virtual machine, both
//                    written in OMG, compiled to JavaScript by OMG's own
//                    JavaScript backend. Runs a program.
//   omg-explorer.js  The same, plus the C and JavaScript backends. Reports
//                    every stage: tokens, syntax tree, bytecode, C,
//                    JavaScript, then the program's output.
//   omg-rt.js        The runtime that every JavaScript file produced by the
//                    backend starts with. Used to run the JavaScript the
//                    explorer generated for a program.
//
// All three are built from the OMG repository
// (https://github.com/sentrychris/omglang) and are never edited here. To
// move the site to a newer OMG, run scripts/update-site.sh there: it builds
// the three files, tests them with this loader, and copies them in, together
// with std/, the standard library, whose modules are fetched when a program
// imports them.
//
// A bundle is a script that runs top to bottom, reading its input from a few
// `let` bindings at the top (args, the output functions, the file system).
// Those lines are rewritten to read from a host object, and the whole script
// becomes the body of a function. Calling the function runs the bundle from
// a clean state, which is exactly what a fresh `omg` process would be.

'use strict';

// ---------------------------------------------------------------------------
// Rewrites applied to a bundle's runtime header. Every one must match, so a
// change to omg_rt.js in the language repository fails loudly here instead of
// quietly writing to a console nobody reads.
// ---------------------------------------------------------------------------

const PATCHES = [
  [
    "let _omg_write = (s) => { console.log(s); };",
    "let _omg_write = (s) => { __host.write(String(s) + '\\n'); };",
  ],
  [
    "let _omg_print_raw = (s) => { process.stdout.write(s); };",
    "let _omg_print_raw = (s) => { __host.write(String(s)); };",
  ],
  [
    "let _omg_exit = (code) => { if (typeof process !== 'undefined') process.exit(Number(code)); };",
    "let _omg_exit = (code) => { throw new OmgError('Exit', '' + code); };",
  ],
  [
    "let _omg_fs = null;",
    "let _omg_fs = __host.fs;",
  ],
  [
    "let args = (typeof process !== 'undefined') ? process.argv.slice(1) : [];",
    "let args = __host.args;",
  ],
];

// The same, where a runtime may be too old or too new to have it.
const PATCHES_IF_THERE = [
  ["process.platform === 'linux' && _omg_fs.existsSync('/proc/self/fd')", 'false'],
  // What a program reads from the keyboard: see "A conversation" below.
  ["function omg_stdin_readline() {\n    if (typeof require === 'undefined') return false;", 'function omg_stdin_readline() {\n    return __host.readLine();'],
  ["function omg_stdin_read() {\n    if (typeof require === 'undefined') return '';", 'function omg_stdin_read() {\n    return __host.readAll();'],
  [
    "function omg_stdin_read_bytes() {\n    if (typeof require === 'undefined') return new OmgBytes(new Uint8Array(0), 0);",
    'function omg_stdin_read_bytes() {\n    return omg_bytes_from(Buffer.from(__host.readAll()));',
  ],
  ['while (Date.now() < end) { /* busy wait */ }', '__host.sleepUntil(end);'],
  ['const c = globalThis.crypto;', 'const c = __host.crypto;'],
];

function patchBundle(text, name) {
  let out = text;
  for (const [from, to] of PATCHES_IF_THERE) out = out.replace(from, () => to);
  for (const [from, to] of PATCHES) {
    if (!out.includes(from)) {
      throw new Error(name + ': the runtime header has changed (missing: ' + from.slice(0, 40) + '…)');
    }
    out = out.replace(from, () => to);
  }
  return out;
}

// The bundle is written for Node as well as the browser and checks for
// `process` and `require` to tell them apart. Both are passed in as
// undefined so it always takes the browser path, wherever this file runs.
function compileBundle(text, name) {
  // eslint-disable-next-line no-new-func
  return new Function('__host', 'process', 'require', 'Buffer', 'Date', 'performance', patchBundle(text, name));
}

// ---------------------------------------------------------------------------
// A small Buffer. The runtime's file handles keep their contents in Node
// Buffers; this covers the handful of methods they use.
// ---------------------------------------------------------------------------

class Buf extends Uint8Array {
  static alloc(n) {
    return new Buf(n);
  }
  static allocUnsafe(n) {
    return new Buf(n);
  }
  static from(data) {
    if (typeof data === 'string') {
      const bytes = new TextEncoder().encode(data);
      const b = new Buf(bytes.length);
      b.set(bytes);
      return b;
    }
    const b = new Buf(data.length);
    b.set(data);
    return b;
  }
  static concat(list) {
    let total = 0;
    for (const part of list) total += part.length;
    const b = new Buf(total);
    let at = 0;
    for (const part of list) {
      b.set(part, at);
      at += part.length;
    }
    return b;
  }
  copy(target, targetStart = 0, start = 0, end = this.length) {
    target.set(this.subarray(start, end), targetStart);
  }
  toString() {
    return new TextDecoder().decode(this);
  }
}

// ---------------------------------------------------------------------------
// An in-memory file system, new for every run. It gives `read_file`,
// `file_open`, `make_dir` and `import` something real to work on without
// touching the visitor's machine. Paths are relative to one root folder.
// ---------------------------------------------------------------------------

function normalisePath(path) {
  const parts = [];
  for (const part of String(path).replace(/\\/g, '/').split('/')) {
    if (part === '' || part === '.') continue;
    if (part === '..') parts.pop();
    else parts.push(part);
  }
  return parts.join('/');
}

function parentOf(path) {
  const cut = path.lastIndexOf('/');
  return cut < 0 ? '' : path.slice(0, cut);
}

// The numbers are those of Linux, but nothing outside of this file sees them.
const FLAGS = {
  O_RDONLY: 0,
  O_WRONLY: 1,
  O_RDWR: 2,
  O_CREAT: 64,
  O_EXCL: 128,
  O_TRUNC: 512,
  O_APPEND: 1024,
  O_DIRECTORY: 65536,
  O_NOFOLLOW: 131072,
};

const SAYS = {
  ENOENT: 'no such file or directory',
  ENOTDIR: 'not a directory',
  EISDIR: 'illegal operation on a directory',
  EEXIST: 'file already exists',
  ENOTEMPTY: 'directory not empty',
  EINVAL: 'invalid argument',
  EBADF: 'bad file descriptor',
  EAGAIN: 'standard input is not available',
  ENOSYS: 'a web page does not have this',
};

function fsError(code, path) {
  const error = new Error(code + ': ' + SAYS[code] + (path === undefined ? '' : ", '" + path + "'"));
  error.code = code;
  return error;
}

function createFs(seed) {
  // Every file and folder by its path. The root is ''.
  const nodes = new Map();
  // Open files by their number. 0 to 2 are the streams that a page lacks.
  const open = new Map();
  let number = 1;
  let nextFd = 3;

  const make = (path, isDir, mode) => {
    const now = Date.now();
    const node = { isDir, data: new Buf(0), size: 0, mode, inode: number++, read: now, written: now };
    nodes.set(path, node);
    return node;
  };
  make('', true, 0o755);

  const contents = (node) => node.data.subarray(0, node.size);

  // Room for `size` bytes, with zeros in what is new.
  const grow = (node, size) => {
    if (size > node.data.length) {
      const larger = new Buf(Math.max(size, node.data.length * 2, 64));
      larger.set(contents(node));
      node.data = larger;
    }
    if (size > node.size) node.size = size;
  };

  const cut = (node, size) => {
    if (size > node.size) grow(node, size);
    else {
      node.data.fill(0, size, node.size);
      node.size = size;
    }
    node.written = Date.now();
  };

  const look = (path) => {
    const node = nodes.get(normalisePath(path));
    if (!node) throw fsError('ENOENT', path);
    return node;
  };

  const addDirs = (path) => {
    let made = '';
    for (const part of normalisePath(path).split('/')) {
      if (part === '') continue;
      made = made === '' ? part : made + '/' + part;
      if (!nodes.has(made)) make(made, true, 0o755);
      else if (!nodes.get(made).isDir) throw fsError('ENOTDIR', path);
    }
  };

  // The names right below a folder.
  const inside = (p) => {
    const prefix = p === '' ? '' : p + '/';
    const names = [];
    for (const name of nodes.keys()) {
      if (name !== '' && name !== p && name.startsWith(prefix) && !name.slice(prefix.length).includes('/')) names.push(name.slice(prefix.length));
    }
    return names;
  };

  const opened = (fd) => {
    const file = open.get(fd);
    if (!file) throw fsError('EBADF');
    return file;
  };

  const stat = (node, options) => {
    const n = options && options.bigint ? BigInt : Number;
    const no = () => false;
    return {
      size: n(node.size),
      mode: n((node.isDir ? 0o40000 : 0o100000) | node.mode),
      mtimeMs: n(node.written),
      atimeMs: n(node.read),
      ctimeMs: n(node.written),
      mtimeNs: BigInt(node.written) * 1000000n,
      atimeNs: BigInt(node.read) * 1000000n,
      ino: n(node.inode),
      uid: n(0),
      gid: n(0),
      nlink: n(1),
      dev: n(1),
      rdev: n(0),
      blksize: n(4096),
      blocks: n(Math.ceil(node.size / 512)),
      isFile: () => !node.isDir,
      isDirectory: () => node.isDir,
      isSymbolicLink: no,
      isBlockDevice: no,
      isCharacterDevice: no,
      isFIFO: no,
      isSocket: no,
    };
  };

  const statSync = (path, options) => {
    const node = nodes.get(normalisePath(path));
    if (!node && options && options.throwIfNoEntry === false) return undefined;
    return stat(node || look(path), options);
  };

  const openSync = (path, flags, mode) => {
    const p = normalisePath(path);
    let node = nodes.get(p);
    if (node && flags & FLAGS.O_CREAT && flags & FLAGS.O_EXCL) throw fsError('EEXIST', path);
    if (node && node.isDir && flags & (FLAGS.O_WRONLY | FLAGS.O_RDWR)) throw fsError('EISDIR', path);
    if (!node) {
      if (!(flags & FLAGS.O_CREAT)) throw fsError('ENOENT', path);
      const parent = nodes.get(parentOf(p));
      if (!parent) throw fsError('ENOENT', path);
      if (!parent.isDir) throw fsError('ENOTDIR', path);
      node = make(p, false, mode === undefined ? 0o644 : mode & 0o755);
    } else if (flags & FLAGS.O_TRUNC) cut(node, 0);
    const fd = nextFd++;
    open.set(fd, { node, at: 0, adds: (flags & FLAGS.O_APPEND) !== 0 });
    return fd;
  };

  const writeSync = (fd, bytes, from = 0, count = bytes.length - from, place = null) => {
    const file = opened(fd);
    const at = file.adds ? file.node.size : place === null ? file.at : Number(place);
    grow(file.node, at + count);
    file.node.data.set(bytes.subarray(from, from + count), at);
    file.node.written = Date.now();
    if (place === null) file.at = at + count;
    return count;
  };

  const readFileSync = (path, encoding) => {
    // File descriptor 0 is standard input, which a web page does not have.
    if (typeof path !== 'string' && !open.has(path)) throw fsError('EAGAIN');
    const node = typeof path === 'string' ? look(path) : opened(path).node;
    if (node.isDir) throw fsError('EISDIR', path);
    return encoding ? contents(node).toString() : Buf.from(contents(node));
  };

  const writeFileSync = (path, data, options) => {
    const adds = options && options.flag === 'a';
    const fd = openSync(path, FLAGS.O_WRONLY | FLAGS.O_CREAT | (adds ? FLAGS.O_APPEND : FLAGS.O_TRUNC));
    writeSync(fd, Buf.from(data));
    open.delete(fd);
  };

  const setTimes = (path, read, written) => {
    const node = look(path);
    node.read = Math.round(Number(read) * 1000);
    node.written = Math.round(Number(written) * 1000);
  };

  const lacks = () => {
    throw fsError('ENOSYS');
  };

  for (const [path, text] of Object.entries(seed || {})) {
    addDirs(parentOf(normalisePath(path)));
    writeFileSync(path, text);
  }

  return {
    constants: FLAGS,
    readFileSync,
    writeFileSync,
    openSync,
    writeSync,
    readSync(fd, into, from, count, place) {
      const file = opened(fd);
      const at = place === null || place === undefined ? file.at : Number(place);
      const part = contents(file.node).subarray(at, at + count);
      into.set(part, from);
      if (place === null || place === undefined) file.at = at + part.length;
      return part.length;
    },
    closeSync(fd) {
      opened(fd);
      open.delete(fd);
    },
    fstatSync: (fd, options) => stat(opened(fd).node, options),
    fsyncSync: (fd) => void opened(fd),
    ftruncateSync: (fd, size) => cut(opened(fd).node, Number(size)),
    existsSync: (path) => nodes.has(normalisePath(path)),
    statSync,
    lstatSync: statSync,
    realpathSync(path) {
      look(path);
      return '/' + normalisePath(path);
    },
    readdirSync(path) {
      if (!look(path).isDir) throw fsError('ENOTDIR', path);
      return inside(normalisePath(path));
    },
    mkdirSync(path, options) {
      const p = normalisePath(path);
      const all = options && options.recursive;
      if (nodes.has(p) && !(all && nodes.get(p).isDir)) throw fsError('EEXIST', path);
      if (!all && !nodes.has(parentOf(p))) throw fsError('ENOENT', path);
      addDirs(p);
    },
    unlinkSync(path) {
      if (look(path).isDir) throw fsError('EISDIR', path);
      nodes.delete(normalisePath(path));
    },
    rmdirSync(path) {
      const p = normalisePath(path);
      if (!look(path).isDir) throw fsError('ENOTDIR', path);
      if (p === '') throw fsError('EINVAL', path);
      if (inside(p).length > 0) throw fsError('ENOTEMPTY', path);
      nodes.delete(p);
    },
    renameSync(from, to) {
      const old = normalisePath(from);
      const p = normalisePath(to);
      const node = look(from);
      const there = nodes.get(p);
      if (old === p) return;
      if (old === '' || (p + '/').startsWith(old + '/')) throw fsError('EINVAL', to);
      if (!nodes.has(parentOf(p))) throw fsError('ENOENT', to);
      if (there && there.isDir !== node.isDir) throw fsError(there.isDir ? 'EISDIR' : 'ENOTDIR', to);
      if (there && there.isDir && inside(p).length > 0) throw fsError('ENOTEMPTY', to);
      nodes.delete(p);
      for (const [name, moved] of [...nodes]) {
        if (name !== old && !name.startsWith(old + '/')) continue;
        nodes.delete(name);
        nodes.set(p + name.slice(old.length), moved);
      }
    },
    chmodSync(path, mode) {
      look(path).mode = Number(mode);
    },
    utimesSync: setTimes,
    lutimesSync: setTimes,
    symlinkSync: lacks,
    linkSync: lacks,
    readlinkSync(path) {
      look(path);
      throw fsError('EINVAL', path);
    },
    lchownSync: lacks,
    statfsSync: lacks,
    // Not part of Node's API: lists what a run left behind, for the page.
    snapshot() {
      const out = {};
      for (const [name, node] of nodes) if (!node.isDir) out[name] = contents(node).toString();
      return out;
    },
  };
}

// ---------------------------------------------------------------------------
// The standard library. `import "std/json"` finds std/json.omg in the file
// system of the run, so the modules that a program names, and the ones those
// name, are put there first.
// ---------------------------------------------------------------------------

// Inside of the library a module may name another one by its file alone.
function stdImports(text, isLibrary) {
  const names = [];
  const pattern = isLibrary === true
    ? /^[ \t]*import[ \t]+"(?:std\/)?([a-z0-9_]+)(?:\.omg)?"/gm
    : /^[ \t]*import[ \t]+"std\/([a-z0-9_]+)(?:\.omg)?"/gm;
  let found;
  while ((found = pattern.exec(text)) !== null) names.push(found[1]);
  return names;
}

/**
 * @param {string[]} texts  the program, and the files it may import
 * @param {(name: string) => Promise<string|null>} read  the text of a module,
 *        or null if there is none: then the compiler says so in its own words
 * @returns {Promise<object>} { 'std/json.omg': text }
 */
async function stdFiles(texts, read) {
  const files = {};
  const seen = new Set();
  let wanted = texts.flatMap((text) => stdImports(text));
  while (wanted.length > 0) {
    const fresh = [...new Set(wanted)].filter((name) => !seen.has(name));
    for (const name of fresh) seen.add(name);
    const got = await Promise.all(fresh.map(read));
    wanted = [];
    fresh.forEach((name, i) => {
      if (got[i] === null) return;
      files['std/' + name + '.omg'] = got[i];
      wanted.push(...stdImports(got[i], true));
    });
  }
  return files;
}

// ---------------------------------------------------------------------------
// One run.
// ---------------------------------------------------------------------------

const OUTPUT_LIMIT = 2000000; // characters
const FLUSH_EVERY_MS = 40;

class OutputLimit extends Error {}
class StopEarly extends Error {}
class Question extends Error {}

// ---------------------------------------------------------------------------
// A conversation. A program in a worker cannot wait for a key: nothing reaches
// the worker before the program has ended. So when it wants a line that nobody
// has typed yet, the run ends there, the page asks, and the program runs again
// from the start with that line. What it has shown before is not shown twice,
// and the clock and the dice say what they said the first time, so it comes to
// the same place and goes on.
// ---------------------------------------------------------------------------

const REMEMBERED = 500000; // readings of the clock and the dice

class Conversation {
  constructor() {
    this.lines = [];
    this.ended = false; // nothing more will be typed
    this.shown = 0; // characters of output that the page has
    this.told = []; // what the clock and the dice have said
  }

  answer(line) {
    if (line === null) this.ended = true;
    else this.lines.push(line);
  }

  begin() {
    this.nextLine = 0;
    this.nextTold = 0;
    this.written = 0;
  }

  // The same answer as in the run before, or a new one from `ask`.
  tell(ask) {
    if (this.nextTold < this.told.length) return this.told[this.nextTold++];
    const value = ask();
    if (this.told.length < REMEMBERED) {
      this.told.push(value);
      this.nextTold++;
    } else this.forgets = true;
    return value;
  }

  get repeats() {
    return this.nextTold < this.told.length || this.written < this.shown;
  }

  // The part of `text` that the page does not have yet.
  fresh(text) {
    const from = Math.max(0, this.shown - this.written);
    this.written += text.length;
    this.shown = Math.max(this.shown, this.written);
    return text.slice(from);
  }
}

// The explorer prints this line before it runs the program on the VM.
const RUN_STAGE = '___OMG_EXPLORER_STAGE___run___OMG_EXPLORER_STAGE___';

/**
 * Runs a compiled bundle once.
 *
 * @param {Function} program  the result of compileBundle
 * @param {string[]} args     what the bundle sees as its command line
 * @param {object}   options  files:      { path: text } for the file system
 *                            onOutput:   called with each chunk of output
 *                            talk:       a Conversation, or nothing: then there
 *                                        is nothing to read from the keyboard
 *                            stopAt:     stop quietly when this text is printed
 *                            traceback:  the bundle is the user's own program,
 *                                        so its traceback is worth showing
 * @returns {{ ok: boolean, error: string, exitCode: number, files: object, asks: boolean }}
 *          `asks`: it wants a line; give it to the conversation and run again
 */
function runBundle(program, args, options) {
  const fs = createFs(options.files);
  let pending = '';
  let total = 0;
  let lastFlush = Date.now();

  const talk = options.talk || new Conversation();
  if (!options.talk) talk.answer(null);
  talk.begin();

  const flush = () => {
    if (pending !== '') {
      options.onOutput(pending);
      pending = '';
    }
    lastFlush = Date.now();
  };

  // What is typed is seen, as in a terminal.
  const nextLine = () => {
    if (talk.nextLine < talk.lines.length) {
      const line = talk.lines[talk.nextLine++];
      host.write(line + '\n');
      return line;
    }
    if (talk.ended || talk.forgets) return false;
    throw new Question();
  };

  const clock = class extends Date {
    static now() {
      return talk.tell(() => Date.now());
    }
  };
  const stopwatch = { now: () => talk.tell(() => performance.now()) };

  const host = {
    args,
    fs,
    readLine: nextLine,
    readAll() {
      const lines = [];
      for (let line = nextLine(); line !== false; line = nextLine()) lines.push(line + '\n');
      return lines.join('');
    },
    crypto: {
      getRandomValues(into) {
        into.set(talk.tell(() => crypto.getRandomValues(new Uint8Array(into.length))));
        return into;
      },
    },
    sleepUntil(end) {
      if (talk.repeats) return;
      flush();
      while (Date.now() < end);
    },
    write(text) {
      if (options.stopAt && text.startsWith(options.stopAt)) throw new StopEarly();
      // A program that redraws the screen (clear, or cursor to the top) is
      // animating, not piling up output, so the count starts again.
      if (text.indexOf('\x1b[H') >= 0 || text.indexOf('\x1b[2J') >= 0) total = 0;
      total += text.length;
      if (total > OUTPUT_LIMIT) throw new OutputLimit();
      pending += talk.fresh(text);
      if (Date.now() - lastFlush >= FLUSH_EVERY_MS) flush();
    },
  };

  let ok = true;
  let error = '';
  let exitCode = 0;
  let asks = false;
  try {
    program(host, undefined, undefined, Buf, clock, stopwatch);
  } catch (e) {
    if (e instanceof Question) {
      asks = true;
    } else if (e instanceof StopEarly) {
      // Asked for: nothing went wrong.
    } else if (e instanceof OutputLimit) {
      ok = false;
      error = 'Stopped: the program printed more than ' + OUTPUT_LIMIT / 1000000 + ' million characters.';
    } else if (e && e.kind === 'Exit') {
      // exit(code) and exit_with_error(message) both arrive here. exit(n)
      // inside the VM surfaces as a traceback ending "Exit: n". Any other
      // message is an error the program did not catch.
      const message = String(e.omgMessage);
      const status = /^(-?\d+)$/.exec(message) || /(?:^|\n)Exit: (-?\d+)\s*$/.exec(message);
      if (status) {
        exitCode = Number(status[1]);
        ok = exitCode === 0;
        if (!ok) error = 'Exited with status ' + exitCode + '.';
      } else {
        ok = false;
        exitCode = 1;
        error = message;
      }
    } else if (e && e.kind !== undefined && e.omgMessage !== undefined) {
      // An error raised by the bundle itself, which in practice means the
      // compiler rejecting the source. Its own traceback points into the
      // compiler, so only the message is worth showing.
      ok = false;
      exitCode = 1;
      const message = String(e.omgMessage);
      if (options.traceback && String(e.message).startsWith('Traceback')) error = e.message;
      else error = e.kind === 'RuntimeError' && /^[A-Za-z]+Error: /.test(message) ? message : e.kind + ': ' + message;
    } else if (e instanceof RangeError && /call stack/i.test(e.message)) {
      ok = false;
      exitCode = 1;
      error = 'RecursionError: the program recursed too deeply for the browser to follow.';
    } else {
      ok = false;
      exitCode = 1;
      error = 'Internal error: ' + (e && e.message ? e.message : String(e));
    }
  }
  flush();
  return { ok, error, exitCode, files: fs.snapshot(), asks };
}

// The JavaScript backend's output has a short comment where the native build
// would paste the runtime. Putting the real runtime in front gives a complete
// program, which can then be run like any other bundle.
function linkGeneratedJs(js, runtime) {
  return runtime + '\n' + js;
}

// ---------------------------------------------------------------------------
// Worker plumbing.
// ---------------------------------------------------------------------------

if (typeof module !== 'undefined' && module.exports) {
  // Loaded by Node for tests.
  module.exports = { compileBundle, runBundle, Conversation, linkGeneratedJs, createFs, normalisePath, stdImports, stdFiles };
} else {
  const FILES = { vm: 'omg-web.js', explorer: 'omg-explorer.js', runtime: 'omg-rt.js' };
  const texts = {};
  const programs = {};

  const fetchText = (kind) => {
    if (!texts[kind]) {
      texts[kind] = fetch(new URL(FILES[kind], self.location.href)).then((response) => {
        if (!response.ok) throw new Error(FILES[kind] + ': HTTP ' + response.status);
        return response.text();
      });
      texts[kind].catch(() => {
        delete texts[kind];
      });
    }
    return texts[kind];
  };

  const modules = {};

  const fetchModule = (name) => {
    if (!modules[name]) {
      modules[name] = fetch(new URL('std/' + name + '.omg', self.location.href)).then((response) => {
        if (response.status === 404) return null;
        if (!response.ok) throw new Error('std/' + name + ': HTTP ' + response.status);
        return response.text();
      });
      modules[name].catch(() => {
        delete modules[name];
      });
    }
    return modules[name];
  };

  const loadProgram = (kind) => {
    if (!programs[kind]) {
      programs[kind] = fetchText(kind).then((text) => compileBundle(text, FILES[kind]));
      programs[kind].catch(() => {
        delete programs[kind];
      });
    }
    return programs[kind];
  };

  let waiting = null; // the program that has asked

  self.onmessage = async (event) => {
    const message = event.data;
    const id = message.id;
    try {
      if (message.type === 'answer') {
        if (!waiting || waiting.id !== id) return;
        const { talk, go } = waiting;
        waiting = null;
        talk.answer(message.line);
        go();
        return;
      }
      waiting = null;
      if (message.type === 'load') {
        await (message.kind === 'runtime' ? fetchText('runtime') : loadProgram(message.kind));
        self.postMessage({ type: 'loaded', id });
        return;
      }

      let program;
      let args;
      const extra = {};
      if (message.type === 'run') {
        // Compile to bytecode, then interpret it on the OMG virtual machine.
        program = await loadProgram('vm');
        args = ['<playground>', message.source];
      } else if (message.type === 'explore') {
        program = await loadProgram('explorer');
        args = ['<omg-explorer>', '<source>', message.source];
        if (!message.run) extra.stopAt = RUN_STAGE;
      } else if (message.type === 'run-js') {
        // Run JavaScript that the explorer's backend generated.
        const runtime = await fetchText('runtime');
        program = compileBundle(linkGeneratedJs(message.js, runtime), 'generated JavaScript');
        args = ['<playground>'];
        extra.traceback = true;
      } else {
        throw new Error('unknown message: ' + message.type);
      }

      const files = message.files || {};
      const std = message.source === undefined ? {} : await stdFiles([message.source, ...Object.values(files)], fetchModule);

      const talk = new Conversation();
      if (!message.asks) talk.answer(null);
      let ms = 0;
      const go = () => {
        self.postMessage({ type: 'start', id });
        const started = performance.now();
        const result = runBundle(program, args, {
          ...extra,
          talk,
          files: { ...std, ...files },
          onOutput: (text) => self.postMessage({ type: 'out', id, text }),
        });
        ms += performance.now() - started;
        if (result.asks) {
          waiting = { id, talk, go };
          self.postMessage({ type: 'ask', id });
          return;
        }
        self.postMessage({
          type: 'done',
          id,
          ok: result.ok,
          error: result.error,
          exitCode: result.exitCode,
          files: Object.fromEntries(Object.entries(result.files).filter(([name]) => !(name in std))),
          ms,
        });
      };
      go();
    } catch (e) {
      self.postMessage({ type: 'done', id, ok: false, error: 'Could not start: ' + (e && e.message ? e.message : String(e)), exitCode: 1, files: {}, ms: 0 });
    }
  };
}
