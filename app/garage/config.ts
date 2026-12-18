export const stops = {
  Home: [4.21, 1.79, 4.88, 0, 0.72, 0],
  About: [-2.28, 1.38, 3.11, -4.73, 0.98, 2.48],
  Experience: [0, 1.73, -2.72, 0.87, 1.61, -4.93],
  Projects: [-2.69, 1.59, -0.55, -1.9, 1.31, -4.91],
  Skills: [2.81, 1.55, -2.43, 4.12, 1.24, -4.83],
  Services: [-2.29, 1.54, -2.62, -4.82, 1.38, -4.05],
  Contact: [2.47, 1.49, 2.85, 2.23, 1.12, 4.61],
};
export type Stop = keyof typeof stops;
export const sections = Object.keys(stops) as Stop[];
export const seconds = 1.65;
export const controls = [
  "Headlights",
  "Fog lights",
  "Taillights",
  "Dashboard",
  "Doors",
  "Hood",
  "Trunk",
  "Lights",
];
