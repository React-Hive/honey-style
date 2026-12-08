import { isPositiveIntegerParam } from '../is-positive-integer-param';

describe('[isPositiveIntegerParam]: detect a positive whole-number at-rule parameter', () => {
  it('should accept positive whole numbers', () => {
    expect(isPositiveIntegerParam('1')).toBe(true);
    expect(isPositiveIntegerParam('3')).toBe(true);
    expect(isPositiveIntegerParam('120')).toBe(true);
  });

  it('should reject zero, signs, decimals, units and leading zeros', () => {
    for (const param of ['', '0', '03', '-2', '+2', '1.5', '2px', '1e2', '0x10', ' 3 ', 'three']) {
      expect(isPositiveIntegerParam(param)).toBe(false);
    }
  });
});
