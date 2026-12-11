/**
 * PairLabels: labels for a preimage (A, B, C in blue) and its image (A′, B′, C′
 * in red), placed outside each polygon, with the image labels kept clear of
 * the preimage labels.
 */
import { primeLabel, vertexName } from '../math/format';
import type { Vec } from '../math/vec';
import { placeLabels, VertexLabels } from './Label';
import { usePlane } from './Plane';

interface Props {
  pre?: Vec[];
  img?: Vec[];
  /** Number of primes on the preimage names (0 for A, 1 for A′). */
  gen?: number;
  highlight?: number | null;
  /** Draw the image labels in ink instead of red. */
  imgVariant?: 'img' | 'ink';
  /** Letters to use instead of A, B, C (for example the textbook's D, E, F, G). */
  letters?: string[];
}

export function PairLabels({ pre, img, gen = 0, highlight = null, imgVariant = 'img', letters }: Props) {
  const letter = (i: number) => letters?.[i] ?? vertexName(i);
  const { toScreen, labelScale } = usePlane();
  const off = 15 * labelScale;
  const prePos = pre ? placeLabels(pre.map(toScreen), off) : [];
  const imgPos = img ? placeLabels(img.map(toScreen), off, prePos) : [];
  return (
    <>
      {pre && (
        <VertexLabels
          pts={pre}
          names={pre.map((_, i) => primeLabel(letter(i), gen))}
          variant="pre"
          positions={prePos}
          highlight={highlight}
        />
      )}
      {img && (
        <VertexLabels
          pts={img}
          names={img.map((_, i) => primeLabel(letter(i), gen + 1))}
          variant={imgVariant}
          positions={imgPos}
          highlight={highlight}
        />
      )}
    </>
  );
}
