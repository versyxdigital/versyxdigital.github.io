// The playground page: an editor on the left, and on the right the program's
// output plus every stage of the compiler for the same source.
//
// Depends on site.js (the OMG global).

(function () {
  'use strict';

  const OMG = window.OMG;
  const EXAMPLES_URL = new URL('examples/', OMG.ROOT);

  // =========================================================================
  // Examples
  // =========================================================================

  // Short programs kept inline, so there is always something to run even if
  // the examples folder cannot be fetched.
  const STARTERS = [
    {
      name: 'Hello, world',
      source: `;;;omg

emit "Hello, world!"
`,
    },
    {
      name: 'FizzBuzz',
      source: `;;;omg

# Count to 20. Multiples of 3 say Fizz, multiples of 5 say Buzz,
# and multiples of both say FizzBuzz.

alloc i := 1
loop i <= 20 {
    if i % 15 == 0 {
        emit "FizzBuzz"
    } elif i % 3 == 0 {
        emit "Fizz"
    } elif i % 5 == 0 {
        emit "Buzz"
    } else {
        emit i
    }
    i := i + 1
}
`,
    },
    {
      name: 'Guess the number',
      source: `;;;omg

# Think of a number, and say after each guess where it is.
alloc secret := random_bytes(1)[0] % 100 + 1
alloc tries := 0
emit "I think of a number from 1 to 100."

loop true {
    print("Your guess? ")
    alloc typed := stdin_readline()
    if typed == false or typed == "" { break }     # nobody wants to play

    alloc guess := int(typed)
    tries += 1
    if guess == secret {
        emit f"Yes! You needed {tries}."
        break
    }
    emit guess < secret ? "Higher." : "Lower."
}

emit f"It was {secret}."
`,
    },
    {
      name: 'Fibonacci',
      source: `;;;omg

proc fib(n) {
    if n < 2 { return n }
    return fib(n - 1) + fib(n - 2)
}

alloc i := 0
loop i < 15 {
    emit "fib(" + i + ") = " + fib(i)
    i := i + 1
}
`,
    },
    {
      name: 'Closures',
      source: `;;;omg

# Each call to make_counter returns a tick function with its own n.
proc make_counter() {
    alloc n := 0
    proc tick() {
        n := n + 1
        return n
    }
    return tick
}

alloc a := make_counter()
alloc b := make_counter()

emit a()        # 1
emit a()        # 2
emit b()        # 1
emit a()        # 3
`,
    },
    {
      name: 'Word count',
      source: `;;;omg

# Count how often each word appears, using a dictionary.

alloc text := "the quick brown fox jumps over the lazy dog the end"

proc split_words(s) {
    alloc words := []
    alloc word := ""
    alloc i := 0
    loop i < length(s) {
        if s[i] == " " {
            if word != "" { words := words + [word] }
            word := ""
        } else {
            word := word + s[i]
        }
        i := i + 1
    }
    if word != "" { words := words + [word] }
    return words
}

alloc counts := {}
alloc words := split_words(text)
alloc i := 0
loop i < length(words) {
    alloc w := words[i]
    if has_key(counts, w) {
        counts[w] := counts[w] + 1
    } else {
        counts[w] := 1
    }
    i := i + 1
}

alloc keys := dict_keys(counts)
alloc k := 0
loop k < length(keys) {
    emit keys[k] + ": " + counts[keys[k]]
    k := k + 1
}
`,
    },
    {
      name: 'f-strings & loops',
      source: `;;;omg

# Interpolated strings, compound assignment, else if, and 2-variable for loops.

alloc scores := {ada: 96, grace: 88, linus: 79, alan: 92}
alloc total := 0

for name, score in scores {
    alloc grade := "C"
    if score >= 90 {
        grade := "A"
    } else if score >= 80 {
        grade := "B"
    }
    emit f"{name}: {score} ({grade})"
    total += score
}

alloc names := dict_keys(scores)
emit f"average across {length(names)} people: {total / length(names)}"

for i, n in names {
    emit f"  #{i + 1} {n}"
}
`,
    },
    {
      name: 'Closures & higher-order',
      source: `;;;omg

# Anonymous procs, closures capturing locals by reference, and higher-order helpers.

proc map(xs, fn) {
    alloc out := []
    for x in xs {
        append(out, fn(x))
    }
    return out
}

proc filter(xs, pred) {
    alloc out := []
    for x in xs {
        if pred(x) {
            append(out, x)
        }
    }
    return out
}

proc make_multiplier(factor) {
    return proc(x) { return x * factor }
}

alloc nums := [1, 2, 3, 4, 5, 6]
alloc evens := filter(nums, proc(n) { return n % 2 == 0 })
alloc scaled := map(evens, make_multiplier(10))

emit f"evens:  {evens}"
emit f"scaled: {scaled}"
`,
    },
    {
      name: 'Byte buffers & hex',
      source: `;;;omg

# Hex, octal and binary literals, underscore separators, type_of, and byte lists.

alloc key := 0x5A
alloc magic := 0xCAFE_BABE
emit f"key=0x{hex(key)} ({binary(key, 8)}), magic={magic}, perms=0o755={0o755}"

proc xor_bytes(src, mask) {
    alloc n := length(src)
    alloc out := bytes_repeat(0, n)
    bytes_copy(src, 0, out, 0, n)
    alloc i := 0
    loop i < n {
        out[i] ^= mask
        i += 1
    }
    return out
}

alloc plain := to_bytes("Hello, OMG bytes!")
alloc cipher := xor_bytes(plain, key)
alloc roundtrip := xor_bytes(cipher, key)

emit f"type_of(plain) = {type_of(plain)} (list / byte list)"
emit f"encrypted: {cipher[:6]}..."
emit f"decrypted: {bytes_to_string(roundtrip)}"
`,
    },
    {
      name: 'Classes & OOP',
      source: `;;;omg

# First-class classes: extends, super, self, static, is / is not,
# polymorphism, bound methods, and callable instances (__call__).

class Animal {
    alloc species := "unknown"
    static alloc count := 0

    proc init(name) {
        self.name := name
        Animal.count += 1
    }

    proc speak() {
        return f"{self.name} makes a sound"
    }

    proc describe() {
        return f"[{self.species}] {self.speak()}"
    }

    static proc kingdom() {
        return "Animalia"
    }
}

class Dog extends Animal {
    alloc species := "canine"

    proc init(name, breed) {
        super.init(name)
        self.breed := breed
    }

    proc speak() {
        return f"{self.name} ({self.breed}) barks!"
    }
}

class Cat extends Animal {
    alloc species := "feline"

    proc speak() {
        return f"{self.name} meows."
    }
}

class Scaler {
    proc init(factor, offset) {
        self.factor := factor
        self.offset := offset
    }

    proc __call__(x) {
        return x * self.factor + self.offset
    }
}

alloc pets := [Dog("Rex", "Corgi"), Cat("Mochi"), Animal("Nemo")]
for pet in pets {
    emit pet.describe()
}

alloc rex := pets[0]
emit f"total={Animal.count}, kingdom={Dog.kingdom()}"
emit f"rex is Dog={rex is Dog}, is Animal={rex is Animal}, is not Cat={rex is not Cat}"

alloc to_f := Scaler(1.8, 32)
emit f"25 C = {25 |> to_f} F"
emit f"temps F: {[to_f(c) for c in [0, 10, 20, 100]]}"
`,
    },
    {
      name: 'Pipes, match & comprehensions',
      source: `;;;omg

# Wave 5 & 6 syntax: ranges, in, **, ??, |>, list & dict comprehensions,
# spreads, step slices, destructuring, match/case, bare return, and finally.

proc double(x) { return x * 2 }
proc add(a, b) { return a + b }

# Pipes, exponentiation, ranges & membership
emit f"pipe: {5 |> double |> add(3) |> proc(n) { return n ** 2 }}"
emit f"in range: {7 in 0..=10}, substring: {"mg" in "omglang"}"

# Nullish coalescing (only falls back on none, keeps 0 / false / "")
alloc cfg := {host: none, retries: 0}
emit f"host={cfg.host ?? "localhost"}, retries={cfg.retries ?? 3}"

# List & dict comprehensions, spreads, and step slices
alloc squares := [x ** 2 for x in 0..=10 if x % 2 == 0]
alloc lengths := {w: length(w) for w in ["ada", "grace", "linus"]}
alloc combined := [*squares[:3], 999, *squares[3:]]
alloc merged := {**lengths, alan: 4}

emit f"even squares: {squares}"
emit f"reversed:     {squares[::-1]}"
emit f"spread list:  {combined}"
emit f"merged dict:  {merged}"

# Destructuring in declarations, swaps & for loops
alloc [first, second] := [10, 20]
[first, second] := [second, first]
emit f"swapped: {first}, {second}"

alloc pairs := [["ok", 200], ["missing", 404], ["error", 500]]
for [label, code] in pairs {
    match code {
        case 200 { emit f"{code} ({label}) -> success" }
        case 404, 410 { emit f"{code} ({label}) -> not found" }
        else { emit f"{code} ({label}) -> server fault" }
    }
}

# Bare return & try / except / finally
proc safe_div(a, b, trace) {
    try {
        if b == 0 { return }
        return a / b
    } finally {
        append(trace, f"{a}/{b}")
    }
}

alloc trace := []
emit f"10/4={safe_div(10, 4, trace)}, 10/0 is none={safe_div(10, 0, trace) == none}"
emit f"finally trace: {trace}"
`,
    },
  ];

  // Programs from the examples folder of the OMG repository.
  const LIBRARY = [
    ['Language features', [
      ['assignment', 'Variables and scope'],
      ['bitwise', 'Bitwise operators'],
      ['floats', "Floats: Newton's square root"],
      ['dictionaries', 'Dictionaries'],
      ['higher_order', 'Functions as values'],
      ['import_modules', 'Importing a module'],
    ]],
    ['Algorithms', [
      ['prime_sieve', 'Prime sieve'],
      ['merge_sort', 'Merge sort'],
      ['maze_solver', 'Maze solver (breadth-first search)'],
      ['matrix_ops', 'Matrix multiplication'],
      ['hex_to_rgb', 'Hex colour to RGB'],
      ['permissions', 'Unix permission bits'],
      ['rot_13', 'ROT13 cipher'],
      ['tabula_recta', 'Tabula recta'],
    ]],
    ['Bigger programs', [
      ['stack_vm', 'A stack machine'],
      ['stack_vm_and_asm', 'A stack machine with an assembler'],
      ['donut', 'Spinning donut (animation)', 'js'],
    ]],
  ];

  // =========================================================================
  // Elements and state
  // =========================================================================

  const $ = (id) => document.getElementById(id);
  const $select = $('example');
  const $run = $('run');
  const $share = $('share');
  const $sourceMeta = $('sourceMeta');
  const $output = $('pane-output');
  const $stage = $('pane-stage');
  const $ref = $('pane-ref');
  const $statusDot = $('statusDot');
  const $statusLabel = $('statusLabel');
  const $statusDetail = $('statusDetail');
  const $engineNote = $('engineNote');
  const tabs = [...document.querySelectorAll('#tabs .tab')];
  const engineButtons = [...document.querySelectorAll('.seg [data-engine]')];

  const SOURCE_KEY = 'omg-source-v1';
  const SELECTION_KEY = 'omg-selection-v1';
  const ENGINE_KEY = 'omg-engine-v1';
  const STAGE_TABS = ['tokens', 'ast', 'bytecode', 'c', 'js'];

  const store = {
    get(key) {
      try {
        return localStorage.getItem(key);
      } catch (_) {
        return null;
      }
    },
    set(key, value) {
      try {
        if (value === null) localStorage.removeItem(key);
        else localStorage.setItem(key, value);
      } catch (_) {
        /* private mode or full: carry on without saving */
      }
    },
  };

  let engine = 'vm';
  let tab = 'output';
  let running = false;
  let stages = null; // the last explore() result
  let stagesFor = null; // the source it was made from
  let exploreTicket = 0;

  // Files every run can see: the module that the import example uses.
  const files = {};
  const filesReady = fetch(new URL('modules/math.omg', EXAMPLES_URL))
    .then((response) => (response.ok ? response.text() : Promise.reject(new Error('HTTP ' + response.status))))
    .then((text) => {
      files['modules/math.omg'] = text;
    })
    .catch(() => {
      /* imports of it will fail with a clear message from the compiler */
    });

  const terminal = OMG.createTerminal($output);

  // =========================================================================
  // Status bar
  // =========================================================================

  function setStatus(state, label, detail) {
    $statusDot.className = 'dot' + (state ? ' is-' + state : '');
    $statusLabel.textContent = label;
    $statusDetail.textContent = detail || '';
  }

  function setRunning(on) {
    running = on;
    $run.innerHTML = on ? OMG.icons.stop + ' Stop' : OMG.icons.play + ' Run';
    $run.title = on ? 'Stop the program' : 'Run (Ctrl+Enter)';
  }

  function setEngine(next, remember) {
    engine = next === 'js' ? 'js' : 'vm';
    for (const button of engineButtons) button.setAttribute('aria-pressed', button.dataset.engine === engine ? 'true' : 'false');
    $engineNote.textContent = engine === 'js' ? 'engine: compiled to JavaScript' : 'engine: bytecode on the OMG VM';
    if (remember) store.set(ENGINE_KEY, engine);
  }

  // =========================================================================
  // Editor
  // =========================================================================

  function updateMeta(source) {
    const lines = source.split('\n').length - (source.endsWith('\n') ? 1 : 0);
    $sourceMeta.textContent = lines + (lines === 1 ? ' line' : ' lines');
  }

  let exploreTimer = 0;
  const editor = OMG.createEditor($('source'), {
    gutter: true,
    onRun: run,
    onChange: (source) => {
      store.set(SOURCE_KEY, source);
      updateMeta(source);
      // A share link in the address bar describes the program as it was. Once
      // it is edited, drop the link so that a reload keeps the edits.
      if (location.hash.includes('code=')) history.replaceState(null, '', location.pathname + location.search);
      // Typing means the editor no longer shows the chosen example.
      if ($select.value !== '') {
        $select.value = '';
        store.set(SELECTION_KEY, null);
      }
      if (STAGE_TABS.includes(tab)) {
        clearTimeout(exploreTimer);
        exploreTimer = setTimeout(showStage, 350);
      }
    },
  });

  function setSource(source) {
    editor.value = source;
    store.set(SOURCE_KEY, source);
    updateMeta(source);
  }

  // =========================================================================
  // Running
  // =========================================================================

  async function run() {
    if (running) {
      OMG.stop('user');
      return;
    }
    await filesReady;
    selectTab('output');
    terminal.reset();
    setRunning(true);
    setStatus('busy', engine === 'js' ? 'compiling' : 'running', '');
    let wrote = false;

    const result = await OMG.run({
      source: editor.value,
      engine,
      files,
      onStart: () => setStatus('busy', 'running', ''),
      onStages: (found) => {
        stages = found;
        stagesFor = editor.value;
      },
      onOutput: (text) => {
        wrote = true;
        terminal.write(text);
      },
      onAsk: (answer) => {
        wrote = true;
        setStatus('busy', 'waiting for you', '');
        terminal.ask(answer);
      },
    });

    setRunning(false);
    if (result.stopped) {
      terminal.note('Stopped.', 'out-note');
      setStatus('', 'stopped', '');
    } else if (result.error) {
      terminal.note(result.error, 'out-err');
      setStatus('err', 'failed', OMG.formatMs(result.ms));
    } else {
      if (!wrote) terminal.note('(no output)', 'out-note');
      setStatus('ok', 'done', OMG.formatMs(result.ms));
    }
  }

  // =========================================================================
  // Tabs and compiler stages
  // =========================================================================

  function selectTab(name) {
    tab = name;
    for (const button of tabs) button.setAttribute('aria-selected', button.dataset.tab === name ? 'true' : 'false');
    $output.hidden = name !== 'output';
    $ref.hidden = name !== 'ref';
    $stage.hidden = !STAGE_TABS.includes(name);
    if (STAGE_TABS.includes(name)) showStage();
  }

  function paintStage() {
    const text = stages.stages[tab];
    if (text === undefined || /^\(skipped/.test(text)) {
      $stage.textContent = stages.error || '(nothing to show)';
      $stage.classList.add('out-err');
    } else {
      const failed = /^(lex|parse|compile|C-gen|JS-gen) error: /.test(text);
      $stage.textContent = failed ? OMG.cleanStageError(text) : text.split('<explorer>').join('<playground>');
      $stage.classList.toggle('out-err', failed);
    }
  }

  async function showStage() {
    const source = editor.value;
    if (stages && stagesFor === source) {
      paintStage();
      return;
    }
    const mine = ++exploreTicket;
    await filesReady;
    const found = await OMG.explore(source, { files });
    if (mine !== exploreTicket) return;
    stages = found;
    stagesFor = source;
    if (STAGE_TABS.includes(tab)) {
      const keep = $stage.scrollTop;
      paintStage();
      $stage.scrollTop = keep;
    }
  }

  // =========================================================================
  // Examples menu
  // =========================================================================

  function buildMenu() {
    const placeholder = document.createElement('option');
    placeholder.value = '';
    placeholder.textContent = 'Examples…';
    $select.appendChild(placeholder);

    const starters = document.createElement('optgroup');
    starters.label = 'Start here';
    STARTERS.forEach((starter, index) => {
      const option = document.createElement('option');
      option.value = 'starter:' + index;
      option.textContent = starter.name;
      starters.appendChild(option);
    });
    $select.appendChild(starters);

    for (const [label, items] of LIBRARY) {
      const group = document.createElement('optgroup');
      group.label = label;
      for (const [file, name, wantsEngine] of items) {
        const option = document.createElement('option');
        option.value = 'example:' + file;
        option.textContent = name;
        if (wantsEngine) option.dataset.engine = wantsEngine;
        group.appendChild(option);
      }
      $select.appendChild(group);
    }
  }

  async function loadSelection(value) {
    let source;
    if (value.startsWith('starter:')) {
      source = STARTERS[Number(value.slice(8))].source;
    } else if (value.startsWith('example:')) {
      const name = value.slice(8);
      try {
        const response = await fetch(new URL(encodeURIComponent(name) + '.omg', EXAMPLES_URL));
        if (!response.ok) throw new Error('HTTP ' + response.status);
        source = await response.text();
      } catch (e) {
        OMG.toast('Could not load that example: ' + e.message, 'error');
        return;
      }
    } else {
      return;
    }
    const option = $select.selectedOptions[0];
    // An example that needs the fast engine switches to it. Every other
    // example goes back to the VM, without changing the saved preference.
    setEngine(option && option.dataset.engine ? option.dataset.engine : store.get(ENGINE_KEY) || 'vm', false);
    if (running) OMG.stop('user');
    setSource(source);
    $select.value = value;
    store.set(SELECTION_KEY, value);
    run();
  }

  // =========================================================================
  // Wiring
  // =========================================================================

  buildMenu();
  setRunning(false);
  setEngine(store.get(ENGINE_KEY) || 'vm', false);

  $select.addEventListener('change', () => loadSelection($select.value));
  $run.addEventListener('click', run);
  for (const button of tabs) button.addEventListener('click', () => selectTab(button.dataset.tab));
  for (const button of engineButtons) {
    button.addEventListener('click', () => {
      setEngine(button.dataset.engine, true);
      if (!running) run();
    });
  }

  $share.addEventListener('click', async () => {
    const url = new URL(location.href);
    url.hash = 'code=' + (await OMG.share.encode(editor.value)) + (engine === 'js' ? '&engine=js' : '');
    // The address bar gets the link either way, so it can be copied by hand
    // where the page is not allowed to write to the clipboard.
    history.replaceState(null, '', url.href);
    try {
      await navigator.clipboard.writeText(url.href);
      OMG.toast('Link copied');
    } catch (_) {
      OMG.toast('The link is in the address bar');
    }
  });

  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && e.target !== editor.textarea) {
      e.preventDefault();
      run();
    }
  });

  // What to open with: a shared link wins, then whatever was here last time,
  // then the first starter.
  (async function start() {
    setStatus('busy', 'loading', 'the OMG compiler');
    OMG.preload('vm');

    const shared = await OMG.share.read();
    const saved = store.get(SOURCE_KEY);
    if (shared !== null) {
      setSource(shared);
      store.set(SELECTION_KEY, null);
      if (/[#&]engine=js(&|$)/.test(location.hash)) setEngine('js', false);
    } else if (saved !== null && saved.trim() !== '') {
      editor.value = saved;
      updateMeta(saved);
      const selection = store.get(SELECTION_KEY);
      if (selection && [...$select.options].some((option) => option.value === selection)) {
        $select.value = selection;
        const option = $select.selectedOptions[0];
        if (option.dataset.engine) setEngine(option.dataset.engine, false);
      }
    } else {
      setSource(STARTERS[0].source);
      $select.value = 'starter:0';
    }
    run();
    // Fetch the link packer while nothing else is going on, so that Share
    // can copy the link the moment it is pressed.
    setTimeout(OMG.share.warm, 1500);
  })();
})();
