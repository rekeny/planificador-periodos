// The text of the QR code of each team of the fixture of `pre-004-rows.ts`, by team ID (RF-146).
// Written once, as today's `readTeamShare` gave them for the data of `seedPre004` (players in the
// order of their IDs), on 2026-12-26, before any change of spec 004. They are literals and are never
// regenerated: an upgrade that changes the code of a team that did not change is a bug of the
// upgrade, not a reason to edit this file. This file imports nothing from `src/`.
//
// Team 7 holds a line feed, quotes, a backslash and an emoji, team 9 is the worst case of spec 003
// (D86: 20 players, every text 40 accented letters) and team 11 has a name with spaces at its ends.
export const PRE_004_TEAM_CODES: Readonly<Record<number, string>> = {
  1: 'PLANPER:1:07fcaedb:["Alevín A","Alevín",6,[["Juan","7",1],["Luis Ñoño","10",1],["Ana García","00",1],["Álvaro Pérez","0",1],["María José","3",0],["Íñigo Úbeda","12",1],["Sofía Muñoz","9",1],["Bea","5",0]]]',
  2: 'PLANPER:1:94472067:["Infantil B","Infantil",8,[["Juan","7",1],["Cristina Núñez","4",1],["Óscar","8",1],["Lucía Ibáñez","11",0],["Éric","6",1],["Nuria","00",1],["Pau","0",1]]]',
  4: 'PLANPER:1:9985432d:["Vacío","",4,[]]',
  5: 'PLANPER:1:ce6aa28b:["Alevín A (2)","Alevín",6,[["Pablo Gómez","5",1],["Irene Sáez","6",1],["Martín Vidal","7",0],["Lola Vázquez","8",1],["Dani Ruiz","9",1],["Carmen Ortiz","10",0]]]',
  6: 'PLANPER:1:216fbb1d:["Sin partidos","Premini",4,[["Ramón","9",1],["Sara","2",1],["Tomás","14",1],["Uxía","00",1]]]',
  7: 'PLANPER:1:4a82923e:["Raros \'q\' \\"d\\" \\\\ 🏀","",6,[["Jaime \\"El Rápido\\"","1",1],["O\'Neil","2",1],["Ana\\\\Luz","3",1],["Emoji 🏀 Pau","4",1],["Línea\\nnueva","5",1],["x\'); DROP TABLE players;--","6",1],["Zoë Ångström","8",0]]]',
  8: 'PLANPER:1:03ec5e7c:["Repetidos","Benjamín",6,[["Pepe","7",1],["Paco","7",1],["Rosa","3",1],["Rosa","3",1]]]',
  9: 'PLANPER:1:34290c2d:["ÓÚÑáéíóúñüÜÁÉÍÓÚÑáéíóúñüÜÁÉÍÓÚÑáéíóúñüÜÁ","ÑáéíóúñüÜÁÉÍÓÚÑáéíóúñüÜÁÉÍÓÚÑáéíóúñüÜÁÉÍ",8,[["ÁÉÍÓÚÑáéíóúñüÜÁÉÍÓÚÑáéíóúñüÜÁÉÍÓÚÑáéíóúñ","1",1],["ÉÍÓÚÑáéíóúñüÜÁÉÍÓÚÑáéíóúñüÜÁÉÍÓÚÑáéíóúñü","2",1],["ÍÓÚÑáéíóúñüÜÁÉÍÓÚÑáéíóúñüÜÁÉÍÓÚÑáéíóúñüÜ","3",1],["ÓÚÑáéíóúñüÜÁÉÍÓÚÑáéíóúñüÜÁÉÍÓÚÑáéíóúñüÜÁ","4",1],["ÚÑáéíóúñüÜÁÉÍÓÚÑáéíóúñüÜÁÉÍÓÚÑáéíóúñüÜÁÉ","5",1],["ÑáéíóúñüÜÁÉÍÓÚÑáéíóúñüÜÁÉÍÓÚÑáéíóúñüÜÁÉÍ","6",1],["áéíóúñüÜÁÉÍÓÚÑáéíóúñüÜÁÉÍÓÚÑáéíóúñüÜÁÉÍÓ","7",1],["éíóúñüÜÁÉÍÓÚÑáéíóúñüÜÁÉÍÓÚÑáéíóúñüÜÁÉÍÓÚ","8",1],["íóúñüÜÁÉÍÓÚÑáéíóúñüÜÁÉÍÓÚÑáéíóúñüÜÁÉÍÓÚÑ","9",1],["óúñüÜÁÉÍÓÚÑáéíóúñüÜÁÉÍÓÚÑáéíóúñüÜÁÉÍÓÚÑá","10",1],["úñüÜÁÉÍÓÚÑáéíóúñüÜÁÉÍÓÚÑáéíóúñüÜÁÉÍÓÚÑáé","11",1],["ñüÜÁÉÍÓÚÑáéíóúñüÜÁÉÍÓÚÑáéíóúñüÜÁÉÍÓÚÑáéí","12",1],["üÜÁÉÍÓÚÑáéíóúñüÜÁÉÍÓÚÑáéíóúñüÜÁÉÍÓÚÑáéíó","13",1],["ÜÁÉÍÓÚÑáéíóúñüÜÁÉÍÓÚÑáéíóúñüÜÁÉÍÓÚÑáéíóú","14",1],["ÁÉÍÓÚÑáéíóúñüÜÁÉÍÓÚÑáéíóúñüÜÁÉÍÓÚÑáéíóúñ","15",1],["ÉÍÓÚÑáéíóúñüÜÁÉÍÓÚÑáéíóúñüÜÁÉÍÓÚÑáéíóúñü","16",1],["ÍÓÚÑáéíóúñüÜÁÉÍÓÚÑáéíóúñüÜÁÉÍÓÚÑáéíóúñüÜ","17",1],["ÓÚÑáéíóúñüÜÁÉÍÓÚÑáéíóúñüÜÁÉÍÓÚÑáéíóúñüÜÁ","18",1],["ÚÑáéíóúñüÜÁÉÍÓÚÑáéíóúñüÜÁÉÍÓÚÑáéíóúñüÜÁÉ","19",1],["ÑáéíóúñüÜÁÉÍÓÚÑáéíóúñüÜÁÉÍÓÚÑáéíóúñüÜÁÉÍ","20",1]]]',
  10: 'PLANPER:1:6e970553:["Solo uno","Prebenjamín",4,[["Único Jugador","1",1]]]',
  11: 'PLANPER:1:54e30f01:["Espacios","Mini",6,[[" Luis ","7",1],["Marta","8",1]]]',
};
