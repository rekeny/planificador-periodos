// Reading helpers for the static checks of the Maestro flow of T019 (spec 002, US4: the lock): the texts, the
// points and the journeys, step by step, that the flow must follow in order. This file holds no test calls.
import es from "@/i18n/es.json";
import { MATCH_ROW, SWIPE_LEFT, UNDO_OFF, cell } from "./us3-flow";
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

// The second sentence of the hint, written out once so that the Spanish is pinned apart from es.json.
export const SECOND_SENTENCE =
  "Mantén pulsado “Desbloquear” para desbloquearla";
export const HINT = `.*${SECOND_SENTENCE}.*`;
export const UP_BUTTON = "Navigate up";
export const BANNER =
  "Convocatoria fuera del rango: con 6 periodos deben ser de 9 a 12 jugadores, y hay 3.";
// Where the unlock control sits on a phone in portrait: after «Deshacer», in a slot 128 points wide that
// starts about 100 points from the left edge, in a toolbar that is the last thing on the screen.
export const HOLD_X = [30, 50] as const;
export const HOLD_Y = [93, 99] as const;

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
export const SWIPE_UP = "- swipe:; direction: UP";
export const SWIPE_DOWN = "- swipe:; direction: DOWN";
export const SWIPE_RIGHT = "- swipe:; start: 30%, 50%; end: 90%, 50%";
export const STOP = "- stopApp";
export const LAUNCH = "- launchApp";
export const HOME = "- pressKey: home";
export const KEEP_RUNNING = "- launchApp:; stopApp: false";
export const LONG_PRESS = `- longPressOn: "${cell("Ana", "P1", "starter")}"`;

export const ana = (state: "empty" | "starter") => cell("Ana", "P1", state);
export const bea = (state: "empty" | "starter") => cell("Bea", "P1", state);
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
/** E-055: the swipe from the left edge or Back, and the header back button, are blocked and show the hint. */
export const leaveJourney: Step[] = [
  ios(EDGE_SWIPE),
  android(BACK),
  see(HINT),
  ...ANA_STILL_THERE,
  ios(tap("Alevín A")),
  android(tap(UP_BUTTON)),
  see(HINT),
  ...ANA_STILL_THERE,
];
/** E-057: the grid and the warning strip are scrolled while locked and show the same. */
export const scrollJourney: Step[] = [
  scrollTo(cell("Carla", "P1", "empty")),
  scrollTo(BANNER),
  SWIPE_UP,
  SWIPE_DOWN,
  SWIPE_LEFT,
  SWIPE_RIGHT,
  ...ANA_STILL_THERE,
  see(bea("empty")),
  see(BANNER),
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
/** E-059: locked again, the app closed and opened, the match reopened: unlocked and nothing to undo. */
export const reopenJourney: Step[] = [
  tap(es.grid.lock),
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
export const toScroll: Step[] = [...toLeave, ...scrollJourney];
export const toHome: Step[] = [...toScroll, ...homeJourney];
export const toHold: Step[] = [...toHome, ...holdJourney];
export const toUndo: Step[] = [...toHold, ...undoJourney];
export const WHOLE: Step[] = [...toUndo, ...reopenJourney];
