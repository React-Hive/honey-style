import type { HoneyCssAstNode, HoneyCssAstStylesheetNode } from '@react-hive/honey-css';
import { toKebabCase } from '@react-hive/honey-utils';

import type { HoneyTheme, Nullable } from '../types';
import { CSS_SPACING_PROPERTIES } from './constants';
import { resolveSpacingValue } from './utils';

const KEBAB_CASE_SPACING_PROPERTIES: ReadonlySet<string> = new Set(
  Array.from(CSS_SPACING_PROPERTIES, property => toKebabCase(property)),
);

const PARENTHESES_REGEX = /[()]/;
const WHITESPACE_REGEX = /\s+/;

interface CreateSpacingTransformerOptions {
  theme?: HoneyTheme;
}

export const createSpacingTransformer = ({ theme }: CreateSpacingTransformerOptions) => {
  const spacingFactor = theme?.spacings?.base ?? 0;

  const transformNode = (node: HoneyCssAstNode): HoneyCssAstNode => {
    if (node.type === 'rule') {
      const body = transformNodes(node.body);

      return body === node.body ? node : { ...node, body };
    }

    if (node.type === 'atRule') {
      if (node.body === null) {
        return node;
      }

      const body = transformNodes(node.body);

      return body === node.body ? node : { ...node, body };
    }

    if (node.type === 'declaration') {
      if (!KEBAB_CASE_SPACING_PROPERTIES.has(node.prop)) {
        return node;
      }

      // Skip if contains parentheses (calc, var, etc.)
      if (PARENTHESES_REGEX.test(node.value)) {
        return node;
      }

      const value = node.value
        .trim()
        .split(WHITESPACE_REGEX)
        .map(part => resolveSpacingValue(part, spacingFactor))
        .join(' ');

      return value === node.value ? node : { ...node, value };
    }

    return node;
  };

  /**
   * Returns the input array itself when no node in it changes, so the nodes of a rule without
   * a unitless spacing value are not copied.
   */
  const transformNodes = (nodes: HoneyCssAstNode[]): HoneyCssAstNode[] => {
    let result: Nullable<HoneyCssAstNode[]> = null;

    for (let index = 0; index < nodes.length; index++) {
      const node = nodes[index];
      const nextNode = transformNode(node);

      if (nextNode !== node) {
        result ??= nodes.slice(0, index);
      }

      result?.push(nextNode);
    }

    return result ?? nodes;
  };

  return (ast: HoneyCssAstStylesheetNode): HoneyCssAstStylesheetNode => {
    const body = transformNodes(ast.body);

    return body === ast.body ? ast : { ...ast, body };
  };
};
