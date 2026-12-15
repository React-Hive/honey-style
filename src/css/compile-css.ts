import type { HoneyCssAstNode, HoneyCssAstStylesheetNode } from '@react-hive/honey-css';
import { flattenCssRules, resolveCssSelector, stringifyCss } from '@react-hive/honey-css';

const SCOPED_AT_RULES: Record<string, true> = {
  media: true,
  supports: true,
  container: true,
  layer: true,
};

const scopeNodes = (nodes: HoneyCssAstNode[], scope: string): HoneyCssAstNode[] =>
  nodes.map(node => {
    if (node.type === 'rule') {
      return {
        ...node,
        selector: resolveCssSelector(node.selector, scope),
      };
    }

    if (node.type === 'atRule') {
      if (!SCOPED_AT_RULES[node.name]) {
        return node;
      }

      return {
        ...node,
        body: node.body === null ? null : scopeNodes(node.body, scope),
      };
    }

    return node;
  });

/**
 * Compiles an AST into its top-level rules, one string each: a rule, or an at-rule with
 * everything nested in it. `CSSStyleSheet.insertRule` takes exactly one of these at a time.
 *
 * Joined, they are the string {@link compileCss} returns.
 */
export const compileCssRules = (ast: HoneyCssAstStylesheetNode, scope?: string): string[] => {
  const nextAst = flattenCssRules(
    scope
      ? {
          ...ast,
          body: scopeNodes(ast.body, scope),
        }
      : ast,
  );

  return nextAst.body
    .map(node => stringifyCss({ ...nextAst, body: [node] }))
    .filter(cssRule => cssRule !== '');
};

export const compileCss = (ast: HoneyCssAstStylesheetNode, scope?: string): string =>
  compileCssRules(ast, scope).join('');
