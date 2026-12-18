
# Squarecipher

**A magic square cipher studio for creators, educators, escape rooms, and puzzle lovers.**

Compose a secret message of any length, generate mathematically balanced magic squares (`3×3`–`10×10`), tune difficulty and number distributions, test-solve interactively, and export **spoiler-free PDF worksheets** or **zero-backend digital puzzles**.

![React](https://img.shields.io/badge/React-19-1E40AF?style=flat-square&logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-7-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?style=flat-square&logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-0F172A?style=flat-square&logo=tailwindcss&logoColor=white)
![jsPDF](https://img.shields.io/badge/Export-Vector_PDF_%26_HTML-0F766E?style=flat-square)
![License](https://img.shields.io/badge/License-Apache_2.0-334155?style=flat-square)

</div>

<p align="center">
  <img src="src/assets/images/readme_tabletop_uses_1797618168095.jpg" alt="Printed cryptography worksheets, brass magnifying glass, wooden puzzle box, key, and clue envelopes arranged on a tabletop" width="100%" />
</p>

---

## Why Squarecipher?

Classical magic square ciphers turn a dry arithmetic grid into a tactile transposition puzzle: a solver must **restore the missing numbers** so every row, column, and main diagonal equals the same hidden constant, then **read the scrambled letters in numerical order** to reveal the secret message.

Most online generators break down on real-world puzzles—they limit you to a single `3×3` or `4×4` grid, spoil the target magic sum on the handout, produce unsolvable blank layouts, or require a backend server just to share a link. **Squarecipher** solves all of those in a single privacy-first browser app:

- **Messages of any length** — Short passphrases fit into a single `3×3` or `4×4` grid; longer dispatches automatically split along word boundaries into sequential, solvable chained squares.
- **Spoiler-free solver exports** — Exported PDFs, printable worksheets, standalone offline HTML files, plain-text handouts, and shared solver links **omit the magic sum, difficulty rating, empty-cell count, cross-off number bank, and separate scrambled letter list by default** (each can be opted back in for younger audiences or hint sheets).
- **Real engineering & math rigor** — True magic square generation for odd, doubly-even, and singly-even orders (`3×3`–`10×10`), shifted/stepped arithmetic progressions, symmetry transforms, deterministic seeding, and constraint-propagation solvability tuning.

---
<img width="981" height="1061" alt="Screenshot 2026-12-18 at 10 30 14 AM" src="https://github.com/user-attachments/assets/39a90d4a-6c60-4fe1-8035-99155a8b8330" />
<div align="center">
---
  
## Features at a Glance

| Area | Capabilities |
| :--- | :--- |
| **Designer Studio** | Enter any title, clue/flavor note, and message of arbitrary length. Switch between **Solver View** and **Answer Key** live while adjusting presets (**Easy ~30%**, **Medium ~48%**, **Hard ~64%**, or **Custom 15%–75%** missing). |
| **Advanced Controls** | Manual grid size (`3×3`–`10×10`) or **Auto-fit** with multi-square splitting, custom number distributions (*start value*, *step/interval*, odd/even/multiples-of-5 presets), readout order (*row, column, snake, spiral*), clue placement bias (*balanced, edges, center, diagonals*), symmetry transforms (rotations/flips), seed shuffle, character modes, padding modes, and word-break hints. |
| **Interactive Solver** | Arrow-key and inline cell navigation, **pencil notes**, **Undo/Redo** history stack, duplicate warnings, live row/column/diagonal sum evaluation, cross-highlighting between scrambled letters and cells, 2-step hints, optional Web Audio API chimes, and an auto-mapping **Decoded Message** strip. |
| **PDF & Print Export** | Crisp **vector PDF** generation via `jsPDF` (Letter or A4), centered writable grids with corner cipher letters, exact step-by-step instructions, **Decoded Message (Write Each Letter Above Its Cell Number)** blanks, optional separate **Answer Key** page, and a dedicated `@media print` stylesheet. |
| **Digital Sharing** | **Compressed shareable URL links** (`#solve=…` via `lz-string`) that open directly into a spoiler-free solver mode, **self-contained offline HTML** interactive downloads, **plain-text** handouts for email/chat, and **JSON** export/import for backups. |
| **Saved Library** | Client-side `localStorage` draft library preloaded with starter examples (short `3×3`, classic `5×5`, and multi-square dispatch) supporting edit, solve, duplicate, delete, and JSON import. |

---

## Use Cases

### Classroom Games & Math Enrichment
Teachers can turn arithmetic review into a mission. Swap standard `1–16` squares for **even numbers**, **odd numbers**, or **multiples of 5** using Advanced Settings to reinforce mental addition, algebraic deduction, and pattern recognition—then hand students a printed PDF worksheet where decoding the hidden phrase checks their math automatically.

### Escape Rooms & Immersive Theater
Game masters and event producers need tactile, low-friction props that integrate seamlessly into a physical room. Print a high-contrast broadsheet sheet with a custom event header and flavor clue, keep the magic sum hidden to preserve difficulty, tuck the separate Answer Key page into the GM binder, and hide the finished square's corner letters across props—or leave them directly on the grid for a self-contained desk puzzle.

### Scavenger Hunts & ARG Trails
Because Squarecipher splits long clues cleanly across multiple sequential squares (`Part 1 of 2`, `Part 2 of 2`, …), organizers can place one square at each waypoint or email players a standalone offline `.html` file that runs in any browser with zero Wi-Fi or account sign-up required.

### Daily Puzzles & Editorial Features
Newsletters, campus papers, puzzle clubs, and hobbyist creators can export either **plain-text layouts** for email/Discord or **clean vector PDFs** for print—maintaining consistent typography, word-break spacing, and verifiable deduction difficulty across every issue.

---

## A Brief History of Magic Square Cryptograms

Magic squares—$n \times n$ arrays of distinct numbers whose rows, columns, and main diagonals share an identical **magic constant**—have bridged mathematics, visual art, talismans, and secret writing for more than two millennia:

- **Ancient Origins (c. 650 BCE – 10th Century):** The earliest known magic square is the Chinese **Lo Shu** (`3×3`, magic sum `15`), which spread across Indian and Islamic mathematics. Scholars such as Al-Buni and Ibn al-Haytham systematically cataloged higher-order squares and explored combinatorial methods for constructing them.
- **Albrecht Dürer's *Melencolia I* (1514):** The German Renaissance master engraved a famous `4×4` magic square (magic sum `34`) into the wall behind the winged figure in *Melencolia I*. Beyond its rows, columns, and diagonals, the four corners, central `2×2` block, and each quadrant all sum to `34`—and the two middle cells of the bottom row (`15` and `14`) cleverly encode **1514**, the year the engraving was completed.
- **Benjamin Franklin's Magic Squares (c. 1736–1769):** While serving as clerk of the Pennsylvania Assembly, Franklin amused himself during long sessions by inventing intricate `8×8` (magic sum `260`) and `16×16` (magic sum `2056`) semi-magic squares. In his `8×8` square, bent diagonals, half-rows, half-columns, and every `2×2` subsquare follow extraordinary summing symmetries.
- **Transposition Ciphers & Modern Fiction:** Because every unique cell number defines an unambiguous permutation of $1 \dots n^2$, placing a plaintext message into cells in numeric order and reading the grid back row-by-row produces a compact **transposition cipher**. That blend of math and mystery keeps magic squares alive in modern adventure fiction:
  - **Dan Brown's [*The Lost Symbol*](https://danbrown.com/)** ([encyclopedia overview](https://en.wikipedia.org/wiki/The_Lost_Symbol)) weaves **Dürer's magic square** and its mathematical symmetries directly into Robert Langdon's high-stakes puzzle trail through Washington, D.C.
  - ***[The 39 Clues](https://kids.scholastic.com/content/kids64/en/books/39-clues.html)*** ([series overview](https://en.wikipedia.org/wiki/The_39_Clues)) introduces young readers to real historical ciphers—including Franklin's fascination with codes and magic squares—as part of its globe-trotting Cahill family scavenger hunt.

<table>
  <tr>
    <td align="center" width="33%">
      <a href="https://commons.wikimedia.org/wiki/File:Albrecht_D%C3%BCrer_-_Melencolia_I_(detail).jpg">
        <img src="https://commons.wikimedia.org/wiki/Special:FilePath/Albrecht_D%C3%BCrer_-_Melencolia_I_(detail).jpg?width=420" alt="Detail of the 4×4 magic square in Albrecht Dürer's 1514 engraving Melencolia I" height="220" />
      </a>
      <br />
      <sub><strong>Dürer's Magic Square (1514)</strong><br />Detail from <em>Melencolia I</em> · Public domain via <a href="https://commons.wikimedia.org/wiki/File:Albrecht_D%C3%BCrer_-_Melencolia_I_(detail).jpg">Wikimedia Commons</a></sub>
    </td>
    <td align="center" width="33%">
      <a href="https://commons.wikimedia.org/wiki/File:D%C3%BCrer_Melancholia_I.jpg">
        <img src="https://commons.wikimedia.org/wiki/Special:FilePath/D%C3%BCrer_Melancholia_I.jpg?width=420" alt="Albrecht Dürer's full engraving Melencolia I (1514)" height="220" />
      </a>
      <br />
      <sub><strong><em>Melencolia I</em> Engraving</strong><br />Albrecht Dürer · Public domain via <a href="https://commons.wikimedia.org/wiki/File:D%C3%BCrer_Melancholia_I.jpg">Wikimedia Commons</a></sub>
    </td>
    <td align="center" width="33%">
      <a href="https://commons.wikimedia.org/wiki/File:BenFranklin_8x8.svg">
        <img src="https://commons.wikimedia.org/wiki/Special:FilePath/BenFranklin_8x8.svg" alt="Benjamin Franklin's 8×8 magic square summing to 260" height="220" />
      </a>
      <br />
      <sub><strong>Franklin's 8×8 Square (1736)</strong><br />Rows &amp; columns sum to 260 · Public domain via <a href="https://commons.wikimedia.org/wiki/File:BenFranklin_8x8.svg">Wikimedia Commons</a></sub>
    </td>
  </tr>
</table>

---

## How the Cipher Works

1. **Grid Synthesis:** Squarecipher selects the smallest order $n \ge 3$ matching your message (or splits long messages along word boundaries across multiple $n \times n$ squares).
2. **Permutation & Distribution:** The grid is deterministically transformed via rotations/reflections seeded from your message text, then mapped through your arithmetic progression $v = s + d(r - 1)$, preserving exact magic sums:

$$M = \frac{n(n^2 + 1)}{2} + n(s - 1) + (d - 1)\left(\frac{n(n^2 + 1)}{2} - n\right)$$

3. **Message Mapping:** Characters in reading order are placed into cells matching ascending rank `1..n²`, then presented in the chosen **readout order** (row, column, snake, or spiral) inside cell corners.
4. **Calibrated Removal:** Empty cells are carved out according to your difficulty preset and clue bias while preserving solvability.
5. **Solver Workflow:**
   - *Complete the empty squares so every row, column, and main diagonal equals the same number.*
   - *Match each scrambled letter to its square cell.*
   - *Write each letter into the blank matching its cell number below.*

---

## Engineering & Architecture Highlights

Built as a portfolio-grade demonstration of client-side product engineering—combining discrete math, resilient state modeling, accessible interaction design, and document generation with zero backend dependencies.

### 1. Multi-Case Magic Square Generator (`src/lib/magicSquare.ts`)
Implements three classical algorithms so **every integer order $n \ge 3$** produces a mathematically verified magic square:
- **Odd orders (`3, 5, 7, 9`):** Siamese (De la Loubère) method.
- **Doubly-even orders (`4, 8`):** Diagonal-inversion construction.
- **Singly-even orders (`6, 10`):** Strachey quadrant-swap algorithm.

Includes all 8 dihedral group ($D_4$) symmetries, complementary inversions ($n^2 + 1 - v$), arbitrary arithmetic progression scaling, deterministic FNV-1a hashing + Mulberry32 PRNG seeding, and automated matrix verification (`verifyMagicSquare`).

### 2. Constraint-Propagation Solvability Analyzer (`src/lib/puzzleEngine.ts`)
Rather than deleting random cells blindly, the carving engine runs iterative single-unknown deduction passes across all $2n + 2$ lines (rows, columns, and both main diagonals):
- **Easy** layouts remain 100% solvable via direct single-unknown sums.
- **Medium** (default, ~48% empty) greedily evaluates candidate removals to maximize linear solvability while ensuring every row and column keeps at least one clue.
- **Hard & Custom** densities honor user-selected placement biases (*balanced, edges, center, diagonals*).

### 3. Zero-Backend Distribution Pipeline (`src/lib/pdfExport.ts`, `src/lib/shareExport.ts`)
- **Vector PDF Export:** Builds crisp multi-page Letter/A4 worksheets directly in the browser with `jsPDF`—including coordinate labels, corner letters, centered high-contrast grids, proportional blank lines with word-break gaps, and optional Answer Key pages.
- **Compressed URL Sharing:** Encodes puzzle configs into the URL hash (`#solve=…`) using `lz-string` URI compression so shared links never expose plaintext spoilers and require no database or hosting layer.
- **Self-Contained HTML Export:** Emits a single offline-ready `.html` file with safely escaped embedded JSON and an interactive solver loop (zero external requests or CDNs).

### 4. Thoughtful UX & Accessibility
- **Typography & Contrast:** Editorial serif/sans/mono pairing (`Fraunces` + `Plus Jakarta Sans` + `IBM Plex Mono`) with `tabular-nums`, dark high-contrast ink tokens (`#0F131A` / `#2F3746` on `#F8F9FA`), and print-ready `@media print` CSS.
- **Accessible Semantics:** Non-hue-only validation (`✓`, `↑`, `↓`, `!`), keyboard arrow navigation, ARIA cell labels, `>= 40px` touch targets, `prefers-reduced-motion` support, and muteable synthesized Web Audio API feedback (`src/lib/sound.ts`).

---

## Project Structure

```text
├── index.html                    # Fonts, metadata, and root mount
├── package.json                  # Dependencies and Vite/TypeScript scripts
├── vite.config.ts                # Vite + Tailwind v4 configuration
└── src/
    ├── App.tsx                   # App shell, #solve= hash detection, routing, state
    ├── index.css                 # Design tokens, typography, print stylesheet
    ├── types/
    │   └── puzzle.ts             # Shared types, defaults, difficulty & number presets
    ├── lib/
    │   ├── magicSquare.ts        # Odd, doubly-even, singly-even generators & transforms
    │   ├── puzzleEngine.ts       # Tokenizing, multi-square splitting, solvability engine
    │   ├── pdfExport.ts          # Vector PDF generator (jsPDF) & instructions helper
    │   ├── shareExport.ts        # LZ-String links, standalone HTML, plain text, JSON
    │   ├── sound.ts              # Gentle Web Audio API oscillator chimes
    │   └── storage.ts            # localStorage library & solver preferences
    └── components/
        ├── TopBar.tsx            # Navigation header & quick PDF export action
        ├── CreatorView.tsx       # Designer studio, live preview & Advanced Settings
        ├── SolverView.tsx        # Interactive solver (normal + spoiler-free shared mode)
        ├── ExportView.tsx        # Digital/PDF export hub & live print worksheet preview
        ├── LibraryView.tsx       # Saved drafts, starter presets & JSON import
        └── MagicGrid.tsx         # Reusable accessible grid with notes & live sums
```

---

## Getting Started

```bash
# 1. Install dependencies
npm install

# 2. Start the development server (port 3000)
npm run dev

# 3. Type-check with TypeScript
npm run lint

# 4. Build for production
npm run build
```

---

## Tech Stack

- **UI & State:** [React 19](https://react.dev/), [TypeScript](https://www.typescriptlang.org/), [Lucide React](https://lucide.dev/)
- **Styling:** [Tailwind CSS v4](https://tailwindcss.com/) with semantic design tokens and print media queries
- **Build Tooling:** [Vite 8](https://vite.dev/)
- **Client-Side Export:** [jsPDF](https://github.com/parallax/jsPDF) (vector PDF generation), [lz-string](https://github.com/pieroxy/lz-string) (URI-safe share link compression)
- **Persistence & Audio:** Browser `localStorage` and native Web Audio API

---

## License

Apache-2.0
