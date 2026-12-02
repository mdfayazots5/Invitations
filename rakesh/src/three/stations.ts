import * as T from 'three';

type PaletteInput = {
  top: string; mid: string; horizon: string; sun: string; hemiSky: string; hemiGround: string; light: string;
  sunY: number; hemi: number; lightI: number; fogNear: number; fogFar: number; stars: number; clouds: number;
};
const colors = ['top', 'mid', 'horizon', 'sun', 'hemiSky', 'hemiGround', 'light'] as const;
const numbers = ['sunY', 'hemi', 'lightI', 'fogNear', 'fogFar', 'stars', 'clouds'] as const;
export type Palette = Omit<PaletteInput, typeof colors[number]> & Record<typeof colors[number], T.Color>;

const palette = (values: PaletteInput): Palette => ({
  ...values, top: new T.Color(values.top), mid: new T.Color(values.mid), horizon: new T.Color(values.horizon),
  sun: new T.Color(values.sun), hemiSky: new T.Color(values.hemiSky), hemiGround: new T.Color(values.hemiGround), light: new T.Color(values.light),
});
const dawn: PaletteInput = {
  top: '#a6adb1', mid: '#dec5ac', horizon: '#f8d7af', sun: '#ffe7c1', sunY: .19,
  hemiSky: '#c7dafa', hemiGround: '#bc9166', hemi: 1.04, light: '#ffdeac', lightI: 2.45,
  fogNear: 14, fogFar: 90, stars: 0, clouds: .57,
};
const morning: PaletteInput = {
  ...dawn, top: '#87a9c1', mid: '#e5c4b2', horizon: '#f7d4b1', sun: '#fff0ce', sunY: .22, lightI: 2.68, fogFar: 78, clouds: .73,
};
const courtyard: PaletteInput = {
  ...morning, top: '#83b4c1', mid: '#d8e3c9', horizon: '#f2e8ca', sun: '#fff0cc', sunY: .62,
  hemiSky: '#d2e7f7', hemiGround: '#c09a72', hemi: 1.38, light: '#ffe8c7', lightI: 2.64, fogFar: 96, clouds: .40,
};
const gold: PaletteInput = {
  ...dawn, top: '#849ab5', mid: '#ebad91', horizon: '#ffc99d', sun: '#ffdea3', sunY: .28,
  hemiSky: '#bccde6', hemiGround: '#b77b60', hemi: 1.05, light: '#ffcb94', lightI: 3.0, fogNear: 22, fogFar: 95, clouds: .65,
};
const dusk: PaletteInput = {
  ...gold, top: '#252750', mid: '#554870', horizon: '#bd7888', sun: '#ffc19d', sunY: .075,
  hemiSky: '#9bb9e4', hemiGround: '#965d53', hemi: 1.3, light: '#ffc499', lightI: 1.76,
  fogNear: 28, fogFar: 109, stars: 1, clouds: .22,
};

const V = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
export const EVENT_CRADLE_Z = -165;
export const BANYAN_CRADLE_Z = -223;
export const STATIONS = [
  {name: 'cover', cam: V(0, 2.05, 8.1), look: V(0, 2.85, 0), drop: .095, palette: palette(dawn)},
  {name: 'welcome', cam: V(-.2, 2.1, -45), look: V(0, 2.55, -54), drop: .20, palette: palette(morning)},
  {name: 'family', cam: V(.28, 2.55, -100), look: V(-2.63, 2.11, -111), drop: .11, palette: palette(courtyard)},
  {name: 'event', cam: V(.57, 2.72, -154), look: V(0, 1.92, EVENT_CRADLE_Z), drop: .195, palette: palette(gold)},
  {name: 'closing', cam: V(.47, 2.55, -215.7), look: V(-.07, 1.75, BANYAN_CRADLE_Z), drop: .18, palette: palette(dusk)},
];
export const lastStation = STATIONS.length - 1;
export const camPath = new T.CatmullRomCurve3(STATIONS.map(({cam}) => cam), false, 'centripetal');
export const lookPath = new T.CatmullRomCurve3(STATIONS.map(({look}) => look), false, 'centripetal');

export const newPalette = () => palette(dawn);
export function paletteAt(progress: number, into: Palette) {
  const index = Math.min(lastStation - 1, Math.floor(progress));
  const weight = T.MathUtils.smoothstep(progress - index, 0, 1);
  const a = STATIONS[index], b = STATIONS[index + 1];
  for (const key of colors) into[key].copy(a.palette[key]).lerp(b.palette[key], weight);
  for (const key of numbers) into[key] = T.MathUtils.lerp(a.palette[key], b.palette[key], weight);
  return T.MathUtils.lerp(a.drop, b.drop, weight);
}
