import type { HoneyCssAstAtRuleNode, HoneyCssAstNode } from '@react-hive/honey-css';

import type { HoneyBreakpoints, HoneyTheme, Nullable } from '../types';
import type {
  HoneyMediaQueryRule,
  MediaQueryRuleOrientation,
  MediaQueryRuleType,
} from './at-rules';
import { mediaQuery } from './at-rules';
import { devWarn } from '../dev-warn';
import { createAtRuleTransformer, unwrapParams } from './utils';

type BreakpointDirection = 'up' | 'down';

interface CreateMediaAtRuleTransformerOptions {
  theme?: HoneyTheme;
}

const isOrientationToken = (token: string): token is MediaQueryRuleOrientation =>
  token === 'portrait' || token === 'landscape';

const isMediaTypeToken = (token: string): token is MediaQueryRuleType =>
  token === 'all' || token === 'print' || token === 'screen' || token === 'speech';

const isBreakpointToken = (token: string): boolean => /^[a-z]+\b(:up|:down)?$/i.test(token);

type MediaFeatures = Pick<
  HoneyMediaQueryRule,
  'prefersColorScheme' | 'prefersReducedMotion' | 'hover' | 'pointer'
>;

/**
 * User-preference and input-capability keywords, and the media features each expands to.
 *
 * They are checked before breakpoint tokens, whose pattern a bare word such as `dark` also
 * matches. `hover` adds `(pointer: fine)` because touch devices that emulate hover on tap
 * report `(hover: hover)` too, and hover styles there stick after the tap. `touch` is its
 * counterpart, `(pointer: coarse)`: a finger as the primary pointer, which wants larger hit
 * areas.
 *
 * `motion` is the opposite of `reduced-motion`: a transition or animation declared inside it
 * exists only when the user has not asked for less motion, so there is nothing to reset.
 */
const MEDIA_FEATURE_TOKENS: Record<string, MediaFeatures> = {
  dark: { prefersColorScheme: 'dark' },
  light: { prefersColorScheme: 'light' },
  motion: { prefersReducedMotion: 'no-preference' },
  'reduced-motion': { prefersReducedMotion: 'reduce' },
  hover: { hover: 'hover', pointer: 'fine' },
  touch: { pointer: 'coarse' },
};

const getMediaFeatures = (token: string): MediaFeatures | undefined =>
  Object.hasOwn(MEDIA_FEATURE_TOKENS, token) ? MEDIA_FEATURE_TOKENS[token] : undefined;

const parseBreakpointRule = (raw: string) => {
  const [key, direction] = raw.split(':');
  return {
    key,
    direction: (direction ?? 'up') as BreakpointDirection,
  };
};

export const createMediaAtRuleTransformer = ({ theme }: CreateMediaAtRuleTransformerOptions) =>
  createAtRuleTransformer('honey-media', (node: HoneyCssAstAtRuleNode): HoneyCssAstNode[] => {
    if (!theme?.breakpoints) {
      return [];
    }

    const rawParams = unwrapParams(node.params);
    if (!rawParams) {
      return [];
    }

    const tokens = rawParams.split(/\s+/);

    let orientation: Nullable<MediaQueryRuleOrientation> = null;
    let mediaType: Nullable<MediaQueryRuleType> = null;
    let features: MediaFeatures = {};

    const rules: HoneyMediaQueryRule[] = [];

    for (const token of tokens) {
      if (isOrientationToken(token)) {
        orientation = token;
        continue;
      }

      if (isMediaTypeToken(token)) {
        mediaType = token;
        continue;
      }

      const tokenFeatures = getMediaFeatures(token);
      if (tokenFeatures) {
        features = { ...features, ...tokenFeatures };
        continue;
      }

      if (!isBreakpointToken(token)) {
        devWarn(`Unknown @honey-media token: "${token}".`);
        continue;
      }

      const breakpointRule = parseBreakpointRule(token);

      const breakpointPx =
        breakpointRule.key in theme.breakpoints
          ? theme.breakpoints[breakpointRule.key as keyof HoneyBreakpoints]
          : null;

      if (!breakpointPx) {
        devWarn(`Unknown breakpoint "${breakpointRule.key}" in @honey-media.`);
        continue;
      }

      let rule: HoneyMediaQueryRule | undefined;

      if (breakpointRule.direction === 'up') {
        rule = {
          minWidth: `${breakpointPx}px`,
        };
      } else if (breakpointRule.direction === 'down') {
        rule = {
          maxWidth: `${breakpointPx}px`,
        };
      }

      if (rule) {
        rules.push(rule);
      }
    }

    let finalRules: HoneyMediaQueryRule[] = [];

    if (rules.length) {
      finalRules = rules.map<HoneyMediaQueryRule>(rule => ({
        ...rule,
        orientation,
        mediaType,
        ...features,
      }));
    } else {
      if (mediaType) {
        finalRules.push({
          mediaType,
        });
      }

      if (orientation) {
        finalRules.push({
          orientation,
        });
      }

      // Features narrow every query in the list, as orientation and media type narrow each
      // breakpoint query above
      if (Object.keys(features).length) {
        finalRules = finalRules.length
          ? finalRules.map(rule => ({ ...rule, ...features }))
          : [{ ...features }];
      }
    }

    if (!finalRules.length) {
      return [];
    }

    const fullMedia = mediaQuery(finalRules);

    return [
      {
        type: 'atRule',
        name: 'media',
        params: fullMedia.replace(/^@media\s*/, ''),
        body: node.body,
      },
    ];
  });
