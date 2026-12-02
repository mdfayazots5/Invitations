import * as T from 'three';
import {CRADLE_Z} from './cradle';

const vec = (x: number, y: number, z: number) => new T.Vector3(x, y, z);

// The cover moves through the entrance. Subsequent shots orbit or pull back from the same mandapam.
export const stations = [
  {eye: vec(0, 1.9, 9.5), look: vec(0, 2.2, 1), sky: '#c0cfc9', mist: '#ffecce', sun: '#ffe4b7', drop: .075},
  {eye: vec(.28, 2.38, -11.30), look: vec(0, 1.47, CRADLE_Z), sky: '#bccfcf', mist: '#f7dfb9', sun: '#ffdcaa', drop: .185},
  {eye: vec(1.97, 2.44, -11.49), look: vec(0, 1.60, CRADLE_Z), sky: '#bfcdc2', mist: '#f7dfbd', sun: '#ffdbab', drop: .205},
  {eye: vec(.87, 4.35, -6.94), look: vec(0, 1.48, CRADLE_Z + .60), sky: '#d6b7ab', mist: '#f9ddbd', sun: '#ffd29a', drop: .16},
  {eye: vec(-.87, 2.65, -11.70), look: vec(0, 1.50, CRADLE_Z), sky: '#bf9fa6', mist: '#f6c8a3', sun: '#ffc78e', drop: .18},
].map((station) => ({...station, sky: new T.Color(station.sky), mist: new T.Color(station.mist), sun: new T.Color(station.sun)}));
export const lastStation = stations.length - 1;
export const eyePath = new T.CatmullRomCurve3(stations.map(({eye}) => eye));
export const lookPath = new T.CatmullRomCurve3(stations.map(({look}) => look));
