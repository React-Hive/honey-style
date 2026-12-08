/**
 * Whether an at-rule parameter is a positive whole number written in plain digits - a line
 * count for `@honey-ellipsis (3)`, a column count for `@honey-grid (3)`.
 *
 * ```ts
 * isPositiveIntegerParam('3');   // true
 * isPositiveIntegerParam('12');  // true
 * isPositiveIntegerParam('0');   // false - nothing to clamp to or lay out
 * isPositiveIntegerParam('03');  // false
 * isPositiveIntegerParam('1.5'); // false
 * isPositiveIntegerParam('-2');  // false
 * isPositiveIntegerParam('2px'); // false
 * ```
 *
 * It checks the text rather than `Number(param)`, which would accept `'1e2'`, `' 3 '` or
 * `'0x10'` and emit them verbatim into the CSS.
 *
 * @param param - The parameter, already unwrapped from its parentheses.
 */
export const isPositiveIntegerParam = (param: string): boolean => /^[1-9]\d*$/.test(param);
