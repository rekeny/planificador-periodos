// Frozen version 1 codes (RF-122, T005). This file holds no test calls.
//
// Each text below was written by hand and its check value taken once from zlib's CRC-32 of the team
// part. They are never regenerated from `encodeTeamCode`: a later version of the app keeps reading
// them, so if the format of version 1 ever changed by mistake these texts would still decode, and
// the test that reads them would fail. A change to a text here is a change of the version 1 format.
import type { SharedTeam } from "@/domain/team-code";

export interface FrozenCode {
  /** The text a device made with version 1 put in the QR code. */
  readonly text: string;
  /** The team that text must decode to, written by hand. */
  readonly team: SharedTeam;
}

/** A small team with Juan and Luis, as in the plan's example (E-067). */
export const FROZEN_SMALL: FrozenCode = {
  text: 'PLANPER:1:b50e6dfe:["Alevín A","2014",6,[["Juan","7",1],["Luis","00",0]]]',
  team: {
    name: "Alevín A",
    category: "2014",
    defaultFormat: 6,
    players: [
      { name: "Juan", number: "7", isActive: true },
      { name: "Luis", number: "00", isActive: false },
    ],
  },
};

/** Every accented letter, ñ, ü, ¿, ¡ and the capitals, in a team name, a category and the players. */
export const FROZEN_ACCENTS: FrozenCode = {
  text: 'PLANPER:1:90c69f94:["¿Qué Ñandú? ¡Sí!","Benjamín Ü",8,[["Águeda Pérez","12",1],["Ángel Núñez","0",1],["Íñigo Gómez","9",0],["Óscar Úbeda","10",1],["Pingüino Ü","99",1],["Éva Ñu Gálvez","00",0]]]',
  team: {
    name: "¿Qué Ñandú? ¡Sí!",
    category: "Benjamín Ü",
    defaultFormat: 8,
    players: [
      { name: "Águeda Pérez", number: "12", isActive: true },
      { name: "Ángel Núñez", number: "0", isActive: true },
      { name: "Íñigo Gómez", number: "9", isActive: false },
      { name: "Óscar Úbeda", number: "10", isActive: true },
      { name: "Pingüino Ü", number: "99", isActive: true },
      { name: "Éva Ñu Gálvez", number: "00", isActive: false },
    ],
  },
};

/** A team with no players and no category (E-094). */
export const FROZEN_EMPTY: FrozenCode = {
  text: 'PLANPER:1:8c33b589:["Cadete B","",4,[]]',
  team: {
    name: "Cadete B",
    category: null,
    defaultFormat: 4,
    players: [],
  },
};

export const FROZEN_CODES: readonly FrozenCode[] = [
  FROZEN_SMALL,
  FROZEN_ACCENTS,
  FROZEN_EMPTY,
];
