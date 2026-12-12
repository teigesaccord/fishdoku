/**
 * "How to play" view: a button that opens an in-page, dismissible overlay with
 * the rules and controls. It is static content with no game state, so the entry
 * point wires it directly without going through the app instance.
 *
 * Closes on the "Got it" button, a tap on the backdrop, or Escape. Focus moves
 * into the dialog on open and back to the opening button on close.
 */

import { WEEKDAY_NAMES, WEEKDAY_SIZE } from "../core/daily";
import { PAR_MS } from "../core/par";
import { SPECIES } from "../core/species";
import { formatTime } from "../share";

export interface HelpView {
  show(): void;
  hide(): void;
  readonly isOpen: () => boolean;
}

/** Build a paragraph from text and inline glyph chips, e.g. ["Tap ", glyph("x")]. */
function para(...parts: (string | Node)[]): HTMLParagraphElement {
  const p = document.createElement("p");
  p.append(...parts);
  return p;
}

/** A small cell-styled chip showing a board glyph inline in the text. */
function glyph(text: string, kind: "fish" | "ruled" | "conflict" | "auto"): HTMLElement {
  const span = document.createElement("span");
  span.className = `help-glyph help-glyph-${kind}`;
  span.textContent = text;
  return span;
}

function strong(text: string): HTMLElement {
  const b = document.createElement("strong");
  b.textContent = text;
  return b;
}

function heading(text: string): HTMLHeadingElement {
  const h = document.createElement("h3");
  h.textContent = text;
  return h;
}

/**
 * The weekday size ramp, drawn from the same table that sizes the puzzles, so
 * the help text can never drift from what a player actually meets. Monday-first
 * so the shape of the week reads top to bottom; the tables are Sunday-indexed.
 */
function weekdayRamp(): HTMLElement {
  const fig = document.createElement("figure");
  fig.className = "help-ramp";
  const order = [1, 2, 3, 4, 5, 6, 0]; // Mon..Sat, then Sun.
  const width = Math.max(...WEEKDAY_NAMES.map((name) => name.length));
  const pre = document.createElement("pre");
  pre.textContent = order
    .map((w) => `${WEEKDAY_NAMES[w].padEnd(width)}  ${WEEKDAY_SIZE[w]} x ${WEEKDAY_SIZE[w]}`)
    .join("\n");
  const caption = document.createElement("figcaption");
  caption.textContent =
    "A puzzle on every day of the week, Saturday and Sunday included. The week starts easy on Monday, peaks on Friday and eases back at the weekend.";
  fig.append(pre, caption);
  return fig;
}

/** The two Deep Water rules that link the layers. */
function deepRules(): HTMLUListElement {
  const list = document.createElement("ul");
  list.className = "help-rules help-deep-rules";
  const pillar = document.createElement("li");
  pillar.append(strong("One fish per pillar: "), "no two fish in the same spot in different layers.");
  const touch = document.createElement("li");
  touch.append(
    strong("No touching through the water: "),
    "a fish can't sit right beside, above or below (on the grid) a fish in the other layer. Diagonal is fine.",
  );
  list.append(pillar, touch);
  return list;
}

/** A small ASCII picture of the "+" shadow a fish casts on the next layer. */
function shadowExample(): HTMLElement {
  const fig = document.createElement("figure");
  fig.className = "help-shadow";
  const pre = document.createElement("pre");
  pre.textContent = [
    " surface       deep",
    " . . . . .     . . . . .",
    " . . . . .     . . x . .",
    " . . ><> .     . x x x .",
    " . . . . .     . . x . .",
    " . . . . .     . . . . .",
  ].join("\n");
  const caption = document.createElement("figcaption");
  caption.textContent = "A fish in one layer rules out a + shape in the other layer.";
  fig.append(pre, caption);
  return fig;
}

/** The par times, drawn from the same table the header and the scoring use. */
function parTable(): HTMLElement {
  const fig = document.createElement("figure");
  fig.className = "help-par";
  const rows: string[] = [];
  for (const mode of ["classic", "deep"] as const) {
    const label = mode === "deep" ? "Deep" : "Classic";
    for (const size of Object.keys(PAR_MS[mode]).map(Number).sort((a, b) => a - b)) {
      rows.push(`${label} ${size} x ${size}  ${formatTime(PAR_MS[mode][size])}`);
    }
  }
  const pre = document.createElement("pre");
  pre.textContent = rows.join("\n");
  const caption = document.createElement("figcaption");
  caption.textContent =
    "Par depends only on the size, never on the day or the puzzle, so a fast solve earns the same rarity wherever it happens.";
  fig.append(pre, caption);
  return fig;
}

/** The species each mode earns, in the order the tiers award them. */
function speciesTable(): HTMLElement {
  const fig = document.createElement("figure");
  fig.className = "help-species";
  const bands = ["over par", "at or under par", "at or under 3/4 par", "at or under 1/2 par"];
  const rows: string[] = [];
  for (const mode of ["classic", "deep"] as const) {
    rows.push(mode === "deep" ? "Deep Water" : "Classic");
    SPECIES[mode].forEach((species, i) => {
      rows.push(`  ${species.glyph.padEnd(10)} ${species.name.padEnd(11)} ${bands[i]}`);
    });
  }
  const pre = document.createElement("pre");
  pre.textContent = rows.join("\n");
  const caption = document.createElement("figcaption");
  caption.textContent =
    "Every solve adds one fish to your aquarium, and the faster it is against par the rarer the fish. Deep Water earns rarer species than Classic.";
  fig.append(pre, caption);
  return fig;
}

/** The Mlee Mode section: what it does, what it applies to and what it costs. */
function mleeSection(): HTMLElement {
  const section = document.createElement("section");
  section.className = "help-mlee";
  section.append(
    heading("Mlee Mode"),
    para(
      "Stuck? Tap ",
      strong("Mlee"),
      " to make a puzzle easier. It hides the timer and par, and crosses off ",
      glyph("·x·", "auto"),
      " every cell that can't hold a fish because of a fish you've already placed.",
    ),
    para(
      "It applies to one puzzle in one mode: the same day's other mode, and every other day, start with it off.",
    ),
    para(
      "Turning it on before you've solved a puzzle costs that puzzle's fish: it won't earn one, and Mlee stays on until it's solved. Once a puzzle is solved, you can switch Mlee on and off freely for replays.",
    ),
  );
  return section;
}

/** Wire the help button and overlay element; returns its controls. */
export function initHelp(overlay: HTMLElement, openBtn: HTMLButtonElement): HelpView {
  const box = document.createElement("div");
  box.className = "win-box help-box";

  const title = document.createElement("h2");
  title.id = "help-title";
  title.textContent = "How to play";
  overlay.setAttribute("aria-labelledby", title.id);

  const rules = document.createElement("ul");
  rules.className = "help-rules";
  for (const rule of [
    "every row",
    "every column",
    "every pond (each coloured region)",
  ]) {
    const li = document.createElement("li");
    li.textContent = rule;
    rules.appendChild(li);
  }

  const closeBtn = document.createElement("button");
  closeBtn.type = "button";
  closeBtn.className = "win-share help-close";
  closeBtn.textContent = "Got it";

  box.append(
    title,
    para("Place exactly one fish ", glyph("><>", "fish"), " in:"),
    rules,
    para("Fish can't touch each other, ", strong("not even diagonally"), "."),
    heading("Controls"),
    para("Tap a cell to cycle: empty → ", glyph("x", "ruled"), " (no fish here) → ", glyph("><>", "fish"), " → empty."),
    para("Drag from an empty cell to cross off a run of cells. Drag from an ", glyph("x", "ruled"), " to erase them."),
    para("A fish shown as ", glyph(">x>", "conflict"), " is breaking a rule."),
    heading("Daily puzzle"),
    para("There's a new puzzle every day. Use ‹ › to play past days. The clock runs while a puzzle is open, so share your time when you finish."),
    weekdayRamp(),
    heading("Deep Water"),
    para("Switch to ", strong("Deep"), " for the hard daily puzzle: a tank of two 8×8 layers, surface and deep. Each layer follows all the rules above. On top of that:"),
    deepRules(),
    shadowExample(),
    para("Neither layer can be solved on its own. Hover over or focus a cell to see the same spot in the other layer."),
    heading("Your aquarium"),
    para("Solving a puzzle adds one fish to your aquarium, and how fast you were against that puzzle's par decides which species it is."),
    parTable(),
    speciesTable(),
    para("Your fish live on the tank page. Open it to see the whole collection, and tap a fish to see the puzzle it came from."),
    para("Your fish swim around in the tank. Tap ", strong("Rarity"), " or ", strong("Date"), " to make them swim into that order, or ", strong("Free swim"), " to let them loose again — the tank opens the way you left it."),
    mleeSection(),
    closeBtn,
  );
  overlay.appendChild(box);

  let open = false;

  function onKey(e: KeyboardEvent): void {
    if (e.key === "Escape") view.hide();
  }

  const view: HelpView = {
    show() {
      if (open) return;
      open = true;
      overlay.classList.remove("win-hidden");
      document.addEventListener("keydown", onKey);
      closeBtn.focus();
    },
    hide() {
      if (!open) return;
      open = false;
      overlay.classList.add("win-hidden");
      document.removeEventListener("keydown", onKey);
      openBtn.focus();
    },
    isOpen: () => open,
  };

  openBtn.addEventListener("click", () => view.show());
  closeBtn.addEventListener("click", () => view.hide());
  overlay.addEventListener("click", (e) => {
    if (e.target === overlay) view.hide();
  });

  return view;
}
