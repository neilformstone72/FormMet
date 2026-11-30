import { UnitSystem } from '../types/engineering';

export const KG_TO_LB = 2.20462262;
export const MPA_TO_KSI = 0.14503774;
export const KN_TO_USTON = 0.11240447;

export function massUnitLabel(unit: UnitSystem): 'kg' | 'lb' {
  return unit === 'in' ? 'lb' : 'kg';
}

export function convertMassFromKg(kg: number, unit: UnitSystem): number {
  return unit === 'in' ? kg * KG_TO_LB : kg;
}

export function formatMass(kg: number, unit: UnitSystem, dec = 1): string {
  const val = convertMassFromKg(kg, unit);
  return `${val.toFixed(dec)} ${massUnitLabel(unit)}`;
}

export function stressUnitLabel(unit: UnitSystem): 'MPa' | 'ksi' {
  return unit === 'in' ? 'ksi' : 'MPa';
}

export function convertStressFromMPa(mpa: number, unit: UnitSystem): number {
  return unit === 'in' ? mpa * MPA_TO_KSI : mpa;
}

export function formatStress(mpa: number, unit: UnitSystem): string {
  if (unit === 'in') {
    return `${(mpa * MPA_TO_KSI).toFixed(1)} ksi`;
  }
  return `${mpa.toFixed(0)} MPa`;
}

export function modulusUnitLabel(unit: UnitSystem): 'GPa' | 'Mpsi' {
  return unit === 'in' ? 'Mpsi' : 'GPa';
}

export function convertModulusFromGPa(gpa: number, unit: UnitSystem): number {
  return unit === 'in' ? gpa * MPA_TO_KSI : gpa;
}
