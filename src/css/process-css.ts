import type { ProcessCssOptions } from './process-css-rules';
import { processCssRules } from './process-css-rules';

export const processCss = (rawCss: string, options: ProcessCssOptions = {}): string =>
  processCssRules(rawCss, options).join('');
