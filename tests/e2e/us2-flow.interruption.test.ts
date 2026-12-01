// The interruption of the Maestro flow of T048 (US2), read from the file without running it: the app
// is closed with the new-match form half-filled (RF-082).
import es from "@/i18n/es.json";
import { readFlow } from "../support/e2e-flows";
import { US2_FILE } from "../support/us2-flow";
import {
  TAP_ALL_MATCHES,
  commands,
  notSee,
  run,
  see,
  tap,
  waitSee,
} from "../support/us3-flow";

describe("T048 Maestro US2 flow, the half-filled form (RF-082)", () => {
  it("RF-082: the app is stopped with the form half-filled and «Todos los partidos» says there are no matches, so none was created", () => {
    const flow = readFlow(US2_FILE);
    const all = commands(US2_FILE);
    const closed = run(all, [
      "- stopApp",
      "- launchApp",
      see(es.teams.new),
      notSee(es.common.save),
      TAP_ALL_MATCHES,
      waitSee(es.matches.empty),
      see(es.matches.empty),
      "- stopApp",
      "- launchApp",
      tap("Alevín A"),
      tap(es.matches.new),
    ]);
    const opened = all.lastIndexOf(tap(es.matches.new), closed);
    expect(opened).toBeGreaterThan(0);
    expect(all.slice(opened, closed)).toContain('- inputText: "Rivales"');
    expect(all.slice(opened, closed)).not.toContain(tap(es.common.save));
    expect(all.filter((line) => line.startsWith("- openLink:"))).toEqual([]);
    const launches = flow.commands.filter((c) => c.name === "launchApp");
    expect(launches.filter((c) => /clearState/.test(c.block))).toHaveLength(1);
    expect(all.indexOf(notSee("Rivales"))).toBeGreaterThan(closed);
  });
});
