import type { AppDatabase } from "@/data/database-types";
import type { TeamRecord } from "@/data/records";
import { listTeams } from "@/data/team-repository";
import { isFormat } from "@/domain/format";
import type { Team } from "@/domain/squad";
import { compareTeams } from "@/domain/team-order";

// A format outside 4, 6 and 8 cannot be stored (check constraint); throwing keeps it a read error.
export function toTeam(record: TeamRecord): Team {
  if (!isFormat(record.defaultFormat)) {
    throw new Error("Unknown default format in the database");
  }
  return { ...record, defaultFormat: record.defaultFormat };
}

export function sortedTeams(db: AppDatabase): readonly Team[] {
  return listTeams(db).map(toTeam).sort(compareTeams);
}
