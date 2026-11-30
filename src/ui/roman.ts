const NUMERALS: [number, string][] = [
  [10, "X"],
  [9, "IX"],
  [5, "V"],
  [4, "IV"],
  [1, "I"],
];

/** Plate numbers follow the engraved-plate convention: Plate I, II, III… */
export function roman(value: number): string {
  let rest = value;
  let out = "";
  for (const [size, numeral] of NUMERALS) {
    while (rest >= size) {
      out += numeral;
      rest -= size;
    }
  }
  return out;
}
