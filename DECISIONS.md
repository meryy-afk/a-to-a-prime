# Decisions

Choices made where the brief was open or ambiguous, with the reason.

## Mathematics and notation

1. **Exact versus approximate numbers.** Integers and values with at most two decimals are shown exactly (0.5, 1.25). Anything else is rounded to two decimals and marked with ≈, once in front of the point, for example A′ ≈ (0.71, 2.12). Negative zero is never shown.
2. **Scale factor k = 0 is rejected.** The textbook defines a dilation only for k ≠ 0; the field shows a message and keeps the last valid value.
3. **Fractions are accepted** in every number field (1/3, −2/5, 1,5 with a decimal comma), because the textbook writes scale factors as fractions.
4. **One shared centre for rotation and dilation.** Switching between the two keeps the centre where you put it, so you can compare a half-turn with a dilation by −1 about the same point.
5. **The centre is labelled C, or O when it is the origin** (section 13 of the brief). The label moves to the freest side of the point so it does not cover vertex labels.
6. **Negative k is animated along the rays by default** (the honest path: every point slides through the centre). "As |k| then 180°" is offered as the second mode because it shows why negative k keeps orientation.

## Animation

7. **Changing a parameter while the shape is moving** starts a short move (ease-out) from the shape you see to the new image. If both belong to the same family (same transformation, same centre), the parameter itself sweeps; otherwise the difference between the two positions is classified (rotation, translation, dilation or spiral) and that path is used. A mirror-type difference uses a straight blend.
8. **Dragging on the plane is instant.** Dragging a vertex, the centre, the vector head or the mirror line updates the image at once, because a lag under the finger feels broken.
9. **Reduced motion.** With "reduce motion" switched on in the system, parameter changes are instant and nothing plays by itself, but Play, Step and the scrubber still work, so R5 is met.
10. **Ghost trail.** Six earlier positions are drawn, spaced evenly in eased progress, so they are spread out instead of bunched at the start and end.

## Lab layout and controls

11. **One "Construction lines" switch** shows the construction for the current transformation: vectors for a translation, radii and arcs for a rotation, perpendiculars with right-angle and tick marks for a reflection, rays for a dilation.
12. **Rule highlighting** means: the general rule is highlighted while the shape moves, and hovering a vertex, a rule row or a table row highlights the same vertex everywhere.
13. **The coordinate table has a live column** ("Now" at rest, "Moving" during the animation) between preimage and image, so the numbers can be watched changing.
14. **Shapes with more than 10 vertices** (the ornament) show only the label A, to keep the figure readable; the table still lists every vertex.
15. **Handles snap to whole numbers** while dragging, because textbook exercises use integer coordinates. Arrow keys move a focused handle by 1 (Shift: 5).
16. **The figure is framed when the Lab opens**, keeping the origin in view and at least 12 units across. The Fit button frames only the shapes.
17. **Long rule rows wrap** only after the arrow or the equals sign, with a hanging indent, so a substitution is never cut off in the narrow side column.

## Accessibility and colour

18. **Input borders use the pencil colour** (not the hairline colour) so text fields meet the 3:1 contrast needed for interface parts (WCAG 1.4.11).
19. **Grid lines are exempt from the contrast check.** They are decoration; the axes, shapes and labels all pass.

## Tooling

20. **Screenshots use the installed Microsoft Edge** through Playwright (`channel: 'msedge'`), because the bundled Chromium was not installed on this computer and downloading browsers was avoided.
21. **The console check in the screenshot script** counts only messages from the site itself; Edge prints its own "unload is not allowed" warning on blank pages, which is not ours.
