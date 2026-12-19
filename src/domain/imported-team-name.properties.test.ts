import { assert, property } from "fast-check";
import { importedTeamName, isSameTeamName } from "@/domain/imported-team-name";
import { hasLoneSurrogate } from "../../tests/support/imported-team-name-fixtures";
import {
  baseOf,
  candidateName,
  endNumber,
  importScenario,
  namePair,
  normalised,
  plainReceivedName,
  receivedName,
} from "../../tests/support/imported-team-name-arbitraries";
import { validName } from "../../tests/support/team-code-arbitraries";

// The reference rule is in tests/support/imported-team-name-arbitraries.ts, written from the plan.
// The "not vacuous" checks count in ratios, whatever the number of runs (1,000 in Jest, 100 in
// Stryker).
describe("importedTeamName, properties", () => {
  it("RF-127: the name is at most 40 units, free keeps the received name, in use is the first free number and has no lone surrogate", () => {
    let runs = 0;
    let inUse = 0;
    let twoDigits = 0;
    assert(
      property(importScenario, ({ received, existing }) => {
        runs += 1;
        const result = importedTeamName(received, existing);
        const taken = existing.map(normalised);
        const receivedTaken = taken.includes(normalised(received));
        if (result.kind === "free") {
          expect(receivedTaken).toBe(false);
          expect(result.name).toBe(received);
          return;
        }
        inUse += 1;
        expect(receivedTaken).toBe(true);
        const name = result.newName;
        const number = endNumber(name) ?? 0;
        if (number >= 10) twoDigits += 1;
        expect(name.length).toBeLessThanOrEqual(40);
        expect(taken).not.toContain(normalised(name));
        expect(existing.some((other) => isSameTeamName(other, name))).toBe(
          false,
        );
        expect(name).toMatch(/[^ ] \([2-9]\)$|[^ ] \([1-9]\d+\)$/);
        expect(number).toBeGreaterThanOrEqual(2);
        expect(hasLoneSurrogate(name)).toBe(false);
        expect(baseOf(received).startsWith(name.replace(/ \(\d+\)$/, ""))).toBe(
          true,
        );
        expect(name).toBe(candidateName(received, number));
        for (let smaller = 2; smaller < number; smaller += 1) {
          expect(taken).toContain(normalised(candidateName(received, smaller)));
        }
      }),
    );
    expect(runs).toBeGreaterThan(0);
    expect(inUse).toBeGreaterThanOrEqual(runs * 0.4);
    expect(twoDigits).toBeGreaterThanOrEqual(runs * 0.03);
  });

  it("RF-127: the order of the names on the device does not change the answer, and the list is not changed", () => {
    assert(
      property(importScenario, ({ received, existing }) => {
        const frozen = Object.freeze([...existing]);
        const answer = importedTeamName(received, frozen);
        expect(frozen).toEqual(existing);
        expect(importedTeamName(received, [...existing].reverse())).toEqual(
          answer,
        );
        expect(importedTeamName(received, [...existing, ...existing])).toEqual(
          answer,
        );
      }),
    );
  });

  it("RF-127: names that are not the received one, in any case, never make it in use", () => {
    assert(
      property(receivedName, validName, (received, other) => {
        if (normalised(other) === normalised(received)) return;
        expect(importedTeamName(received, [other])).toEqual({
          kind: "free",
          name: received,
        });
      }),
    );
  });
});

describe("importedTeamName, the same name imported many times", () => {
  it("RF-127 E-083: importing the same name 13 times, each result added to the device, gives 13 different names of at most 40 units", () => {
    assert(
      property(receivedName, (received) => {
        const device: string[] = [];
        for (let i = 0; i < 13; i += 1) {
          const result = importedTeamName(received, device);
          const name = result.kind === "free" ? result.name : result.newName;
          expect(name.length).toBeLessThanOrEqual(40);
          expect(hasLoneSurrogate(name)).toBe(false);
          expect(device.map(normalised)).not.toContain(normalised(name));
          device.push(name);
        }
        expect(new Set(device.map(normalised)).size).toBe(13);
      }),
    );
  });

  it("RF-127 E-083: for a name with no added number the first import is free and the next 12 are numbered 2, 3, 4 and on to 13", () => {
    assert(
      property(plainReceivedName, (received) => {
        const device: string[] = [];
        const numbers: (number | null)[] = [];
        for (let i = 0; i < 13; i += 1) {
          const result = importedTeamName(received, device);
          if (i === 0) expect(result).toEqual({ kind: "free", name: received });
          const name = result.kind === "free" ? result.name : result.newName;
          numbers.push(result.kind === "free" ? null : endNumber(name));
          device.push(name);
        }
        expect(numbers).toEqual([null, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]);
      }),
    );
  });
});

describe("isSameTeamName, properties", () => {
  it("RF-127 E-080: it is reflexive, symmetric and the same as comparing without upper case and spaces at the ends", () => {
    let same = 0;
    let runs = 0;
    assert(
      property(namePair, ([a, b]) => {
        runs += 1;
        expect(isSameTeamName(a, a)).toBe(true);
        expect(isSameTeamName(b, b)).toBe(true);
        expect(isSameTeamName(a, b)).toBe(isSameTeamName(b, a));
        const expected = normalised(a) === normalised(b);
        expect(isSameTeamName(a, b)).toBe(expected);
        if (expected) same += 1;
      }),
    );
    expect(same).toBeGreaterThanOrEqual(runs * 0.2);
  });

  it("RF-127 E-080: upper case, lower case and spaces at the ends never change the answer", () => {
    assert(
      property(validName, validName, (a, b) => {
        const other = ` ${b.toUpperCase()}  `;
        expect(isSameTeamName(a, b)).toBe(isSameTeamName(a, other));
        expect(isSameTeamName(a.toLowerCase(), b)).toBe(isSameTeamName(a, b));
        expect(isSameTeamName(` ${a}`, `${b} `)).toBe(isSameTeamName(a, b));
      }),
    );
  });
});
