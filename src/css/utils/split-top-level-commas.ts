/**
 * Splits a parameter list on its top-level commas, so a comma inside a function such as
 * `min(100%, 200px)` stays part of its argument. Each part is trimmed.
 *
 * ```ts
 * splitTopLevelCommas('auto-fill, min(100%, 200px), 2');
 * // → ['auto-fill', 'min(100%, 200px)', '2']
 * ```
 */
export const splitTopLevelCommas = (input: string): string[] => {
  const parts: string[] = [];

  let depth = 0;
  let start = 0;

  for (let i = 0; i < input.length; i++) {
    const ch = input[i];

    if (ch === '(') {
      depth++;
    } else if (ch === ')') {
      depth--;
    } else if (ch === ',' && depth === 0) {
      parts.push(input.slice(start, i).trim());
      start = i + 1;
    }
  }

  parts.push(input.slice(start).trim());

  return parts;
};
