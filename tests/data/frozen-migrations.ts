// The frozen list of ADR-011 decision 2 (RF-145): one line per committed migration, with its journal
// tag, its journal time (`when`) and the SHA-256 of its `.sql` file. A migration is accepted only by
// adding its line, in the same commit as the migration; a line is never changed, because Drizzle's
// migrator applies a migration only if its journal time is later than the last one applied, so an
// edited migration would do nothing, silently, on a device that already ran it. The hashes come from
// `sha256sum` run on the committed file, never from the code under test.
export interface FrozenMigration {
  tag: string;
  when: number;
  sha256: string;
}

export const FROZEN_MIGRATIONS: readonly FrozenMigration[] = [
  {
    tag: "0000_mushy_randall_flagg",
    when: 1794553761849,
    sha256: "8b5fa7d7c92484de9e35d296fc31e0a62ca7dd2ab6fce999e4d22d869c2ecbdc",
  },
  {
    tag: "0001_clean_silk_fever",
    when: 1798324956798,
    sha256: "fd7323d6a01c25ad8b2635e4354758ec739ad25ad903135fe631995ca05b957e",
  },
  {
    tag: "0002_abnormal_siren",
    when: 1798324957229,
    sha256: "1b9328be5d93ed6603bbb4b87624a8749c3843d85c8fb9a0cea9a194f60d04db",
  },
  {
    tag: "0003_slippery_puck",
    when: 1798332297481,
    sha256: "0b0883d45659dec2570778e83a159583d8fac7d529c07e09354e26036d51610b",
  },
];
