import type { ComponentProps, ElementType, ReactElement } from 'react';
import { createElement, useInsertionEffect } from 'react';
import { isString } from '@react-hive/honey-utils';

import type {
  FastOmit,
  HoneyStyledContext,
  HoneyStyledInterpolation,
  HoneyStyledPropsWithAs,
  Nullable,
  Override,
} from './types';
import type { HoneyCssClassName } from './css';
import { css } from './css';
import { processCssRules } from './css/process-css-rules';
import { isStaticCssResolver } from './css/static-css';
import {
  __DEV__,
  HONEY_STYLED_COMPONENT_ID_PROP,
  HONEY_STYLED_COMPOSITION_DEPTH_PROP,
} from './constants';
import {
  buildClassName,
  combineClassNames,
  generateId,
  isStyledComponent,
  isValidHtmlAttr,
} from './utils';
import { mountStyle } from './mount-style';
import { useHoneyStyle } from './hooks';

type DefaultPropsResolver<
  Target extends ElementType,
  DefaultProps extends object,
  Props extends object,
  CombinedProps extends object = FastOmit<Override<DefaultProps, Props>, 'as'>,
> =
  | HoneyStyledPropsWithAs<Target, Partial<CombinedProps>>
  | ((
      props: HoneyStyledContext<HoneyStyledPropsWithAs<Target, CombinedProps>>,
    ) => HoneyStyledPropsWithAs<Target, Partial<CombinedProps>>);

type HoneyStyledInternalProps = {
  className?: HoneyCssClassName;
  [HONEY_STYLED_COMPOSITION_DEPTH_PROP]?: number;
};

type HoneyStyledPublicComponentProps<
  AsElement extends ElementType,
  Props extends object,
> = HoneyStyledPropsWithAs<AsElement, Override<ComponentProps<AsElement>, Props>>;

type HoneyStyledComponent<OverrideTarget extends ElementType, Props extends object> = (<
  AsElement extends ElementType = OverrideTarget,
>(
  props: HoneyStyledPublicComponentProps<AsElement, FastOmit<Props, 'as'>>,
) => ReactElement<Props>) & {
  [HONEY_STYLED_COMPONENT_ID_PROP]: string;
  displayName?: string;
};

type PropsRecord = Record<PropertyKey, unknown>;

/**
 * Checks whether a prop is one the styled component handles itself: `as` picks the element,
 * `className` joins the generated class names, and the composition depth goes, less one, only
 * to a wrapped styled component.
 */
const isOwnStyledProp = (key: PropertyKey): boolean =>
  key === 'as' || key === 'className' || key === HONEY_STYLED_COMPOSITION_DEPTH_PROP;

const { propertyIsEnumerable } = Object.prototype;

/**
 * Copies the props given to a styled component onto `target`, except its own props and those
 * that are undefined, so an undefined prop does not override a default one.
 *
 * Only enumerable props are read, as a spread would: in development React 19 defines `key` on
 * the props as a non-enumerable getter that warns when it is read.
 *
 * @returns The `target` object.
 */
const assignDefinedProps = <Target extends PropsRecord>(target: Target, props: PropsRecord) => {
  for (const key of Reflect.ownKeys(props)) {
    if (!propertyIsEnumerable.call(props, key)) {
      continue;
    }

    const value = props[key];

    if (value !== undefined && !isOwnStyledProp(key)) {
      (target as PropsRecord)[key] = value;
    }
  }

  return target;
};

interface StyledOptions {
  /**
   * Determines whether a prop should be removed before being forwarded
   * to the rendered element.
   *
   * @param propName - The prop name to check.
   *
   * @returns Returns true if the prop should be omitted.
   */
  omitProps?: (propName: string) => boolean;
}

/**
 * Creates a Honey-styled component from an HTML element or React component.
 *
 * The returned function accepts a tagged template literal with static CSS and dynamic
 * interpolations. Interpolations receive the resolved styled context, including the
 * current theme, default props, and props passed to the component.
 *
 * The generated component supports the polymorphic `as` prop, so the rendered element
 * can be changed while preserving the native props of the selected element.
 *
 * Default props can be provided as either an object or a resolver function. Props passed
 * directly to the rendered styled component override default props.
 *
 * @template TargetProps - The custom props available to style interpolations.
 * @template Target - The base HTML element or React component used for rendering.
 * @template OverrideTarget - The default polymorphic element used for public prop inference.
 *
 * @param target - The base HTML element or React component to style.
 * @param defaultProps - Optional default props or a function that resolves default props from context.
 * @param options - Optional styled component options.
 *
 * @returns A tagged template function that creates a styled component.
 *
 * @example
 * ```tsx
 * const Box = styled('div')`
 *   color: red;
 * `;
 *
 * <Box data-testid="box">Content</Box>
 * ```
 *
 * @example
 * ```tsx
 * const Button = styled<{ variant: 'primary' | 'secondary' }, 'button'>('button')`
 *   ${({ variant }) => css`
 *     color: ${variant === 'primary' ? 'white' : 'black'};
 *   `}
 * `;
 *
 * <Button variant="primary" type="button" />
 * ```
 *
 * @example
 * ```tsx
 * const LinkBox = styled('div')`
 *   color: blue;
 * `;
 *
 * <LinkBox as="a" href="https://example.com">
 *   Link
 * </LinkBox>
 * ```
 */
export const styled = <
  TargetProps extends object,
  Target extends ElementType = ElementType,
  OverrideTarget extends ElementType = Target,
>(
  target: Target,
  defaultProps?: DefaultPropsResolver<OverrideTarget, ComponentProps<OverrideTarget>, TargetProps>,
  { omitProps }: StyledOptions = {},
) => {
  return <Props extends object = TargetProps>(
    strings: TemplateStringsArray,
    ...interpolations: HoneyStyledInterpolation<Override<ComponentProps<OverrideTarget>, Props>>[]
  ) => {
    const componentId = generateId('hsc');
    const computeCss = css(strings, ...interpolations);

    // A template that reads neither props nor the theme gives the same CSS on every render,
    // so hash it into its class name once instead of on every render of every instance
    const isStaticCss = isStaticCssResolver(computeCss);

    let staticClassName: Nullable<string> = null;

    const StyledComponentImpl = <AsElement extends ElementType = OverrideTarget>(
      componentProps: HoneyStyledPublicComponentProps<AsElement, FastOmit<Props, 'as'>> &
        HoneyStyledInternalProps,
    ) => {
      const { as, className, __compositionDepth = 0 } = componentProps;
      const props = componentProps as unknown as PropsRecord;

      const { theme } = useHoneyStyle();

      const resolvedDefaultProps =
        typeof defaultProps === 'function'
          ? defaultProps(assignDefinedProps({ theme, as, className }, props) as never)
          : defaultProps;

      // The styled context: the default props, then the props given, which win unless they
      // are undefined, then the theme. It is also the base of the element's props below, so
      // the props are copied twice per render: here and into those
      const context: PropsRecord = { ...resolvedDefaultProps };

      // Allow overriding the default "className" prop
      if (className) {
        context.className = className;
      }

      assignDefinedProps(context, props);

      // A `theme` prop still reaches the element; interpolations get the provider's theme
      const hasThemeProp = Object.hasOwn(context, 'theme');
      const themeProp = context.theme;

      context.theme = theme;

      const rawCss = computeCss(context as never);

      const baseClassName = isStaticCss
        ? (staticClassName ??= buildClassName(rawCss))
        : buildClassName(rawCss);

      useInsertionEffect(
        () =>
          mountStyle(
            baseClassName,
            () =>
              processCssRules(rawCss, {
                theme,
                selector: `.${baseClassName}`,
              }),
            __compositionDepth,
          ),
        [baseClassName],
      );

      const finalComponent = as || target;
      const isNativeElement = isString(target) && isString(finalComponent);

      const elementProps: PropsRecord = {};

      for (const key of Reflect.ownKeys(context)) {
        if (key === 'className' || (key === 'theme' && !hasThemeProp)) {
          continue;
        }

        if (isString(key)) {
          if (omitProps?.(key) || (isNativeElement && !isValidHtmlAttr(key, finalComponent))) {
            continue;
          }
        } else if (omitProps || isNativeElement) {
          // Symbol keys never pass `omitProps` or the attribute filter
          continue;
        }

        elementProps[key] = key === 'theme' ? themeProp : context[key];
      }

      if (!omitProps?.('className')) {
        elementProps.className = combineClassNames([
          componentId,
          baseClassName,
          context.className as HoneyCssClassName | undefined,
        ]);
      }

      if (isString(target)) {
        return createElement(finalComponent, elementProps);
      }

      if (as) {
        elementProps.as = as;
      }

      if (isStyledComponent(target)) {
        elementProps[HONEY_STYLED_COMPOSITION_DEPTH_PROP] = __compositionDepth - 1;
      }

      return createElement(target, elementProps);
    };

    const StyledComponent = StyledComponentImpl as HoneyStyledComponent<OverrideTarget, Props>;

    StyledComponent[HONEY_STYLED_COMPONENT_ID_PROP] = componentId;

    if (__DEV__) {
      const componentName = isString(target)
        ? target
        : target.displayName || target.name || 'Component';

      StyledComponent.displayName = `HoneyStyledComponent(${componentName})`;
    }

    return StyledComponent;
  };
};
