import {
  FlaskConical, TestTube, Beaker,
  Rocket, Target, Zap, CircuitBoard, Eye, Anchor,
  Atom, Gauge, Droplet, Hexagon, Grid3x3, BatteryCharging, Thermometer,
  Box, Navigation, Circle, TrendingUp, Waypoints, Infinity as InfinityIcon, LineChart,
  Activity, Waves as WavesIcon,
} from 'lucide-react';

import Pendulum from './physics/Pendulum';
import Projectile from './physics/Projectile';
import SpringMass from './physics/SpringMass';
import Waves from './physics/Waves';
import OhmsLaw from './physics/OhmsLaw';
import ElectricField from './physics/ElectricField';
import Lens from './physics/Lens';

import BoylesLaw from './chemistry/BoylesLaw';
import CharlesLaw from './chemistry/CharlesLaw';
import BohrAtom from './chemistry/BohrAtom';
import MolecularShapes from './chemistry/MolecularShapes';
import CrystalLattice from './chemistry/CrystalLattice';
import PhScale from './chemistry/PhScale';
import Electrolysis from './chemistry/Electrolysis';

import Coord3D from './maths/Coord3D';
import VectorAddition from './maths/VectorAddition';
import UnitCircle from './maths/UnitCircle';
import Derivative from './maths/Derivative';
import ComplexNumbers from './maths/ComplexNumbers';
import Lissajous from './maths/Lissajous';
import FunctionPlotter from './maths/FunctionPlotter';



export const SIMS = {
  physics: [
    { id: 'pendulum', label: 'Simple Pendulum', color: '#2563eb', icon: Anchor, interactive: true, controls: [] },
    { id: 'projectile', label: 'Projectile Motion', color: '#d97706', icon: Rocket, interactive: true, controls: [] },
    { id: 'springmass', label: 'Spring-Mass System', color: '#7c3aed', icon: Activity,
      controls: [
        { key: 'stiffness', label: 'Spring Stiffness', min: 5, max: 100, default: 40 },
        { key: 'mass', label: 'Mass', min: 10, max: 100, default: 50 },
        { key: 'gravity', label: 'Gravity', min: 20, max: 100, default: 50 },
      ] },
    { id: 'waves', label: 'Wave Interference', color: '#0ea5e9', icon: WavesIcon,
      controls: [
        { key: 'amp', label: 'Amplitude', min: 1, max: 3, default: 2 },
        { key: 'freqA', label: 'Wave A frequency', min: 1, max: 6, default: 2 },
        { key: 'freqB', label: 'Wave B frequency', min: 1, max: 6, default: 3 },
      ] },
    { id: 'ohm', label: "Ohm's Law", color: '#16a34a', icon: CircuitBoard,
      controls: [
        { key: 'voltage', label: 'Voltage (V)', min: 1, max: 12, default: 6 },
        { key: 'resistance', label: 'Resistance (Ω)', min: 1, max: 12, default: 3 },
      ] },
    { id: 'efield', label: 'Charges & Fields', color: '#dc2626', icon: Zap, interactive: true, controls: [] },
    { id: 'lens', label: 'Convex Lens Ray', color: '#0891b2', icon: Eye,
      controls: [
        { key: 'focal', label: 'Focal Length', min: 20, max: 100, default: 50 },
        { key: 'distance', label: 'Object Distance', min: 30, max: 150, default: 80 },
      ] },
  ],
  chemistry: [
    { id: 'boyles', label: 'Gas Laws (piston)', color: '#059669', icon: Gauge, interactive: true, controls: [] },
    { id: 'charles', label: "Charles's Law", color: '#ea580c', icon: Thermometer,
      controls: [
        { key: 'temp', label: 'Temperature (K)', min: 100, max: 500, default: 300 },
        { key: 'molecules', label: 'Molecules', min: 10, max: 60, default: 30 },
      ] },
    { id: 'bohr', label: 'Build an Atom', color: '#2563eb', icon: Atom, interactive: true, controls: [] },
    { id: 'molecule', label: 'Molecular Shapes', color: '#0284c7', icon: Hexagon,
      controls: [
        { key: 'shape', label: 'Geometry (1 Linear to 5 Octahedral)', min: 1, max: 5, default: 3 },
      ] },
    { id: 'lattice', label: 'NaCl Crystal Lattice', color: '#14b8a6', icon: Grid3x3,
      controls: [
        { key: 'size', label: 'Lattice size (n × n × n)', min: 2, max: 4, default: 3 },
        { key: 'spacing', label: 'Ion spacing', min: 10, max: 20, default: 14 },
      ] },
    { id: 'phscale', label: 'pH Lab', color: '#7c3aed', icon: Droplet, interactive: true, controls: [] },
    { id: 'electrolysis', label: 'Electrolysis', color: '#d97706', icon: BatteryCharging,
      controls: [
        { key: 'voltage', label: 'Voltage', min: 10, max: 100, default: 60 },
        { key: 'ions', label: 'Ion Count', min: 10, max: 60, default: 30 },
      ] },
  ],
  maths: [
    { id: 'coord3d', label: '3D Coordinates', color: '#4f46e5', icon: Box,
      controls: [
        { key: 'x', label: 'X', min: -5, max: 5, default: 3 },
        { key: 'y', label: 'Y', min: -5, max: 5, default: 2 },
        { key: 'z', label: 'Z', min: -5, max: 5, default: 2 },
      ] },
    { id: 'vector', label: 'Vector Playground', color: '#2563eb', icon: Navigation, interactive: true, controls: [] },
    { id: 'unitcircle', label: 'Unit Circle', color: '#059669', icon: Circle, interactive: true, controls: [] },
    { id: 'derivative', label: 'Derivative Explorer', color: '#16a34a', icon: TrendingUp, interactive: true, controls: [] },
    { id: 'complex', label: 'Complex Numbers', color: '#db2777', icon: Waypoints,
      controls: [
        { key: 're', label: 'Real Part', min: -8, max: 8, default: 3 },
        { key: 'im', label: 'Imaginary Part', min: -8, max: 8, default: 4 },
      ] },
    { id: 'lissajous', label: 'Lissajous Curves', color: '#c026d3', icon: InfinityIcon,
      controls: [
        { key: 'a', label: 'Frequency a (x)', min: 1, max: 5, default: 3 },
        { key: 'b', label: 'Frequency b (y)', min: 1, max: 5, default: 2 },
        { key: 'delta', label: 'Phase δ (°)', min: 0, max: 180, default: 90 },
      ] },
    { id: 'funcplot', label: 'Function Plotter', color: '#dc2626', icon: LineChart,
      controls: [
        { key: 'a', label: 'a (x²)', min: -3, max: 3, default: 1 },
        { key: 'b', label: 'b (x)', min: -5, max: 5, default: 0 },
        { key: 'c', label: 'c (const)', min: -5, max: 5, default: 0 },
      ] },
  ],
};

const SIM_COMPONENTS = {
  pendulum: Pendulum,
  projectile: Projectile,
  springmass: SpringMass,
  waves: Waves,
  ohm: OhmsLaw,
  efield: ElectricField,
  lens: Lens,
  boyles: BoylesLaw,
  charles: CharlesLaw,
  bohr: BohrAtom,
  molecule: MolecularShapes,
  lattice: CrystalLattice,
  phscale: PhScale,
  electrolysis: Electrolysis,
  coord3d: Coord3D,
  vector: VectorAddition,
  unitcircle: UnitCircle,
  derivative: Derivative,
  complex: ComplexNumbers,
  lissajous: Lissajous,
  funcplot: FunctionPlotter
};

export const getSimComponent = (sim) => {
  return SIM_COMPONENTS[sim.id] || Pendulum;
};

export const SIM_COUNT = Object.values(SIMS).reduce((n, arr) => n + arr.length, 0);
