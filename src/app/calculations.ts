/** Pure calculation functions, kept apart from the UI so they can be tested. */

export interface Measurement {
  /** Time in minutes. */
  time: number;
  /** Product temperature in °C. */
  temp: number;
}

export interface LethalityPoint extends Measurement {
  lethality: number;
  cumulativeF: number;
}

export interface Ingredient {
  name: string;
  /** Weight in grams. */
  weight: number;
  /** Cost in euros per kilogram. */
  cost: number;
  /** Soluble solids in % (w/w). */
  brix: number;
}

export interface RecipeTotals {
  totalWeight: number;
  totalCost: number;
  finalCostPerKg: number;
  finalBrix: number;
}

export type CsvError = 'errorCsvOpen' | 'errorCsvCols' | 'errorCsvNum';
export type CsvResult = { data: Measurement[] } | { error: CsvError };

/** Lethal rate L = 10^((T - Tref) / z). */
export function lethalRate(temp: number, refTemp: number, zValue: number): number {
  return Math.pow(10, (temp - refTemp) / zValue);
}

/** Cumulative F-value, integrated over time with the trapezoidal rule. */
export function cumulativeLethality(data: Measurement[], refTemp: number, zValue: number): LethalityPoint[] {
  let cumulativeF = 0;
  return data.map((point, i) => {
    const lethality = lethalRate(point.temp, refTemp, zValue);
    if (i > 0) {
      const previous = data[i - 1];
      const previousRate = lethalRate(previous.temp, refTemp, zValue);
      cumulativeF += ((lethality + previousRate) / 2) * (point.time - previous.time);
    }
    return { ...point, lethality, cumulativeF };
  });
}

/** Required F-value: F = D × log10(N0 / Nf). Returns 0 when the inputs are not usable. */
export function requiredFValue(dValue: number, n0: number, nf: number): number {
  if (dValue > 0 && n0 > 0 && nf > 0 && n0 > nf) {
    return dValue * (Math.log10(n0) - Math.log10(nf));
  }
  return 0;
}

/** Mass balance and cost of a recipe. Weights are in grams, costs in euros per kilogram. */
export function computeRecipeTotals(ingredients: Partial<Ingredient>[]): RecipeTotals {
  let totalWeight = 0;
  let totalCost = 0;
  let totalSolids = 0;

  for (const ingredient of ingredients) {
    const weight = Number(ingredient.weight) || 0;
    totalWeight += weight;
    totalCost += (weight / 1000) * (Number(ingredient.cost) || 0);
    totalSolids += weight * ((Number(ingredient.brix) || 0) / 100);
  }

  return {
    totalWeight,
    totalCost,
    finalCostPerKg: totalWeight > 0 ? totalCost / (totalWeight / 1000) : 0,
    finalBrix: totalWeight > 0 ? (totalSolids / totalWeight) * 100 : 0,
  };
}

/** Lowercase, without accents, quotes or byte order mark. */
function normalizeHeader(header: string): string {
  return header
    .normalize('NFD')
    .replace(/[\u0300-\u036f\ufeff"]/g, '')
    .trim()
    .toLowerCase();
}

function detectSeparator(headerLine: string): string {
  if (headerLine.includes(';')) return ';';
  if (headerLine.includes('\t')) return '\t';
  return ',';
}

/**
 * Reads a time/temperature CSV file.
 * Accepts English or French headers, comma, semicolon or tab separators,
 * and decimal commas when the separator is not a comma.
 */
export function parseHeatCsv(text: string): CsvResult {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line);
  if (lines.length < 2) return { error: 'errorCsvOpen' };

  const separator = detectSeparator(lines[0]);
  const headers = lines[0].split(separator).map(normalizeHeader);
  // "temps" (French for time) contains "temp", so time is identified first.
  const isTime = (header: string) => /time|temps|duree|minute|^min\b|\(min\)/.test(header);
  const isTemperature = (header: string) => !isTime(header) && /temp|°c/.test(header);
  const timeIndex = headers.findIndex(isTime);
  const tempIndex = headers.findIndex(isTemperature);
  if (timeIndex === -1 || tempIndex === -1) return { error: 'errorCsvCols' };

  const toNumber = (cell: string | undefined): number => {
    const cleaned = (cell ?? '').replace(/"/g, '').trim();
    return cleaned === '' ? NaN : Number(separator === ',' ? cleaned : cleaned.replace(',', '.'));
  };

  const data = lines
    .slice(1)
    .map((line) => line.split(separator))
    // An extra value means a decimal comma was cut in two: the row cannot be trusted.
    .filter((cells) => cells.slice(headers.length).every((cell) => !cell.trim()))
    .map((cells) => ({ time: toNumber(cells[timeIndex]), temp: toNumber(cells[tempIndex]) }))
    .filter(({ time, temp }) => Number.isFinite(time) && Number.isFinite(temp))
    .sort((a, b) => a.time - b.time);

  return data.length > 0 ? { data } : { error: 'errorCsvNum' };
}
