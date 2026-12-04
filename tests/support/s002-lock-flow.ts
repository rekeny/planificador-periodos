// Reading helpers for the static checks of the Maestro flow of T019 (spec 002, US4: the lock): the texts, the
// points and the journeys, step by step, that the flow must follow in order. This file holds no test calls.
import es from "@/i18n/es.json";
import { MATCH_ROW, UNDO_OFF, cell } from "./us3-flow";
import {
  BACK,
  android,
  ios,
  notSee,
  scrollTo,
  see,
  tap,
  tapsOn,
  type Step,
} from "./us6-flow";

// The IDs of the T019 title, and E-060 of the optional step S9 (home screen and back).
export const TITLE_IDS = [
  "RF-102",
  "RF-103",
  "RF-104",
  "RF-105",
  "RF-106",
  "RF-108",
  "RF-109",
  "E-052",
  "E-053",
  "E-054",
  "E-055",
  "E-056",
  "E-057",
  "E-058",
  "E-059",
];
export const FLOW_IDS = [...TITLE_IDS, "E-060"];
export const PLAYERS = ["Ana", "Bea", "Carla"];
/** The label of a cell of this flow: a typed player, a period of 6 or one of the 3 overtimes, and a state. */
export const lockCellLabel = new RegExp(
  `^(?:${PLAYERS.join("|")}), (?:P[1-6]|PR[1-3]): (?:casilla vacía|X, titular|X con círculo, entró de cambio)$`,
);

// The second sentence of the hint, written out once so that the Spanish is pinned apart from es.json.
export const SECOND_SENTENCE =
  "Mantén pulsado “Desbloquear” para desbloquearla";
export const HINT = `.*${SECOND_SENTENCE}.*`;
export const UP_BUTTON = "Navigate up";
export const BANNER =
  "Convocatoria fuera del rango: con 6 periodos deben ser de 9 a 12 jugadores, y hay 3.";
// Where the unlock control sits on a phone in portrait, with the toolbar in ONE row (the holds are done
// before any overtime is added, which would wrap it): after «Deshacer», in a slot 128 points wide, in a
// toolbar that is the last thing on the screen. Measured: iPhone 17 (402 x 874 points) x 25 to 57 %,
// y 95 to 100 %; Android emulator (1080 x 2400 px, gesture navigation) x 27 to 52 %, y 96 to 98.5 %, with
// the gesture bar just below. The two ranges below are what both screens share, and the flow's point
// (40%, 97%) is inside both.
export const HOLD_X = [28, 52] as const;
export const HOLD_Y = [96, 98] as const;

export const escape = (text: string): string =>
  text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** The wait that ends when a text is gone, which is how the flow checks the hint after about 4 seconds. */
export const waitGone = (text: string): RegExp =>
  new RegExp(`^- extendedWaitUntil:; notVisible: "${escape(text)}"(?:;.*)?$`);
export const HOLD =
  /^- swipe:; start: (\d+)%, ?(\d+)%; end: (\d+)%, ?(\d+)%; duration: (\d+)$/;
export const hold = (duration: number): RegExp =>
  new RegExp(
    `^- swipe:; start: (\\d+)%, ?(\\d+)%; end: \\1%, ?\\2%; duration: ${duration}$`,
  );
export const EDGE_SWIPE =
  /^- swipe:; start: [0-3]%, ?50%; end: (?:[5-9]\d)%, ?50%$/;
/** A swipe that starts on the centre of a cell, which Maestro ends near the edge of the screen. */
export const swipeFrom = (label: string, direction: "LEFT" | "RIGHT"): string =>
  `- swipe:; from:; text: "${label}"; direction: ${direction}`;
export const STOP = "- stopApp";
export const LAUNCH = "- launchApp";
export const HOME = "- pressKey: home";
export const KEEP_RUNNING = "- launchApp:; stopApp: false";
export const LONG_PRESS = `- longPressOn: "${cell("Ana", "P1", "starter")}"`;

export const ana = (state: "empty" | "starter") => cell("Ana", "P1", state);
export const bea = (state: "empty" | "starter") => cell("Bea", "P1", state);
/** The cell that starts the swipe to the left, near the player column, and the one that starts the swipe back. */
export const BEA_P2 = cell("Bea", "P2", "empty");
export const BEA_P6 = cell("Bea", "P6", "empty");
/** The last overtime column, far off the right edge of a phone until the grid is scrolled (F-C-01). */
export const ANA_PR3 = cell("Ana", "PR3", "empty");
export const OVERTIMES = 3;
export const MENU = [
  es.grid.cellMenu.starter,
  es.grid.cellMenu.sub,
  es.grid.cellMenu.remove,
];
export const ANA_STILL_THERE: Step[] = [
  see(es.grid.locked),
  see(ana("starter")),
];
export const WAIT_LIST = [
  `- extendedWaitUntil:; visible: "${es.teams.new}"; timeout: 20000`,
];

/** The match of 6 periods is created and Ana's P1 is marked: the situation to lock. */
export const setup: Step[] = [
  tap(es.matches.new),
  tap("6 periodos"),
  tap("Guardar"),
  see("Convocatoria"),
  tap(ana("empty")),
  see(ana("starter")),
];
/** E-052: «Bloquear», then a tap on Bea's empty P1 changes nothing and shows the hint. */
export const lockJourney: Step[] = [
  tap(es.grid.lock),
  see(es.grid.locked),
  see(es.grid.unlock),
  tap(bea("empty")),
  see(HINT),
  see(bea("empty")),
  notSee(bea("starter")),
];
/** RF-105: the hint goes by itself. */
export const hintGoneJourney: Step[] = [waitGone(HINT), notSee(HINT)];
/** E-053: a long press on Ana's X opens no menu and keeps the X. */
export const longPressJourney: Step[] = [
  LONG_PRESS,
  ...MENU.map((text) => notSee(text)),
  see(ana("starter")),
];
/** E-054: the four greyed buttons change nothing and open nothing. */
export const buttonsJourney: Step[] = [
  tap(es.grid.undo),
  see(ana("starter")),
  tap(es.grid.addOvertime),
  notSee("PR1"),
  tap(es.callUp.title),
  notSee("3 convocados"),
  tap(es.common.edit),
  notSee("Variante"),
  ...ANA_STILL_THERE,
];
/**
 * E-055: the swipe from the left edge or Back, and the header back button, are blocked and show the hint.
 * F-C-02: before each attempt the flow waits for the hint of the press before to be gone, so the hint
 * it asserts afterwards is the one of that attempt.
 */
export const leaveJourney: Step[] = [
  waitGone(HINT),
  ios(EDGE_SWIPE),
  android(BACK),
  see(HINT),
  ...ANA_STILL_THERE,
  waitGone(HINT),
  ios(tap("Alevín A")),
  android(tap(UP_BUTTON)),
  see(HINT),
  ...ANA_STILL_THERE,
];
/** E-060 (optional): the home screen and back keep it locked. */
export const homeJourney: Step[] = [
  HOME,
  KEEP_RUNNING,
  see(es.grid.unlock),
  see(es.grid.locked),
];
/** E-056: a hold of 1 second keeps it locked, a hold of 3 seconds unlocks it. */
export const holdJourney: Step[] = [
  { never: tapsOn(es.grid.unlock) },
  { never: /^- longPressOn: "Desbloquear"$/ },
  hold(1000),
  see(es.grid.locked),
  see(es.grid.unlock),
  hold(3000),
  see(es.grid.lock),
  notSee(es.grid.locked),
  notSee(es.grid.unlock),
];
/** E-058: unlocked, «Deshacer» takes Ana's X back. */
export const undoJourney: Step[] = [
  tap(es.grid.undo),
  see(ana("empty")),
  notSee(ana("starter")),
];
/**
 * F-C-01, before the scroll: Ana's P1 is marked again, three overtimes make 9 columns of 44 points (the
 * last one starts at 452 points, past the edge of any phone) and the screen is locked. The overtimes come
 * after the holds: with «Quitar prórroga» the toolbar wraps and the unlock control moves up.
 */
export const overflowJourney: Step[] = [
  tap(ana("empty")),
  see(ana("starter")),
  ...Array.from({ length: OVERTIMES }, () => tap(es.grid.addOvertime)),
  see(es.grid.removeOvertime),
  tap(es.grid.lock),
  see(es.grid.locked),
];
/**
 * E-057 (F-C-01): locked, a cell that is off screen is not visible, a swipe that starts on a cell scrolls
 * the grid sideways and brings it into view with the lock still on; a blocked «Añadir prórroga» added no
 * fourth overtime; the swipe back leaves the marks as they were; the warning strip is scrolled too.
 */
export const scrollJourney: Step[] = [
  see(BEA_P6),
  notSee(ANA_PR3),
  tap(es.grid.addOvertime),
  waitGone(HINT),
  swipeFrom(BEA_P2, "LEFT"),
  see(ANA_PR3),
  notSee("PR4"),
  see(es.grid.locked),
  see(es.grid.unlock),
  swipeFrom(BEA_P6, "RIGHT"),
  notSee(ANA_PR3),
  ...ANA_STILL_THERE,
  see(bea("empty")),
  scrollTo(BANNER),
  see(BANNER),
];
/** E-059: locked, the app closed and opened, the match reopened: unlocked and nothing to undo. */
export const reopenJourney: Step[] = [
  see(es.grid.locked),
  STOP,
  LAUNCH,
  ...WAIT_LIST,
  see("Alevín A"),
  tap("Alevín A"),
  tapsOn(MATCH_ROW),
  see(es.grid.lock),
  notSee(es.grid.locked),
  notSee(es.grid.unlock),
  UNDO_OFF,
];
export const toLongPress: Step[] = [
  ...setup,
  ...lockJourney,
  ...hintGoneJourney,
  ...longPressJourney,
];
export const toButtons: Step[] = [...toLongPress, ...buttonsJourney];
export const toLeave: Step[] = [...toButtons, ...leaveJourney];
export const toHome: Step[] = [...toLeave, ...homeJourney];
export const toHold: Step[] = [...toHome, ...holdJourney];
export const toUndo: Step[] = [...toHold, ...undoJourney];
export const toScroll: Step[] = [
  ...toUndo,
  ...overflowJourney,
  ...scrollJourney,
];
export const WHOLE: Step[] = [...toScroll, ...reopenJourney];
