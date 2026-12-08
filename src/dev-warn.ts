import { __DEV__ } from './constants';

/**
 * Logs a `[@react-hive/honey-style]`-prefixed warning in development builds only.
 *
 * Production builds and the test runner (see {@link __DEV__}) log nothing, so a warning can
 * point out a likely mistake - an unknown `@honey-media` token, an invalid `@honey-grid`
 * parameter - without costing anything once shipped.
 *
 * ```ts
 * devWarn('Unknown @honey-media token: "tablet".');
 * // → console.warn('[@react-hive/honey-style]: Unknown @honey-media token: "tablet".')
 * ```
 *
 * @param message - The warning, without the library prefix.
 */
export const devWarn = (message: string): void => {
  if (__DEV__) {
    console.warn(`[@react-hive/honey-style]: ${message}`);
  }
};
