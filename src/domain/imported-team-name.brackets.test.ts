import { importedTeamName } from "@/domain/imported-team-name";

// Only a final « (n)» is an added number, and n is a whole number from 2 written without leading
// zeros (D100 and Q2 of the plan, accepted on 2026-12-18).
describe("importedTeamName, which brackets are an added number", () => {
  it.each([
    ["Alevín A (02)", "Alevín A (02) (2)"],
    ["Alevín A (002)", "Alevín A (002) (2)"],
    ["Alevín A(2)", "Alevín A(2) (2)"],
    ["Alevín A (x)", "Alevín A (x) (2)"],
    ["Alevín A ()", "Alevín A () (2)"],
    ["Alevín A (2) ", "Alevín A (2) (2)"],
    ["Alevín A (-2)", "Alevín A (-2) (2)"],
    ["Alevín A (2.5)", "Alevín A (2.5) (2)"],
    ["Alevín A (+2)", "Alevín A (+2) (2)"],
    ["Alevín A (٢)", "Alevín A (٢) (2)"],
    ["Alevín A [2]", "Alevín A [2] (2)"],
    ["Alevín A (2)b", "Alevín A (2)b (2)"],
    ["(2)", "(2) (2)"],
  ])(
    "RF-127: «%s» in use keeps its whole name as the base and gets «%s»",
    (name, expected) => {
      expect(importedTeamName(name, [name])).toEqual({
        kind: "inUse",
        newName: expected,
      });
    },
  );

  it.each([
    ["Alevín A (2)", "Alevín A (3)"],
    ["Alevín A (3)", "Alevín A (2)"],
    ["Alevín A (9)", "Alevín A (2)"],
    ["Alevín A (10)", "Alevín A (2)"],
    ["Alevín A (11)", "Alevín A (2)"],
    ["Alevín A (99)", "Alevín A (2)"],
    ["Alevín A (100)", "Alevín A (2)"],
  ])(
    "RF-127 E-079: «%s» in use is stripped to «Alevín A» and gets «%s» when only it is on the device",
    (name, expected) => {
      expect(importedTeamName(name, [name])).toEqual({
        kind: "inUse",
        newName: expected,
      });
    },
  );

  it("RF-127: «Alevín A (2) (3)» has the base «Alevín A (2)»: with it in use the new name is «Alevín A (2) (2)»", () => {
    expect(importedTeamName("Alevín A (2) (3)", ["Alevín A (2) (3)"])).toEqual({
      kind: "inUse",
      newName: "Alevín A (2) (2)",
    });
  });

  it("RF-127: «Alevín A (2) (3)» with «Alevín A (2)» and «Alevín A (2) (2)» on the device is not in use and stays", () => {
    expect(
      importedTeamName("Alevín A (2) (3)", [
        "Alevín A (2)",
        "Alevín A (2) (2)",
      ]),
    ).toEqual({ kind: "free", name: "Alevín A (2) (3)" });
  });

  it("RF-127: a bracket that is not closed or not opened is not an added number", () => {
    for (const name of ["Alevín A (2", "Alevín A 2)", "Alevín A )2("]) {
      expect(importedTeamName(name, [name])).toEqual({
        kind: "inUse",
        newName: `${name} (2)`,
      });
    }
  });

  it("RF-127: a one-letter name gives «A (2)»", () => {
    expect(importedTeamName("A", ["a"])).toEqual({
      kind: "inUse",
      newName: "A (2)",
    });
  });

  it("RF-127: «Alevín A (02)» is not the base «Alevín A»: with «Alevín A» and «Alevín A (02)» on the device the new name is «Alevín A (02) (2)»", () => {
    expect(
      importedTeamName("Alevín A (02)", ["Alevín A", "Alevín A (02)"]),
    ).toEqual({ kind: "inUse", newName: "Alevín A (02) (2)" });
  });
});

describe("importedTeamName, (0) and (1) are ordinary names (Q2)", () => {
  it("RF-127: «Alevín A (1)» received and «Alevín A (1)» on the device is in use and the new name is «Alevín A (1) (2)»", () => {
    expect(importedTeamName("Alevín A (1)", ["Alevín A (1)"])).toEqual({
      kind: "inUse",
      newName: "Alevín A (1) (2)",
    });
  });

  it("RF-127: «Alevín A (0)» received and «Alevín A (0)» on the device is in use and the new name is «Alevín A (0) (2)»", () => {
    expect(importedTeamName("Alevín A (0)", ["Alevín A (0)"])).toEqual({
      kind: "inUse",
      newName: "Alevín A (0) (2)",
    });
  });

  it("RF-127: «Alevín A (1)» with nothing in use is free as received", () => {
    expect(importedTeamName("Alevín A (1)", [])).toEqual({
      kind: "free",
      name: "Alevín A (1)",
    });
  });

  it("RF-127: «Alevín A (0)» with nothing in use is free as received", () => {
    expect(importedTeamName("Alevín A (0)", ["Cadete B"])).toEqual({
      kind: "free",
      name: "Alevín A (0)",
    });
  });

  it("RF-127: «Alevín A (1)» is not stripped: with only «Alevín A» on the device it is free", () => {
    expect(importedTeamName("Alevín A (1)", ["Alevín A"])).toEqual({
      kind: "free",
      name: "Alevín A (1)",
    });
  });

  it("RF-127: «Alevín A (1)» in use, with «Alevín A (1) (2)» also taken, gets «Alevín A (1) (3)»", () => {
    expect(
      importedTeamName("Alevín A (1)", ["Alevín A (1)", "Alevín A (1) (2)"]),
    ).toEqual({ kind: "inUse", newName: "Alevín A (1) (3)" });
  });
});
