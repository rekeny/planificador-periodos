// What the US3 flows do around confirmations, reopening and interruptions (T056), read from the files
// without running them.
import es from "@/i18n/es.json";
import {
  INTERRUPTION,
  OUTSIDE_AND_BACK,
  PLANNING,
  SWIPE_LEFT,
  TAP_ALL_MATCHES,
  TAP_MATCH_ROW,
  UNDO,
  UNDO_OFF,
  at,
  cell,
  commands,
  link,
  notSee,
  removeFromCallUpTitle,
  removeOvertimeTitle,
  run,
  see,
  tap,
  waitSee,
} from "../support/us3-flow";

const planning = commands(PLANNING);
const interruption = commands(INTERRUPTION);
const starter = (name: string, period = "P1"): string =>
  see(cell(name, period, "starter"));
const empty = (name: string, period = "P1"): string =>
  see(cell(name, period, "empty"));
const confirm = (title: string, label: string): string =>
  `- tapOn:; text: "${label}"; below: "${title}"`;
// Under «Añadir a la convocatoria» each player is one button that iOS reads as «1, Ana», so the flow
// matches the name inside it; above it, in the call-up, the name is a text of its own.
const listed = (name: string, where: "above" | "below"): string =>
  `- assertVisible:; text: "${where === "below" ? `.*${name}.*` : name}"; ${where}: "${es.callUp.add}"`;

describe("T056 Maestro US3 journeys: confirmations and reopening", () => {
  it("RF-059: an overtime with marks asks first, outside and Back do nothing, Cancel keeps it and its marks, confirming deletes both", () => {
    const title = removeOvertimeTitle(1);
    const ask = [
      tap(cell("Ana", "PR1", "empty")),
      starter("Ana", "PR1"),
      tap(es.grid.removeOvertime),
      see(title),
      see(es.confirm.removeOvertime.message),
      ...OUTSIDE_AND_BACK,
      see(title),
      tap(es.common.cancel),
      notSee(title),
      see("PR1"),
      starter("Ana", "PR1"),
      tap(es.grid.removeOvertime),
      see(title),
      confirm(title, es.confirm.removeOvertime.confirm),
      notSee("PR1"),
      notSee(cell("Ana", "PR1", "starter")),
      notSee(es.grid.removeOvertime),
    ];
    run(planning, ask);
  });

  it("RF-034 E-017: removing Ana, who has marks, asks first, outside and Back do nothing and Cancel keeps Ana and her marks", () => {
    const title = removeFromCallUpTitle("Ana");
    const first = run(planning, [
      tap(es.callUp.remove),
      see(title),
      see(es.confirm.removeFromCallUp.message),
      ...OUTSIDE_AND_BACK,
      see(title),
      tap(es.common.cancel),
      notSee(title),
      listed("Ana", "above"),
    ]);
    for (const period of ["P1", "P2", "P3"]) {
      expect(at(planning, starter("Ana", period), first)).toBeGreaterThan(
        first,
      );
    }
  });

  it("RF-034 E-017: on confirming, only Ana's row and marks are deleted, Bea's mark stays and Undo cannot bring Ana back", () => {
    const title = removeFromCallUpTitle("Ana");
    const sure = run(planning, [
      tap(es.callUp.remove),
      see(title),
      confirm(title, es.confirm.removeFromCallUp.confirm),
      notSee(title),
      listed("Ana", "below"),
    ]);
    run(
      planning,
      [
        notSee(cell("Ana", "P1", "starter")),
        notSee(cell("Ana", "P1", "empty")),
        starter("Bea", "P2"),
        UNDO,
        empty("Bea", "P2"),
        UNDO_OFF,
        notSee(cell("Ana", "P1", "empty")),
      ],
      sure,
    );
  });

  it("RF-057: after the call-up screen is opened and closed, Undo still removes the last mark (criterion 7)", () => {
    const open = run(planning, [tap(es.callUp.title), see(es.callUp.add)]);
    run(planning, [UNDO, empty("Bea"), starter("Ana", "P3")], open);
  });

  it("RF-057: after going back to the team and opening the match by tapping its row, the mark is saved and Undo has nothing to undo", () => {
    const open = at(planning, TAP_MATCH_ROW);
    expect(planning[open - 1]).toBe(see(es.matches.new));
    const wait = waitSee(cell("Bea", "P1", "starter"));
    expect(planning[open + 1]).toBe(wait);
    run(planning, [starter("Bea"), UNDO_OFF, UNDO, starter("Bea")], open);
  });
});

describe("T056 Maestro US3 interruptions", () => {
  it("RF-057 RF-082 E-019: with marks in P1, P2, P3 and an overtime the app is closed, the list of teams comes first, then the match has all of them and Undo is empty", () => {
    const marks = [
      ["Ana", "P1"],
      ["Bea", "P1"],
      ["Ana", "P2"],
      ["Bea", "P3"],
      ["Ana", "PR1"],
    ] as const;
    const stop = at(interruption, "- stopApp");
    for (const [name, period] of marks) {
      expect(at(interruption, starter(name, period))).toBeLessThan(stop);
    }
    run(
      interruption,
      ["- stopApp", "- launchApp", see(es.teams.new), see("Alevín A")],
      stop,
    );
    const open = run(
      interruption,
      [TAP_ALL_MATCHES, TAP_MATCH_ROW, waitSee(cell("Ana", "P1", "starter"))],
      stop,
    );
    for (const [name, period] of marks) {
      expect(at(interruption, starter(name, period), open)).toBeGreaterThan(
        open,
      );
    }
    expect(interruption).toContain(SWIPE_LEFT);
    run(interruption, [UNDO_OFF, UNDO, starter("Ana", "PR1")], open);
  });

  it("RF-082: a player without marks is removed in the call-up with no question, the app is closed and the call-up is as it was left", () => {
    const remove = `- tapOn:; text: "${es.callUp.remove}"; index: 2`;
    const stop = run(interruption, [
      remove,
      notSee(removeFromCallUpTitle("Carla")),
      listed("Carla", "below"),
    ]);
    const open = run(interruption, ["- stopApp", "- launchApp"], stop);
    run(
      interruption,
      [
        see(es.teams.new),
        TAP_ALL_MATCHES,
        TAP_MATCH_ROW,
        waitSee(cell("Ana", "P1", "starter")),
        tap(es.callUp.title),
        listed("Carla", "below"),
        listed("Ana", "above"),
        listed("Bea", "above"),
      ],
      open,
    );
  });

  it("RF-057: with the app running on the list of teams, a link to match 1 leaves the list on screen: the match gets 20 s to show up before the flow checks that it did not, and then the same match is opened through the list", () => {
    const mark = cell("Ana", "P1", "starter");
    const onTeams = [see(es.teams.new), see("Alevín A"), notSee(mark)];
    // An optional wait for what must not come is Maestro's pause: a check made right after the
    // link could pass before a followed link had changed the screen. It is the only optional step.
    const pause = `${waitSee(mark)}; optional: true`;
    run(interruption, [
      "- stopApp",
      "- launchApp",
      ...onTeams,
      link("matches/1"),
      pause,
      ...onTeams,
      TAP_ALL_MATCHES,
      TAP_MATCH_ROW,
      waitSee(mark),
      see(mark),
    ]);
    expect(interruption.filter((line) => /optional/.test(line))).toEqual([
      pause,
    ]);
  });

  it("RF-082: the links to match 99, abc and 01 each start the app, stopped and not launched before the link, and show the not-found message, and nothing of match 1 is shown", () => {
    for (const path of ["matches/99", "matches/abc", "matches/01"]) {
      run(interruption, [
        "- stopApp",
        link(path),
        waitSee(es.notFound.message),
        see(es.notFound.message),
      ]);
    }
    expect(interruption.at(-1)).toBe(notSee(cell("Ana", "P1", "starter")));
  });
});
