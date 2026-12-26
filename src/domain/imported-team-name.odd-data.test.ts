import {
  importedTeamName,
  isSameTeamName,
  type ImportName,
} from "@/domain/imported-team-name";
import {
  EMOJI_20,
  hasLoneSurrogate,
  numbered,
} from "../../tests/support/imported-team-name-fixtures";

const newNameOf = (result: ImportName): string =>
  result.kind === "inUse" ? result.newName : "";

describe("isSameTeamName, odd data", () => {
  it.each([
    ["Alevín A", "alevín a", true],
    ["Alevín A", "ALEVÍN A", true],
    ["Alevín A", "Alevín A", true],
    ["Alevín A", "  Alevín A  ", true],
    ["Alevín A", "Alevín A ", true],
    ["Alevín A", " Alevín A", true],
    ["Ñandú", "ñandú", true],
    ["É", "E", false],
    ["Alevín A", "Alevin A", false],
    ["Alevín A", "Alevín  A", false],
    ["Alevín A", "AlevínA", false],
    ["Alevín A", "Alevín B", false],
    ["Alevín A", "Alevín A (2)", false],
    ["", "", true],
    ["", "   ", true],
    ["", "A", false],
  ])("RF-127 E-080: «%s» and «%s» are the same name: %s", (a, b, expected) => {
    expect(isSameTeamName(a, b)).toBe(expected);
    expect(isSameTeamName(b, a)).toBe(expected);
  });
});

describe("importedTeamName, case, accents and spaces", () => {
  it("RF-127 E-080: «alevín a» in use makes «Alevín A» in use and the new name is «Alevín A (2)»", () => {
    expect(importedTeamName("Alevín A", ["alevín a"])).toEqual({
      kind: "inUse",
      newName: "Alevín A (2)",
    });
  });

  it("RF-127 E-080: «ALEVÍN A» in use makes «Alevín A» in use", () => {
    expect(importedTeamName("Alevín A", ["ALEVÍN A"])).toEqual({
      kind: "inUse",
      newName: "Alevín A (2)",
    });
  });

  it("RF-127 E-080: «Alevin A» without the accent is another name: «Alevín A» is free", () => {
    expect(importedTeamName("Alevín A", ["Alevin A"])).toEqual({
      kind: "free",
      name: "Alevín A",
    });
  });

  it("RF-127 E-080: the received name is compared ignoring case too: «alevín a» received with «Alevín A» on the device is in use", () => {
    expect(importedTeamName("alevín a", ["Alevín A"])).toEqual({
      kind: "inUse",
      newName: "alevín a (2)",
    });
  });

  it("RF-127 E-080: «Ñandú» and «ñandú» are the same name", () => {
    expect(importedTeamName("Ñandú", ["ñandú"])).toEqual({
      kind: "inUse",
      newName: "Ñandú (2)",
    });
  });

  it("RF-127 E-080: «É» and «E» are not the same name", () => {
    expect(importedTeamName("É", ["E"])).toEqual({ kind: "free", name: "É" });
  });

  it("RF-127 E-080: spaces at the ends of an existing name count as the same name", () => {
    expect(importedTeamName("Alevín A", ["  Alevín A  "])).toEqual({
      kind: "inUse",
      newName: "Alevín A (2)",
    });
  });

  it("RF-127 E-080: an inner double space makes another name: «Alevín  A» does not take «Alevín A»", () => {
    expect(importedTeamName("Alevín A", ["Alevín  A"])).toEqual({
      kind: "free",
      name: "Alevín A",
    });
  });

  it("RF-127 E-080: the category is not part of the name: nothing but the name is looked at", () => {
    expect(importedTeamName("Alevín A", ["Alevín A"]).kind).toBe("inUse");
  });
});

describe("importedTeamName, emoji and surrogate pairs", () => {
  it("RF-127: a name of 20 emoji (40 units) in use is cut to 18 emoji, 36 units, and « (2)»", () => {
    expect(importedTeamName(EMOJI_20, [EMOJI_20])).toEqual({
      kind: "inUse",
      newName: `${"😀".repeat(18)} (2)`,
    });
  });

  it("RF-127: with the cut at 35 units (the number 10) the half emoji is dropped: 17 emoji and « (10)»", () => {
    const existing = [EMOJI_20, ...numbered("😀".repeat(18), 2, 9)];
    const name = newNameOf(importedTeamName(EMOJI_20, existing));
    expect(name).toBe(`${"😀".repeat(17)} (10)`);
    expect(name.length).toBe(39);
    expect(hasLoneSurrogate(name)).toBe(false);
  });

  it("RF-127: a cut at 36 units that lands inside a pair drops the half: «a» and 19 emoji (39 units) gives «a», 17 emoji and « (2)»", () => {
    const received = `a${"😀".repeat(19)}`;
    expect(received.length).toBe(39);
    const name = newNameOf(importedTeamName(received, [received]));
    expect(name).toBe(`a${"😀".repeat(17)} (2)`);
    expect(hasLoneSurrogate(name)).toBe(false);
  });

  it("RF-127: a name of emoji that is shorter than the limit is not cut", () => {
    const received = "😀".repeat(18);
    expect(importedTeamName(received, [received])).toEqual({
      kind: "inUse",
      newName: `${received} (2)`,
    });
  });

  it("RF-127: the fixtures have the units the scenario needs", () => {
    expect(EMOJI_20.length).toBe(40);
    expect(hasLoneSurrogate("😀".repeat(3))).toBe(false);
    expect(hasLoneSurrogate("😀".slice(0, 1))).toBe(true);
    expect(hasLoneSurrogate("😀".slice(1))).toBe(true);
  });
});

describe("importedTeamName, the list of names on the device", () => {
  it("RF-127: an unsorted list with duplicates gives the same answer and is not reordered or changed", () => {
    const existing = Object.freeze([
      "Alevín A (3)",
      "Cadete B",
      "Alevín A",
      "alevín a",
      "Alevín A (2)",
      "Cadete B",
    ]);
    const before = [...existing];
    expect(importedTeamName("Alevín A", existing)).toEqual({
      kind: "inUse",
      newName: "Alevín A (4)",
    });
    expect(existing).toEqual(before);
  });

  it("RF-127: the order of the list does not change the answer", () => {
    const existing = [
      "Alevín A (2)",
      "Alevín A (4)",
      "Alevín A",
      "Alevín A (3)",
    ];
    const expected: ImportName = { kind: "inUse", newName: "Alevín A (5)" };
    expect(importedTeamName("Alevín A", existing)).toEqual(expected);
    expect(importedTeamName("Alevín A", [...existing].reverse())).toEqual(
      expected,
    );
  });

  it("RF-127: a frozen empty list is free and nothing throws", () => {
    expect(importedTeamName("Alevín A", Object.freeze([]))).toEqual({
      kind: "free",
      name: "Alevín A",
    });
  });
});
