export type UnitCategoryId =
  | 'length'
  | 'weight'
  | 'temperature'
  | 'speed'
  | 'area'
  | 'data'
  | 'time';

export interface UnitDefinition {
  id: string;
  label: string;
  symbol: string;
  toBase: (val: number) => number;
  fromBase: (val: number) => number;
}

export interface UnitCategory {
  id: UnitCategoryId;
  label: string;
  defaultFrom: string;
  defaultTo: string;
  units: UnitDefinition[];
}

const linear = (factorToBase: number) => ({
  toBase: (v: number) => v * factorToBase,
  fromBase: (v: number) => v / factorToBase,
});

export const UNIT_CATEGORIES: UnitCategory[] = [
  {
    id: 'length',
    label: 'Length',
    defaultFrom: 'km',
    defaultTo: 'mi',
    units: [
      { id: 'mm', label: 'Millimeters', symbol: 'mm', ...linear(0.001) },
      { id: 'cm', label: 'Centimeters', symbol: 'cm', ...linear(0.01) },
      { id: 'm', label: 'Meters', symbol: 'm', ...linear(1) },
      { id: 'km', label: 'Kilometers', symbol: 'km', ...linear(1000) },
      { id: 'in', label: 'Inches', symbol: 'in', ...linear(0.0254) },
      { id: 'ft', label: 'Feet', symbol: 'ft', ...linear(0.3048) },
      { id: 'yd', label: 'Yards', symbol: 'yd', ...linear(0.9144) },
      { id: 'mi', label: 'Miles', symbol: 'mi', ...linear(1609.344) },
    ],
  },
  {
    id: 'weight',
    label: 'Weight',
    defaultFrom: 'kg',
    defaultTo: 'lb',
    units: [
      { id: 'mg', label: 'Milligrams', symbol: 'mg', ...linear(0.000001) },
      { id: 'g', label: 'Grams', symbol: 'g', ...linear(0.001) },
      { id: 'kg', label: 'Kilograms', symbol: 'kg', ...linear(1) },
      { id: 't', label: 'Metric Tons', symbol: 't', ...linear(1000) },
      { id: 'oz', label: 'Ounces', symbol: 'oz', ...linear(0.028349523125) },
      { id: 'lb', label: 'Pounds', symbol: 'lb', ...linear(0.45359237) },
      { id: 'st', label: 'Stone', symbol: 'st', ...linear(6.35029318) },
    ],
  },
  {
    id: 'temperature',
    label: 'Temperature',
    defaultFrom: 'c',
    defaultTo: 'f',
    units: [
      {
        id: 'c',
        label: 'Celsius',
        symbol: '°C',
        toBase: (v) => v,
        fromBase: (v) => v,
      },
      {
        id: 'f',
        label: 'Fahrenheit',
        symbol: '°F',
        toBase: (v) => ((v - 32) * 5) / 9,
        fromBase: (v) => (v * 9) / 5 + 32,
      },
      {
        id: 'k',
        label: 'Kelvin',
        symbol: 'K',
        toBase: (v) => v - 273.15,
        fromBase: (v) => v + 273.15,
      },
    ],
  },
  {
    id: 'speed',
    label: 'Speed',
    defaultFrom: 'kmh',
    defaultTo: 'mph',
    units: [
      { id: 'ms', label: 'Meters / sec', symbol: 'm/s', ...linear(1) },
      { id: 'kmh', label: 'Kilometers / hr', symbol: 'km/h', ...linear(1 / 3.6) },
      { id: 'mph', label: 'Miles / hr', symbol: 'mph', ...linear(0.44704) },
      { id: 'kn', label: 'Knots', symbol: 'kn', ...linear(1852 / 3600) },
      { id: 'fts', label: 'Feet / sec', symbol: 'ft/s', ...linear(0.3048) },
    ],
  },
  {
    id: 'area',
    label: 'Area',
    defaultFrom: 'sqm',
    defaultTo: 'sqft',
    units: [
      { id: 'sqcm', label: 'Square cm', symbol: 'cm²', ...linear(0.0001) },
      { id: 'sqm', label: 'Square meters', symbol: 'm²', ...linear(1) },
      { id: 'sqkm', label: 'Square km', symbol: 'km²', ...linear(1_000_000) },
      { id: 'ha', label: 'Hectares', symbol: 'ha', ...linear(10_000) },
      { id: 'sqft', label: 'Square feet', symbol: 'ft²', ...linear(0.09290304) },
      { id: 'acre', label: 'Acres', symbol: 'ac', ...linear(4046.8564224) },
      { id: 'sqmi', label: 'Square miles', symbol: 'mi²', ...linear(2_589_988.110336) },
    ],
  },
  {
    id: 'data',
    label: 'Data',
    defaultFrom: 'gb',
    defaultTo: 'mb',
    units: [
      { id: 'b', label: 'Bytes', symbol: 'B', ...linear(1) },
      { id: 'kb', label: 'Kilobytes (KB)', symbol: 'KB', ...linear(1000) },
      { id: 'mb', label: 'Megabytes (MB)', symbol: 'MB', ...linear(1_000_000) },
      { id: 'gb', label: 'Gigabytes (GB)', symbol: 'GB', ...linear(1_000_000_000) },
      { id: 'tb', label: 'Terabytes (TB)', symbol: 'TB', ...linear(1_000_000_000_000) },
      { id: 'kib', label: 'Kibibytes (KiB)', symbol: 'KiB', ...linear(1024) },
      { id: 'mib', label: 'Mebibytes (MiB)', symbol: 'MiB', ...linear(1024 ** 2) },
      { id: 'gib', label: 'Gibibytes (GiB)', symbol: 'GiB', ...linear(1024 ** 3) },
    ],
  },
  {
    id: 'time',
    label: 'Time',
    defaultFrom: 'hr',
    defaultTo: 'min',
    units: [
      { id: 'ms', label: 'Milliseconds', symbol: 'ms', ...linear(0.001) },
      { id: 's', label: 'Seconds', symbol: 's', ...linear(1) },
      { id: 'min', label: 'Minutes', symbol: 'min', ...linear(60) },
      { id: 'hr', label: 'Hours', symbol: 'hr', ...linear(3600) },
      { id: 'day', label: 'Days', symbol: 'd', ...linear(86400) },
      { id: 'wk', label: 'Weeks', symbol: 'wk', ...linear(604800) },
      { id: 'yr', label: 'Years (365d)', symbol: 'yr', ...linear(31_536_000) },
    ],
  },
];

export function convertUnit(
  value: number,
  categoryId: UnitCategoryId,
  fromUnitId: string,
  toUnitId: string
): number {
  const category = UNIT_CATEGORIES.find((c) => c.id === categoryId);
  if (!category) return value;
  const from = category.units.find((u) => u.id === fromUnitId);
  const to = category.units.find((u) => u.id === toUnitId);
  if (!from || !to) return value;
  if (from.id === to.id) return value;

  const baseValue = from.toBase(value);
  return to.fromBase(baseValue);
}

export function formatConversionValue(value: number): string {
  if (!Number.isFinite(value)) return '—';
  if (value === 0) return '0';
  const abs = Math.abs(value);
  if (abs >= 1e12 || abs < 1e-6) {
    return value.toExponential(5).replace(/\.?0+(e)/, '$1');
  }
  const decimals = abs >= 1000 ? 2 : abs >= 1 ? 4 : 6;
  const fixed = Number(value.toFixed(decimals));
  const [intPart, decPart] = fixed.toString().split('.');
  const isNeg = intPart.startsWith('-');
  const absInt = isNeg ? intPart.slice(1) : intPart;
  const grouped = absInt.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const sign = isNeg ? '−' : '';
  return decPart !== undefined ? `${sign}${grouped}.${decPart}` : `${sign}${grouped}`;
}
