import * as T from 'three';

const vec = (x: number, y: number, z: number) => new T.Vector3(x, y, z);

// Positions on one garden path, in invitation order.
export const stations = [
  {eye: vec(0, 2.1, 8.4), look: vec(0, 2.3, 1), sky: '#f2b99b', mist: '#ffe2b7', sun: '#ffead0'},
  {eye: vec(1.12, 2.65, -11.2), look: vec(0, 1.61, -19.8), sky: '#dbb69b', mist: '#fae3bc', sun: '#ffe3ba'},
  {eye: vec(-.68, 2.17, -34.7), look: vec(0, 2.01, -44.2), sky: '#bdc8a5', mist: '#fae9c5', sun: '#fff1c9'},
  {eye: vec(.41, 2.25, -59.7), look: vec(0, 1.83, -69.2), sky: '#e1ae94', mist: '#ffdbad', sun: '#ffd1a2'},
  {eye: vec(-.68, 2.84, -11.25), look: vec(0, 1.72, -19.45), sky: '#aa7c7e', mist: '#f6be8c', sun: '#ffbc86'},
].map((station) => ({...station, sky: new T.Color(station.sky), mist: new T.Color(station.mist), sun: new T.Color(station.sun)}));
export const lastStation = stations.length - 1;
export const eyePath = new T.CatmullRomCurve3(stations.map(({eye}) => eye));
export const lookPath = new T.CatmullRomCurve3(stations.map(({look}) => look));
