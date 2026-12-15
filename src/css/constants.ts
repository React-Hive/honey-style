import type { HoneyCssColorProperty, HoneyCssSpacingProperty } from '@react-hive/honey-css';

export const CSS_SPACING_PROPERTIES: ReadonlySet<HoneyCssSpacingProperty> =
  new Set<HoneyCssSpacingProperty>([
    'margin',
    'marginTop',
    'marginRight',
    'marginBottom',
    'marginLeft',
    'padding',
    'paddingTop',
    'paddingRight',
    'paddingBottom',
    'paddingLeft',
    'paddingBlock',
    'paddingBlockStart',
    'paddingBlockEnd',
    'top',
    'right',
    'bottom',
    'left',
    'inset',
    'gap',
    'rowGap',
    'columnGap',
  ]);

export const CSS_COLOR_PROPERTIES: ReadonlySet<HoneyCssColorProperty> =
  new Set<HoneyCssColorProperty>([
    'color',
    'backgroundColor',
    'borderColor',
    'borderTopColor',
    'borderRightColor',
    'borderBottomColor',
    'borderLeftColor',
    'outlineColor',
    'textDecorationColor',
    'fill',
    'stroke',
  ]);
