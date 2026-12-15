import { isArray, isFunction } from '@react-hive/honey-utils';

import { isStyledComponent } from '../utils';
import type { HoneyStyledInterpolation } from '../types';

/**
 * The resolvers `css()` returned for templates that read neither props nor the theme.
 *
 * A WeakSet rather than a property on the resolver, so the marker stays internal and adds
 * nothing to the public `css` return type.
 */
const staticCssResolvers = new WeakSet<object>();

export const markStaticCssResolver = (resolver: object) => {
  staticCssResolvers.add(resolver);
};

/**
 * Checks whether a resolver returned by `css()` always produces the same CSS, whatever the
 * context, so the result (and the class name hashed from it) can be computed once.
 */
export const isStaticCssResolver = (resolver: object): boolean => staticCssResolvers.has(resolver);

/**
 * Checks whether an interpolation resolves to the same CSS in every context.
 *
 * Only a function that is called with the context makes an interpolation dynamic. A styled
 * component resolves to its fixed component-id selector, and a static `css` block to its
 * fixed CSS, so both stay static. Object values are printed, never called.
 *
 * @param value - The interpolation to check.
 *
 * @returns Returns true if the interpolation never reads the context.
 */
export const isStaticCssInterpolation = <Props extends object>(
  value: HoneyStyledInterpolation<Props>,
): boolean => {
  if (isFunction(value)) {
    return isStyledComponent(value) || isStaticCssResolver(value);
  }

  if (isArray(value)) {
    return value.every(isStaticCssInterpolation);
  }

  return true;
};
