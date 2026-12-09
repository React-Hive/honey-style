import type { Nullable } from '../../types';

import { devWarn } from '../../dev-warn';
import { splitTopLevelCommas } from './split-top-level-commas';

/**
 * The keywords a flex layout at-rule accepts, each mapped to the declaration it sets, as
 * `[property, value]`.
 */
export type FlexLayoutKeywords = Readonly<Record<string, readonly [string, string]>>;

export interface FlexLayoutParams {
  /**
   * The gap, as written - the spacing transformer resolves a unitless value later.
   */
  gap: Nullable<string>;
  /**
   * The declarations the keywords set, by property. A later keyword setting the same property
   * replaces an earlier one.
   */
  declarations: Map<string, string>;
}

/**
 * Values a bare word may take as a gap, so they are not mistaken for an unknown keyword.
 */
const WORD_GAP_VALUES = new Set([
  'normal',
  'inherit',
  'initial',
  'unset',
  'revert',
  'revert-layer',
]);

/**
 * Splits the parameter of a flex layout at-rule (`@honey-inline`, `@honey-stack`) into its gap
 * and its keywords.
 *
 * Parts are separated by top-level commas and may come in any order. A part that names a
 * keyword sets that keyword's declaration; the first other part is the gap:
 *
 * ```ts
 * parseFlexLayoutParams('honey-inline', '1, between, wrap', INLINE_KEYWORDS);
 * // → { gap: '1', declarations: Map { 'justify-content' => 'space-between', 'flex-wrap' => 'wrap' } }
 *
 * parseFlexLayoutParams('honey-inline', 'between', INLINE_KEYWORDS);
 * // → { gap: null, declarations: Map { 'justify-content' => 'space-between' } }
 * ```
 *
 * A bare word that is neither a keyword nor a CSS-wide value (`normal`, `inherit`, …) cannot be
 * a gap, so it is taken for a misspelled keyword and ignored - `(betwen)` sets nothing rather
 * than `gap: betwen`. A second gap and an empty part are ignored the same way. A keyword setting
 * a property already set replaces the earlier value - `(between, bottom)` in `@honey-stack` ends
 * with `justify-content: flex-end`. Each of these warns in development.
 *
 * @param atRuleName - The at-rule's name without `@`, for the warnings.
 * @param param - The unwrapped parameter, see {@link unwrapParams}.
 * @param keywords - The keywords the at-rule accepts.
 */
export const parseFlexLayoutParams = (
  atRuleName: string,
  param: string,
  keywords: FlexLayoutKeywords,
): FlexLayoutParams => {
  const result: FlexLayoutParams = {
    gap: null,
    declarations: new Map(),
  };

  if (!param) {
    return result;
  }

  const keywordList = Object.keys(keywords).join(', ');

  for (const part of splitTopLevelCommas(param)) {
    if (!part) {
      devWarn(`@${atRuleName} (${param}) has an empty part, which is ignored.`);
      continue;
    }

    if (Object.hasOwn(keywords, part)) {
      const [property, value] = keywords[part];

      if (result.declarations.has(property)) {
        devWarn(`@${atRuleName} (${param}) sets ${property} more than once; "${part}" wins.`);
      }

      result.declarations.set(property, value);
      continue;
    }

    if (/^[a-z-]+$/i.test(part) && !WORD_GAP_VALUES.has(part)) {
      devWarn(`@${atRuleName} got an unknown keyword "${part}", expected one of: ${keywordList}.`);
      continue;
    }

    if (result.gap !== null) {
      devWarn(`@${atRuleName} (${param}) takes one gap; "${part}" is ignored.`);
      continue;
    }

    result.gap = part;
  }

  return result;
};
