/** Canonical storage units are kg, km, and ml (PLAN.md section 5). These convert *into* them. */
export const KG_PER_LB = 0.45359237
export const KM_PER_MI = 1.609344
export const ML_PER_OZ = 29.5735296

export function lbToKg(lb: number): number {
  return lb * KG_PER_LB
}

export function kgToLb(kg: number): number {
  return kg / KG_PER_LB
}

export function miToKm(mi: number): number {
  return mi * KM_PER_MI
}

export function kmToMi(km: number): number {
  return km / KM_PER_MI
}

export function ozToMl(oz: number): number {
  return oz * ML_PER_OZ
}

export function mlToOz(ml: number): number {
  return ml / ML_PER_OZ
}

/** Matches the old app's `format()`: rounds to 1 decimal and drops float noise like 0.30000000000000004. */
export function format(value: number): string {
  return Number(value.toFixed(1)).toLocaleString()
}
