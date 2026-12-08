import type { HoneyCssAstDeclarationNode } from '@react-hive/honey-css';

/**
 * Creates a declaration node (`prop: value;`) for an at-rule transformer to emit.
 *
 * ```ts
 * createDeclarationNode('display', 'grid');
 * // → { type: 'declaration', prop: 'display', value: 'grid' }
 * ```
 *
 * The value is emitted as written; transformers that run later in the chain (notably the
 * spacing transformer) still resolve it.
 */
export const createDeclarationNode = (prop: string, value: string): HoneyCssAstDeclarationNode => ({
  type: 'declaration',
  prop,
  value,
});
