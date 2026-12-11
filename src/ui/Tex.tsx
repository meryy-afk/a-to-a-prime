/** Tex: renders a TeX string with KaTeX. Variables come out italic, by mathematical convention. */
import katex from 'katex';
import { useMemo } from 'react';

export function Tex({ tex, block, className }: { tex: string; block?: boolean; className?: string }) {
  const html = useMemo(
    () => katex.renderToString(tex, { throwOnError: false, displayMode: !!block, strict: false }),
    [tex, block],
  );
  return <span className={className} dangerouslySetInnerHTML={{ __html: html }} />;
}
