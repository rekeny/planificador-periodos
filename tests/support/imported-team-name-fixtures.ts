// Fixtures of the imported team name tests (T006). This file holds no test calls. Every expected
// name is written by hand in the tests; what is built here are only the lists of names in use.

/** 40 characters, with no space at character 34, 35 or 36 (the cut points of 36, 35 and 34). */
export const NAME_40 = "Colegio Santa María del Pilar Alevín Sur";

/** 40 characters with a space as character 36 (index 35): E-097. */
export const NAME_40_SPACE_36 = "Colegio Santa María del Pilar Minis Alfa";

/** 40 characters with spaces as characters 35 and 36: a cut leaves two spaces at its end. */
export const NAME_40_TWO_SPACES = "Colegio Santa María del Pilar Mini  Alfa";

/** 40 characters whose first 36 end in «Fern» and whose last 4 are «ando» (E-098). */
export const NAME_FERNANDO = "Colegio Santa María del Pilar a Fernando";

/** 20 emoji: 40 UTF-16 code units, two for each. */
export const EMOJI_20 = "😀".repeat(20);

/** The first 36 characters of `NAME_40`, as the cut name of a number of one digit. */
export const CUT_36 = "Colegio Santa María del Pilar Alevín";

/** A name followed by « (n)» for every number from `from` to `to`, both included. */
export function numbered(
  name: string,
  from: number,
  to: number,
): readonly string[] {
  const names: string[] = [];
  for (let n = from; n <= to; n += 1) names.push(`${name} (${n})`);
  return names;
}

/** Whether a text has a high surrogate without its low one, or a low one without its high one. */
export function hasLoneSurrogate(text: string): boolean {
  return /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/.test(
    text,
  );
}
