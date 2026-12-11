/**
 * Chapter: What is a transformation? (textbook pp. 58 to 59)
 * Signature figure: mapping lines. Faint pencil lines join every vertex to its
 * image. A switch changes the transformation from an isometry (a rotation)
 * to a dilation, and the image moves there along an honest path.
 * Layout: a wide, low figure first, then the text in two columns, then a tree diagram.
 */
import { useMemo, useState } from 'react';
import { applyAll } from '../math/affine';
import type { TransformSpec } from '../math/transforms';
import type { Vec } from '../math/vec';
import { Plane } from '../figure/Plane';
import { Grid } from '../figure/Grid';
import { Axes } from '../figure/Axes';
import { Polygon } from '../figure/Polygon';
import { PairLabels } from '../figure/PairLabels';
import { MappingLines } from '../figure/MappingLines';
import { Crosshair } from '../figure/Crosshair';
import { PointLabel } from '../figure/Label';
import { HighlightPoly, HighlightSegments } from '../figure/Highlight';
import { HitSegments, Hot } from '../figure/Hot';
import { Handle } from '../figure/Handle';
import { useTimeline } from '../figure/useTimeline';
import { useReducedMotion } from '../theme';
import { Segmented } from '../ui/Segmented';
import { Term } from '../ui/Inline';
import { Tex } from '../ui/Tex';
import { Sidenote, TermLine } from './Notes';
import c from './chapter.module.css';
import w from './whatis.module.css';

type Kind = 'isometry' | 'dilation';
const C: Vec = { x: -1, y: -1 };
const SPECS: Record<Kind, TransformSpec> = {
  isometry: { op: 'rotate', angle: 90, center: C },
  dilation: { op: 'dilate', k: 2, center: C },
};

export function WhatIs() {
  const reducedMotion = useReducedMotion();
  const [kind, setKind] = useState<Kind>('isometry');
  const [pts, setPts] = useState<Vec[]>([
    { x: 1, y: 0 },
    { x: 3, y: 1 },
    { x: 1, y: 2 },
  ]);
  const [active, setActive] = useState<string | null>(null);
  const spec = SPECS[kind];
  const tl = useTimeline(spec, { reducedMotion, initialT: 1 });
  const img = useMemo(() => applyAll(tl.T, pts), [tl.T, pts]);

  return (
    <section id="what-is" className={c.chapter} aria-labelledby="what-is-title">
      <div className={c.inner}>
        <p className={c.label}>2.1</p>
        <h2 id="what-is-title">What is a transformation?</h2>
        <div className={w.layout}>
          <figure className={`${c.figure} ${w.figure}`}>
            <div className={`${c.frame} ${w.frame}`}>
              <Plane view={{ cx: 0.5, cy: 1.2, zoom: 1 }} baseUnits={8.5} label="Triangle ABC, its image A′B′C′ and the mapping lines between them.">
                <Grid showNumbers={false} />
                <Axes />
                <HighlightSegments pairs={pts.map((p, i) => [p, img[i]] as [Vec, Vec])} on={active === 'map'} />
                <HighlightPoly pts={pts} on={active === 'pre'} />
                <HighlightPoly pts={img} on={active === 'img'} />
                <MappingLines from={pts} to={img} />
                <Crosshair at={C} />
                <PointLabel at={C} text="C" dx={-10} dy={12} anchor="end" />
                <Hot id="map" setActive={setActive}>
                  <HitSegments pairs={pts.map((p, i) => [p, img[i]] as [Vec, Vec])} />
                </Hot>
                <Hot id="pre" setActive={setActive}>
                  <Polygon pts={pts} variant="pre" />
                </Hot>
                <Hot id="img" setActive={setActive}>
                  <Polygon pts={img} variant="img" dots />
                </Hot>
                <PairLabels pre={pts} img={img} />
                {pts.map((p, i) => (
                  <Handle
                    key={i}
                    at={p}
                    name={`Vertex ${String.fromCharCode(65 + i)}`}
                    onStart={tl.markInstant}
                    onMove={(q) => {
                      tl.markInstant();
                      setPts(pts.map((r, j) => (j === i ? q : r)));
                    }}
                  />
                ))}
              </Plane>
            </div>
            <div className={c.figControls}>
              <Segmented
                label="Kind of transformation"
                value={kind}
                row
                options={[
                  { value: 'isometry', label: 'Isometry: rotation' },
                  { value: 'dilation', label: 'Dilation, k = 2' },
                ]}
                onChange={setKind}
              />
            </div>
            <figcaption className={c.caption}>
              {kind === 'isometry'
                ? 'A rotation by 90° about C(−1, −1): every mapping line is a chord of a circle around C, and the image is congruent.'
                : 'A dilation with center C(−1, −1) and k = 2: every mapping line points away from C, and the image is twice as large.'}
            </figcaption>
          </figure>
          <div className={`${c.text} ${w.text}`}>
            <p>
              A transformation moves every point of the plane to a new place. The figure we start with is the{' '}
              <Term id="pre" active={active} setActive={setActive}>
                preimage
              </Term>
              , drawn in blue. The figure we get is the{' '}
              <Term id="img" active={active} setActive={setActive}>
                image
              </Term>
              , drawn in red.
            </p>
            <p>
              Each point keeps its name and gets a prime: the image of <Tex tex="A" /> is <Tex tex="A'" /> (read “A
              prime”). The pencil{' '}
              <Term id="map" active={active} setActive={setActive}>
                mapping lines
              </Term>{' '}
              join every point to its image. If we transform the image again, we write{' '}
              <Tex tex="A \to A' \to A''" />.
            </p>
            <p>
              Switch the figure between the two kinds of transformation in this chapter, and drag a blue corner.
            </p>
            <p>
              A translation, a rotation or a reflection (section 2.1) keeps every length. The image is{' '}
              <strong>congruent</strong> to the preimage: same size, same shape. A dilation (section 2.2) changes the
              size but keeps the shape. The image is <strong>similar</strong> to the preimage.
            </p>
            <Sidenote title="Textbook, pp. 58 to 59" inline>
              <TermLine id="transformation" />
            </Sidenote>
          </div>

        </div>

        <Tree />
      </div>
    </section>
  );
}

/** The two families of transformations in chapter 2, as a tree. */
function Tree() {
  return (
    <figure className={w.treeFigure}>
      <figcaption className={w.treeCaption}>The transformations of chapter 2</figcaption>
      <ul className={w.tree}>
        <li>
          <span className={w.node}>
            Isometries <span className={w.why}>keep lengths, so the image is congruent (2.1)</span>
          </span>
          <ul>
            <li>
              <a href="#/?to=translation">translation</a>
            </li>
            <li>
              <a href="#/?to=rotation">rotation</a>
            </li>
            <li>
              <a href="#/?to=reflection">reflection</a>
            </li>
            <li>
              <a href="#/?to=compositions">glide reflection</a>
            </li>
          </ul>
        </li>
        <li>
          <span className={w.node}>
            Similarity transformations <span className={w.why}>keep the shape, so the image is similar (2.2)</span>
          </span>
          <ul>
            <li>
              <a href="#/?to=dilation">dilation (homothetic transformation)</a>
            </li>
          </ul>
        </li>
      </ul>
    </figure>
  );
}
