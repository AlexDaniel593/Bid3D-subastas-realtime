import { BadRequestException } from '@nestjs/common';

// Centavos enteros: DECIMAL(12,2) cabe con exactitud en Number seguro.
export function cents(value: string): number {
  if (typeof value !== 'string' || !/^\d{1,10}(\.\d{1,2})?$/.test(value))
    throw new BadRequestException('Monto decimal inválido');
  const [whole, fraction = ''] = value.split('.');
  const amount = Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
  if (amount <= 0 || amount > 999999999999) throw new BadRequestException('Monto fuera de rango');
  return amount;
}
export const decimal = (value: number): string => (value / 100).toFixed(2);

export function storedCents(value: string): number {
  if (value === '0.00' || value === '0') return 0;
  return cents(value);
}
