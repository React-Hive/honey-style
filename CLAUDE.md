# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

`@react-hive/honey-style` — a runtime CSS-in-JS library for React 19. It compiles tagged-template CSS into scoped, deduplicated rules injected through `<style>` tags, with a themed `@honey-*` at-rule layer on top of standard CSS.

Package manager is **pnpm** (see `pnpm-workspace.yaml`, `pnpm-lock.yaml`).

## Commands

```bash
pnpm test                                  # run the full suite once (vitest has watch:false)
pnpm test src/css/__tests__/if-at-rule.spec.tsx   # single file
pnpm vitest -t 'should resolve "&" inside'        # single test by name
pnpm typecheck                             # tsc --noEmit over src, __tests__ included
pnpm build                                 # vite + tsc → dist (ESM + CJS + dev CJS, declarations)
pnpm performanceTest                       # benchmarks, writes benchmarks/*.json
pnpm diagnostics                           # tsc --extendedDiagnostics → diagnostics/latest.json
pnpm lint                                  # oxlint; `pnpm lint --fix` applies what it can
pnpm format                                # oxfmt, writes; `pnpm format:check` only reports
```

`pnpm test` excludes `**/*.performance.spec.tsx`; only `pnpm performanceTest` runs those.

`.oxlintrc.json` names every rule and turns the categories off, so an upgrade of Oxlint brings none of its own. Oxfmt leaves Markdown and the CSS in template literals alone (`embeddedLanguageFormatting: off`): in a spec that CSS is the input under test. Neither runs in the pre-commit hook or on release.

The husky `pre-commit` hook runs `pnpm diagnostics` and `git add diagnostics`, so `diagnostics/latest.json` is committed on every commit — expect it in diffs.

Release: `prepublishOnly` runs clean → typecheck → test → build; pushing to the `release` branch triggers the publish workflow. Commit subjects follow `<version> - <summary>` and the version in `package.json` is bumped in the same commit.

## Architecture

### The two-stage CSS pipeline

Styles are compiled in two distinct stages, which is the single most important thing to understand:

1. **Template → raw CSS string.** `css()` (`src/css/css.ts`) returns a closure `(context) => string`. It is created once at component-definition time. Interpolations resolve at render time against the context (`{ ...defaultProps, ...props, theme }`). A styled component interpolated into another's template resolves to its component-id selector (`.hsc-xxx`), which is how `${Box} { ... }` targeting works. A template whose interpolations never read the context (primitives, objects, styled components, static `css` blocks, arrays of these) is static (`src/css/static-css.ts`): `css()` builds its string once and `styled()` hashes its class name once rather than on every render. A single function interpolation, including a nested dynamic `css` block, makes the whole template dynamic.

2. **Raw CSS → final CSS.** `processCssRules()` (`src/css/process-css-rules.ts`, internal) wraps the raw CSS in the scope selector, parses it to an AST with `parseCss` from `@react-hive/honey-css`, runs an ordered transformer chain, then `compileCssRules()` (`src/css/compile-css.ts`) scopes selectors, flattens nesting, and stringifies each top-level rule on its own, which is the shape `mountStyle` inserts. The public `processCss()` (`src/css/process-css.ts`) and `compileCss()` join those rules into one string.

All CSS parsing/AST/stringify primitives live in the **`@react-hive/honey-css`** dependency, not in this repo. This repo owns the transformers and the React integration. `@react-hive/honey-utils` supplies generic helpers (`hashString`, `toKebabCase`, `assert`, …).

### Transformer chain

The order in `createCssTransformers` in `process-css-rules.ts` is significant: the `atRules` list `if → stack → inline → grid → center → absolute-fill → size → ellipsis → visually-hidden → media`, then `spacing`. The list is built once per theme object (a `WeakMap`), and the `atRules` passes are skipped entirely when the raw CSS has no `@honey-` substring, so a transformer must only ever emit `@honey-*` at-rules when it was given one. Every pass returns its input unchanged (same object) for a subtree it does not touch - keep that when writing one, since most passes find nothing to do. Spacing runs last so it also normalizes declarations emitted by the earlier at-rule transformers — that is how the unitless gap in `@honey-stack (2)` or `@honey-grid (3, 2)` becomes `16px`. A transformer that emits `@honey-media` must run before the media transformer.

`@honey-media` takes space-separated tokens: breakpoints (`sm:up`, `md:down`), media types (`print`, `screen`, …), orientation (`landscape`, `portrait`), and preference keywords (`dark`, `light`, `motion` → `(prefers-reduced-motion: no-preference)`, `reduced-motion` → `(prefers-reduced-motion: reduce)`, `hover` → `(hover: hover) and (pointer: fine)`, `touch` → `(pointer: coarse)`). Keywords are checked before breakpoints, whose pattern a bare word also matches, and are ANDed onto every query in the list.

**To add a new `@honey-*` at-rule:**
- Create `src/css/transform-<name>-at-rule.ts` using `createAtRuleTransformer(name, handler)`, imported with the other helpers from `./utils`. The handler returns replacement AST nodes; `node.body` has already been recursively transformed for you. Return `[]` to drop the block.
- Build declarations with `createDeclarationNode(prop, value)` and read the parameter with `unwrapParams(node.params)`. No pipeline stage mutates a node, so constant node arrays can be shared (see `transform-visually-hidden-at-rule.ts`).
- Check a count parameter (lines, columns) with `isPositiveIntegerParam(param)` rather than a local regex or `Number(param)`, and split a comma-separated list with `splitTopLevelCommas(param)`, which keeps `min(100%, 200px)` whole. Type optional values as `Nullable<T>` from `src/types`, not `T | null`.
- Report an invalid parameter with `devWarn(message)` (`src/dev-warn.ts`), never `console.warn` directly: it adds the library prefix and is silent in production and under Vitest (`__DEV__` is false there), so specs assert the fallback behavior, not the warning.
- If the rule needs the theme, export a `create<Name>Transformer({ theme })` factory instead (see `create-media-at-rule-transformer.ts`, `create-spacing-transformer.ts`).
- Register it in the `atRules` list of `createCssTransformers` in `process-css-rules.ts`.
- Add a spec in `src/css/__tests__/`.
- Helpers shared by transformers live in `src/css/utils/` (barrel: `src/css/utils/index.ts`, specs in `src/css/utils/__tests__/`): `createAtRuleTransformer`, `createDeclarationNode`, `unwrapParams`, `isPositiveIntegerParam`, `splitTopLevelCommas`, `resolveSpacingValue`, and `parseFlexLayoutParams`, which splits the parameter of `@honey-inline` / `@honey-stack` into its gap and its keywords (`(1, between, wrap)`, any order; each at-rule passes its own keyword map, and `start`/`center`/`end` mean the horizontal position in both - `justify-content` in a row, `align-items` in a column - and `top`/`middle`/`bottom` the vertical one - `align-items` in a row, `justify-content` in a column; `stretch` is `align-items: stretch` in both). They are internal - `src/css/index.ts` does not re-export them. A helper with a single caller stays private in that transformer's file until a second caller needs it.

`compileCss` only scopes at-rules listed in `SCOPED_AT_RULES` (`media`, `supports`, `container`, `layer`); other at-rules pass through untouched.

### Style registry and injection (`src/mount-style.ts`)

- The class name is a **hash of the raw CSS** (`hscn-<hash>`), so identical CSS from different components collapses to one registry entry, refcounted via `usages`.
- The registry lives on `window[Symbol.for('honey-style-registry')]` so duplicate module instances share it.
- Injection is incremental: mounting or removing a class touches only that class's CSS, never the CSS of other classes, so the browser never re-parses CSS it already has. How depends on `process.env.NODE_ENV`, read once at module load. `vite.config.ts` inlines it, so in the published package the mode follows the bundle the export conditions pick: `index.dev.cjs` (`development` condition) injects text, `index.mjs` / `index.cjs` use `insertRule` - including in a consumer's Jest run, which does not set the `development` condition:
  - `production`: one `<style data-honey-style>` tag per priority, and each rule goes in through `sheet.insertRule` (the tag's `textContent` stays empty). The entry keeps the inserted `CSSRule` objects and deletes exactly those.
  - anything else (development, Vitest, consumers' tests): one `<style>` tag **per class**, its CSS as text, so `textContent`, DevTools and the at-rule specs can read it. Specs therefore run this mode; `mount-style-cssom.spec.ts` covers the production one by stubbing `NODE_ENV` and re-importing the module.
- Tags are kept in `<head>` in ascending priority order, then mount order within a priority.
- `mountStyle(className, resolveCssRules, priority)` takes a resolver and calls it only when the class name is not registered yet, so `processCssRules` runs once per distinct class, not once per mounted instance (a 100-row list mounts ~15k instances sharing a few hundred classes). Later mounts only bump `usages`.
- Mounting injects synchronously (layout effects must see the styles). When `usages` hits zero the removal waits for a `queueMicrotask`, and is skipped if the class was mounted again meanwhile, as a remount in the same commit does: no re-processing and no DOM churn.
- A mount at a lower priority than the entry's moves its CSS to that priority, so the wrappers' CSS keeps winning by source order.
- Registry entries keep the joined `css` string because the registry may be shared with an older copy of this module that rebuilds its tags from it.

### Priority = composition depth

`priority` is the `__compositionDepth` prop (`HONEY_STYLED_COMPOSITION_DEPTH_PROP`). When a styled component wraps another styled component, it passes `__compositionDepth - 1` down. Base components therefore get lower (more negative) priorities, their style tags land earlier in `<head>`, and the outer wrapper's CSS wins by source order — no `!important` or specificity hacks. Changing this propagation changes override semantics across the whole library.

### Styled component identity

Each styled component gets two class names: a stable per-component `componentId` (`hsc-<id>`, exposed as the `$$ComponentId` property and used for interpolation targeting) and the hashed `hscn-<hash>` class that actually carries the CSS. Styles mount in `useInsertionEffect` keyed on the hashed class name.

### Prop filtering

When the finally rendered element is a native tag, each prop is checked with `isValidHtmlAttr` (`src/utils.ts`) against the `VALID_DOM_ELEMENT_ATTRS` set in `src/constants.ts`, the per-tag `VALID_ELEMENT_SPECIFIC_ATTRS`, and any `data-*` / `aria-*`. **A new HTML/SVG/event attribute silently disappears unless it is added to those sets.** The `omitProps` option on `styled()` strips props in the same pass. The public `filterNonHtmlAttrs` applies the same check to a whole object.

The render builds the props twice, on purpose, since it runs for every instance on every render: once into the styled context (default props, then the defined props given, then the provider `theme`), and once from that context into the element's props, filtering as it goes. Keep it to those two copies: no spreading per step, no per-prop spread in a reduce. An undefined prop never overrides a default; a `theme` prop still reaches the element while interpolations get the provider theme.

### Theme

`HoneyStyleProvider` → `HoneyStyleContext` → `useHoneyStyle()` (asserts the provider is present). The theme shape is designed for **module augmentation**: consumers `declare module '@react-hive/honey-style'` to extend `HoneyColors`, `HoneyFonts`, `HoneyDimensions`, and `HoneyTheme` (see the JSDoc examples in `src/types/theme.ts`). Resolver helpers (`resolveSpacing`, `resolveColor`, `resolveFont`, `resolveDimension` in `src/utils.ts`) are curried as `(args) => ({ theme }) => value` so they can be dropped straight into a template literal, and are also exposed pre-bound on the context value.

Spacing tokens: unitless numbers in spacing properties are multiplied by `theme.spacings.base` (`padding: 2` → `16px`). The spacing properties are `CSS_SPACING_PROPERTIES` in `src/css/constants.ts`, typed by honey-css's `HoneyCssSpacingProperty`: margin, padding and inset by their physical sides and their logical ones (`margin-inline`, `padding-block-start`, `inset-inline-end`), the gaps, and every `scroll-margin` and `scroll-padding` - a property left out passes a bare number through as it is, an invalid length, so add one to both lists together. Values carrying a unit, or containing parentheses (`calc()`, `var()`), pass through untouched — see `src/css/utils/resolve-spacing-value.ts`. An interpolated array is a list of tokens resolved one by one, so `gap: ${[2, 1]}` - or the gap of `@honey-stack (${[2, 1]})`, `@honey-inline` and `@honey-grid` - is `16px 8px`, row then column.

### `__DEV__`

`__DEV__` (`src/constants.ts`) is true only when `NODE_ENV !== 'production'`, `window` exists, **and** `VITEST_WORKER_ID` is unset — so dev-only warnings and `displayName` assignment are off during tests. Don't write tests that assert on dev warnings.

## Testing conventions

- Tests live in `__tests__/` directories beside the code, named `*.spec.ts(x)`; mocks in `src/__mocks__` (`themeMock`).
- Vitest globals are enabled — no need to import `describe`/`it`/`expect`.
- Component tests render through a local `customRender` helper that wraps the element in `<HoneyStyleProvider theme={themeMock}>`, then assert with `toHaveStyle` / `toHaveAttribute` from `@testing-library/jest-dom`.
- Pure AST tests (e.g. `compile-css.spec.ts`) build nodes with small local `decl`/`rule`/`at`/`sheet` factory helpers and assert on the exact stringified output.
- `styled-components` is a dev dependency used only by the comparison benchmark in `src/__tests__/styled-components.performance.spec.tsx`. Keep it out of `peerDependencies`: a peer is required of every app that installs the library.

## Build output

`vite.config.ts` emits three bundles from `src/index.ts` in two runs, which `pnpm build` does in this order: `vite build` empties `dist` and writes `index.mjs` (ESM) and `index.cjs` (CJS), then `vite build --mode development` adds `index.dev.cjs` (wired to the `development` export condition in `package.json`). `react` and `react/jsx-runtime` are external; the `@react-hive` packages are bundled. `index.mjs` keeps its whitespace, as Vite does for an ESM library so that its `/* @__PURE__ */` marks survive.

Vite checks no types: `tsc --project tsconfig.build.json`, the build's next step, does, and it writes the declarations alone, without mocks and tests. TypeScript is 7, the native compiler.
