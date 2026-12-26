import { importedTeamName } from "@/domain/imported-team-name";
import {
  CUT_36,
  NAME_40,
  NAME_40_SPACE_36,
  NAME_40_TWO_SPACES,
  NAME_FERNANDO,
  numbered,
} from "../../tests/support/imported-team-name-fixtures";

// The limit is 40 characters (RF-013 of spec 001) with the number in brackets included. The
// expected names are written out in full, not cut with the code of the function under test.
describe("importedTeamName, the 40 characters", () => {
  it("RF-127 E-081: the fixtures have the lengths the examples need", () => {
    expect(NAME_40).toHaveLength(40);
    expect(NAME_40_SPACE_36).toHaveLength(40);
    expect(NAME_40_TWO_SPACES).toHaveLength(40);
    expect(NAME_FERNANDO).toHaveLength(40);
    expect(CUT_36).toHaveLength(36);
    expect(NAME_40_SPACE_36[35]).toBe(" ");
    expect(NAME_40.slice(33, 36)).not.toContain(" ");
  });

  it("RF-127 E-081: a 40-character name in use gives its first 36 characters and « (2)», 40 in all", () => {
    const result = importedTeamName(NAME_40, [NAME_40]);
    expect(result).toEqual({
      kind: "inUse",
      newName: "Colegio Santa María del Pilar Alevín (2)",
    });
    expect(result.kind === "inUse" && result.newName).toHaveLength(40);
  });

  it("RF-127 E-081: a 36-character name in use gets the whole name and « (2)», 40 in all, with no cut", () => {
    expect(importedTeamName(CUT_36, [CUT_36])).toEqual({
      kind: "inUse",
      newName: "Colegio Santa María del Pilar Alevín (2)",
    });
  });

  it("RF-127 E-081: a 35-character name in use keeps all its characters", () => {
    const name = CUT_36.slice(0, 35);
    expect(importedTeamName(name, [name])).toEqual({
      kind: "inUse",
      newName: "Colegio Santa María del Pilar Aleví (2)",
    });
  });

  it("RF-127 E-081: a 37-character name in use is cut to 36 characters", () => {
    const name = NAME_40.slice(0, 37);
    expect(name).toHaveLength(37);
    expect(importedTeamName(name, [name])).toEqual({
      kind: "inUse",
      newName: "Colegio Santa María del Pilar Alevín (2)",
    });
  });

  it("RF-127 E-081: a 39-character name in use is cut to 36 characters", () => {
    const name = NAME_40.slice(0, 39);
    expect(importedTeamName(name, [name])).toEqual({
      kind: "inUse",
      newName: "Colegio Santa María del Pilar Alevín (2)",
    });
  });

  it("RF-127 E-081: a short name is not padded or cut: «A» gives «A (2)»", () => {
    expect(importedTeamName("A", ["A"])).toEqual({
      kind: "inUse",
      newName: "A (2)",
    });
  });
});

describe("importedTeamName, a space at the end of the cut name", () => {
  it("RF-127 E-097: a 40-character name whose character 36 is a space gives the first 35 characters and « (2)», 39 in all", () => {
    const result = importedTeamName(NAME_40_SPACE_36, [NAME_40_SPACE_36]);
    expect(result).toEqual({
      kind: "inUse",
      newName: "Colegio Santa María del Pilar Minis (2)",
    });
    expect(result.kind === "inUse" && result.newName).toHaveLength(39);
  });

  it("RF-127 E-097: there is exactly one space before the bracket", () => {
    const result = importedTeamName(NAME_40_SPACE_36, [NAME_40_SPACE_36]);
    expect(result.kind === "inUse" && result.newName).not.toContain("  (");
    expect(result.kind === "inUse" && result.newName).toMatch(/[^ ] \(2\)$/);
  });

  it("RF-127 E-097: two spaces left at the end of the cut name are both removed", () => {
    expect(importedTeamName(NAME_40_TWO_SPACES, [NAME_40_TWO_SPACES])).toEqual({
      kind: "inUse",
      newName: "Colegio Santa María del Pilar Mini (2)",
    });
  });
});

describe("importedTeamName, the first free number is checked on the cut name", () => {
  it("RF-127 E-098: with the 36-character cut and « (2)» already on the device the new name is the cut and « (3)»", () => {
    expect(
      importedTeamName(NAME_40, [
        NAME_40,
        "Colegio Santa María del Pilar Alevín (2)",
      ]),
    ).toEqual({
      kind: "inUse",
      newName: "Colegio Santa María del Pilar Alevín (3)",
    });
  });

  it("RF-127 E-098: «…Fern (2)» is free even though «…Fernando (2)» exists", () => {
    // The second name is 44 characters, which the app's forms never save; the domain does not
    // assume it, and the point is that the cut name «…Fern (2)» is what is compared.
    expect(
      importedTeamName(NAME_FERNANDO, [NAME_FERNANDO, `${NAME_FERNANDO} (2)`]),
    ).toEqual({
      kind: "inUse",
      newName: "Colegio Santa María del Pilar a Fern (2)",
    });
  });

  it("RF-127 E-098: the cut name is compared, so «…Fernando (3)» does not take the place of «…Fern (3)»", () => {
    expect(
      importedTeamName(NAME_FERNANDO, [
        NAME_FERNANDO,
        "Colegio Santa María del Pilar a Fern (2)",
        `${NAME_FERNANDO} (3)`,
      ]),
    ).toEqual({
      kind: "inUse",
      newName: "Colegio Santa María del Pilar a Fern (3)",
    });
  });
});

describe("importedTeamName, numbers with two and three digits take more room", () => {
  it("RF-127 E-081: with the 40-character name and (2) to (9) in use the new name is the first 35 characters and « (10)», 40 in all", () => {
    const existing = [NAME_40, ...numbered(CUT_36, 2, 9)];
    const result = importedTeamName(NAME_40, existing);
    expect(result).toEqual({
      kind: "inUse",
      newName: "Colegio Santa María del Pilar Aleví (10)",
    });
    expect(result.kind === "inUse" && result.newName).toHaveLength(40);
  });

  it("RF-127 E-081: with (2) to (99) in use the new name is the first 34 characters and « (100)», 40 in all", () => {
    const existing = [
      NAME_40,
      ...numbered(CUT_36, 2, 9),
      ...numbered(CUT_36.slice(0, 35), 10, 99),
    ];
    const result = importedTeamName(NAME_40, existing);
    expect(result).toEqual({
      kind: "inUse",
      newName: "Colegio Santa María del Pilar Alev (100)",
    });
    expect(result.kind === "inUse" && result.newName).toHaveLength(40);
  });

  it("RF-127 E-081: a short name goes on to « (10)» with no cut", () => {
    const existing = ["Alevín A", ...numbered("Alevín A", 2, 9)];
    expect(importedTeamName("Alevín A", existing)).toEqual({
      kind: "inUse",
      newName: "Alevín A (10)",
    });
  });

  it("RF-127 E-081: with (2) to (9) in use and the cut name of (10) also in use the new name is (11)", () => {
    const existing = [
      NAME_40,
      ...numbered(CUT_36, 2, 9),
      "Colegio Santa María del Pilar Aleví (10)",
    ];
    expect(importedTeamName(NAME_40, existing)).toEqual({
      kind: "inUse",
      newName: "Colegio Santa María del Pilar Aleví (11)",
    });
  });
});
