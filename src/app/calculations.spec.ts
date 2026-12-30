import {
  computeRecipeTotals,
  cumulativeLethality,
  lethalRate,
  parseHeatCsv,
  requiredFValue,
} from './calculations';

const read = (text: string) => {
  const result = parseHeatCsv(text);
  if ('error' in result) throw new Error(result.error);
  return result.data;
};

describe('lethality', () => {
  it('is 1 at the reference temperature and 10 one z-value above', () => {
    expect(lethalRate(121.1, 121.1, 10)).toBeCloseTo(1, 10);
    expect(lethalRate(131.1, 121.1, 10)).toBeCloseTo(10, 10);
  });

  it('gives F = holding time at a constant reference temperature', () => {
    const points = cumulativeLethality([{ time: 0, temp: 121.1 }, { time: 3, temp: 121.1 }], 121.1, 10);
    expect(points[0].cumulativeF).toBe(0);
    expect(points[1].cumulativeF).toBeCloseTo(3, 10);
  });

  it('handles uneven time steps', () => {
    const data = [0, 1, 4, 10].map((time) => ({ time, temp: 111.1 }));
    expect(cumulativeLethality(data, 121.1, 10)[3].cumulativeF).toBeCloseTo(1, 10);
  });
});

describe('requiredFValue', () => {
  it('returns 2.52 min for a 12-log reduction with D = 0.21 min', () => {
    expect(requiredFValue(0.21, 1e6, 1e-6)).toBeCloseTo(2.52, 10);
  });

  it('returns 0 for unusable inputs', () => {
    expect(requiredFValue(0, 1e6, 1e-6)).toBe(0);
    expect(requiredFValue(1, 10, 100)).toBe(0);
  });
});

describe('computeRecipeTotals', () => {
  it('returns the cost per kilogram, not per gram', () => {
    const totals = computeRecipeTotals([
      { weight: 100, cost: 0.01, brix: 0 },
      { weight: 20, cost: 1.2, brix: 100 },
      { weight: 50, cost: 2.5, brix: 12 },
    ]);
    expect(totals.totalWeight).toBe(170);
    expect(totals.totalCost).toBeCloseTo(0.15, 10);
    expect(totals.finalCostPerKg).toBeCloseTo(0.15 / 0.17, 10);
    expect(totals.finalBrix).toBeCloseTo((26 / 170) * 100, 10);
  });

  it('returns zeros for an empty recipe', () => {
    expect(computeRecipeTotals([])).toEqual({ totalWeight: 0, totalCost: 0, finalCostPerKg: 0, finalBrix: 0 });
  });
});

describe('parseHeatCsv', () => {
  const expected = [{ time: 0, temp: 98.5 }, { time: 5, temp: 102.3 }];

  it('reads English headers', () => {
    expect(read('Time,Temperature\n0,98.5\n5,102.3')).toEqual(expected);
  });

  it('does not mistake "Temps" for a temperature', () => {
    expect(read('Temps,Température\n0,98.5\n5,102.3')).toEqual(expected);
  });

  it('reads French exports with semicolons and decimal commas', () => {
    expect(read('\ufeffTemps (min);Température (°C)\r\n0;98,5\r\n5;102,3\r\n')).toEqual(expected);
  });

  it('accepts columns in any order and sorts by time', () => {
    expect(read('Temp (°C),Time (min)\n102.3,5\n98.5,0')).toEqual(expected);
  });

  it('rejects decimal commas in a comma-separated file', () => {
    expect(parseHeatCsv('Temps,Température\n0,98,5\n5,102,3')).toEqual({ error: 'errorCsvNum' });
  });

  it('reports empty files and missing columns', () => {
    expect(parseHeatCsv('Time,Temperature')).toEqual({ error: 'errorCsvOpen' });
    expect(parseHeatCsv('a,b\n1,2')).toEqual({ error: 'errorCsvCols' });
  });
});
