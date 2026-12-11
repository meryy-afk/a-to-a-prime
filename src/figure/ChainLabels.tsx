/**
 * ChainLabels: labels for a chain of figures in a composition,
 * A (blue) → A′ (purple, dashed figure) → A″ (red), each placed clear of the ones before.
 */
import { primeLabel, vertexName } from '../math/format';
import type { Vec } from '../math/vec';
import { placeLabels, VertexLabels, type PlacedLabel } from './Label';
import { usePlane } from './Plane';

interface Props {
  /** The figures in order: preimage first. */
  chain: Vec[][];
  /** Which figure is the last one drawn in red (the others after the first are intermediate). */
  letters?: string[];
}

export function ChainLabels({ chain, letters }: Props) {
  const { toScreen, labelScale } = usePlane();
  const placed: PlacedLabel[] = [];
  const out = chain.map((pts, k) => {
    const pos = placeLabels(pts.map(toScreen), 15 * labelScale, placed);
    placed.push(...pos);
    const variant = k === 0 ? 'pre' : k === chain.length - 1 ? 'img' : 'mid';
    return (
      <VertexLabels
        key={k}
        pts={pts}
        names={pts.map((_, i) => primeLabel(letters?.[i] ?? vertexName(i), k))}
        variant={variant}
        positions={pos}
      />
    );
  });
  return <>{out}</>;
}
