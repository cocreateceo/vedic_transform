// Headings in the practice library and player use Lora, loaded once in the
// root layout as --font-practice-serif. A plain module (no next/font import)
// so components that tests import stay importable under vitest.
export const PRACTICE_SERIF_CLASS =
  "[font-family:var(--font-practice-serif),Georgia,serif]";
