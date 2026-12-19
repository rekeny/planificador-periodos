import { importedTeamName, type ImportName } from "@/domain/imported-team-name";

// Every expected name is written by hand from the spec (the examples E-075 to E-083), never built
// with the function under test.
const inUse = (newName: string): ImportName => ({ kind: "inUse", newName });
const free = (name: string): ImportName => ({ kind: "free", name });

describe("importedTeamName, happy path", () => {
  it("RF-127 E-075: «Alevín A» with only «Cadete B» on the device is free and keeps its name", () => {
    expect(importedTeamName("Alevín A", ["Cadete B"])).toEqual(
      free("Alevín A"),
    );
  });

  it("RF-127 E-075: with no teams on the device the name is free too", () => {
    expect(importedTeamName("Alevín A", [])).toEqual(free("Alevín A"));
  });

  it("RF-127 E-076: with «Alevín A» on the device the name is in use and the new one is «Alevín A (2)»", () => {
    expect(importedTeamName("Alevín A", ["Alevín A"])).toEqual(
      inUse("Alevín A (2)"),
    );
  });

  it("RF-127 E-076: the other teams of the device do not change the new name", () => {
    expect(
      importedTeamName("Alevín A", ["Cadete B", "Alevín A", "Infantil C"]),
    ).toEqual(inUse("Alevín A (2)"));
  });

  it("RF-127 E-077: with «Alevín A» and «Alevín A (2)» the new name is «Alevín A (3)»", () => {
    expect(importedTeamName("Alevín A", ["Alevín A", "Alevín A (2)"])).toEqual(
      inUse("Alevín A (3)"),
    );
  });

  it("RF-127 E-078: with «Alevín A» and «Alevín A (3)» but no (2) the new name is «Alevín A (2)», the first free number", () => {
    expect(importedTeamName("Alevín A", ["Alevín A", "Alevín A (3)"])).toEqual(
      inUse("Alevín A (2)"),
    );
  });

  it("RF-127 E-078: with «Alevín A», (2), (3) and (5) the new name is «Alevín A (4)»", () => {
    expect(
      importedTeamName("Alevín A", [
        "Alevín A",
        "Alevín A (2)",
        "Alevín A (3)",
        "Alevín A (5)",
      ]),
    ).toEqual(inUse("Alevín A (4)"));
  });

  it.each<[string, readonly string[], ImportName]>([
    [
      "«Alevín A (2)» with «Alevín A» and «Alevín A (2)» is in use and gets (3), not «Alevín A (2) (2)»",
      ["Alevín A", "Alevín A (2)"],
      inUse("Alevín A (3)"),
    ],
    [
      "«Alevín A (2)» with neither «Alevín A» nor «Alevín A (2)» is free as received",
      ["Cadete B"],
      free("Alevín A (2)"),
    ],
    [
      "«Alevín A (2)» with only «Alevín A (2)» is in use and gets (3)",
      ["Alevín A (2)"],
      inUse("Alevín A (3)"),
    ],
    [
      "«Alevín A (2)» with only «Alevín A» is free as received",
      ["Alevín A"],
      free("Alevín A (2)"),
    ],
  ])("RF-127 E-079: %s", (_, existing, expected) => {
    expect(importedTeamName("Alevín A (2)", existing)).toEqual(expected);
  });

  it("RF-127 E-079: «Alevín A (3)» in use is stripped to its base: with «Alevín A (3)» alone the new name is «Alevín A (2)»", () => {
    expect(importedTeamName("Alevín A (3)", ["Alevín A (3)"])).toEqual(
      inUse("Alevín A (2)"),
    );
  });
});

describe("importedTeamName, the same name imported again and again", () => {
  it("RF-127 E-083: «Cadete B» three times in a row gives «Cadete B», «Cadete B (2)» and «Cadete B (3)»", () => {
    const device: string[] = [];
    const results: ImportName[] = [];
    for (let i = 0; i < 3; i += 1) {
      const result = importedTeamName("Cadete B", device);
      results.push(result);
      device.push(result.kind === "free" ? result.name : result.newName);
    }
    expect(results).toEqual([
      free("Cadete B"),
      inUse("Cadete B (2)"),
      inUse("Cadete B (3)"),
    ]);
    expect(device).toEqual(["Cadete B", "Cadete B (2)", "Cadete B (3)"]);
  });

  it("RF-127 E-083: renaming the second copy does not change the next new name", () => {
    expect(importedTeamName("Cadete B", ["Cadete B", "Jugadora Ana"])).toEqual(
      inUse("Cadete B (2)"),
    );
  });
});

describe("importedTeamName, the candidate is compared like the received name", () => {
  it("RF-127 E-080: with «Alevín A» and «ALEVÍN A (2)» the new name is «Alevín A (3)», not one equal to the existing «ALEVÍN A (2)»", () => {
    expect(importedTeamName("Alevín A", ["Alevín A", "ALEVÍN A (2)"])).toEqual(
      inUse("Alevín A (3)"),
    );
  });

  it("RF-127 E-080: the lower case «alevín a (2)» takes the number as well", () => {
    expect(
      importedTeamName("Alevín A", [
        "alevín a",
        "alevín a (2)",
        "alevín a (3)",
      ]),
    ).toEqual(inUse("Alevín A (4)"));
  });

  it("RF-127 E-080: a candidate with spaces at the ends of the existing name still counts as taken", () => {
    expect(
      importedTeamName("Alevín A", ["Alevín A", "  Alevín A (2)  "]),
    ).toEqual(inUse("Alevín A (3)"));
  });

  it("RF-127 E-080: only «ALEVÍN A (2)» on the device, received «Alevín A (2)»: it is in use and gets (3)", () => {
    expect(importedTeamName("Alevín A (2)", ["ALEVÍN A (2)"])).toEqual(
      inUse("Alevín A (3)"),
    );
  });
});
