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

## Learn chapters (Milestone 2)

22. **Links to chapters use `#/?to=rotation`.** Hash routing already uses the part after `#`, so a plain `#rotation` would be read as a page. The Learn page scrolls to the chapter named in `to`.
23. **Figures in the chapters start at their final state** (the image already drawn). They animate when the reader changes a value or presses Play. This avoids entrance animations, which the brief bans.
24. **The hero loop finishes the move in progress** after the first touch or key press, and only then stops, so the triangle never freezes halfway.
25. **The chapters use the textbook's own figures:** DEFG from Example 2 (with E(3, 1)) for translation, ABCD from Example 4 for rotation, MNP from Example 6a for reflection.
26. **Russian and Kazakh words in margin notes come only from the textbook lists in the brief.** A Kazakh word marked (?) there is not shown; the note says "Kazakh: check in the textbook" instead.
27. **Chirality is shown with hands only**, not with limonene: the brief allows the molecule only if it is drawn exactly right, and a hand outline teaches the same idea without that risk. The hands are drawn from the back, so the left hand (thumb on the right) is on the left.
28. **The 90° proof uses a scrubber and Play.** (Changed by decision 51: on wide screens it is now also scroll-linked; the scrubber stays.)
29. **Linked words are marked with a highlighter stroke** under the lower part of the word; hovering or focusing the word highlights its object in the figure.

## Compositions and dilation (Milestone 3)

30. **A moved center is named by its coordinates**, not by the letter C, wherever the figure already has a vertex called C (rotation, dilation, Composition studio). At the origin it is still O.
31. **The intermediate image of a composition is purple and dashed** (`--mid`), as the brief reserves that color for compositions only.
32. **The chapter on compositions animates each reflection as a fold.** The two halves of the scrubber are the two reflections.
33. **In the dilation chapter the view follows the figure.** With k from −3 to 3 the image can be far away, so the camera glides (for 0.3 s, instantly with reduced motion) to keep preimage, image and center in view. The camera is not a mathematical object, so its easing does not affect the honest paths.
34. **The dilation row of "What stays the same" uses k = −1.5**, so the same demonstration also shows that a negative k keeps orientation.
35. **Footprints have toes**, with the big toe on the inner side, so left and right prints are visibly mirror images.
36. **"Changed" in tables is shown with bold text and a cross icon, not with red**, because red already means "image".

## Real life, Challenge, Glossary (Milestone 4)

37. **The Challenge compares maps, not words.** An answer is right if its affine map equals the puzzle's map, so every correct description is accepted (for example a half-turn as "dilation with k = −1").
38. **Level 3 compositions always reduce to one of the four kinds** (translation, rotation, reflection, dilation), so the answer form can express them; glide reflections are not used as puzzles.
39. **The pinhole diagram is not to scale** and says so; the numbers in the text are exact.
40. **The photocopier uses "to" by default** (k = 0.75, as in the textbook); the "by" reading is shown as the other interpretation.
41. **All seven frieze patterns are included** (a stretch goal), built from the same ram's-horn motif as the Lab.
42. **CSS code is printed with the ASCII hyphen-minus**, because the true minus sign is not valid CSS; everywhere else numbers use the true minus.
43. **Fonts for Kazakh were checked in the browser**: Source Serif 4, IBM Plex Sans and IBM Plex Mono all contain ә ғ қ ң ө ұ ү һ і, so no other font is needed.
44. **The share image is generated by `npm run og`** from the math engine (a triangle and its image after a rotation by 90°), with the fonts embedded.
45. **Printing uses the light palette and hides controls.** Figures show their final state, and each link is followed by its full address.

## Quality pass (Milestone 5)

46. **"What is a transformation?" uses a wide figure and two text columns**, so that no two chapters share a layout (it used to look like the reflection chapter).
47. **200 % zoom is checked as a 683 × 384 window** (a 1366 × 768 laptop at 200 %): the narrow layout takes over and nothing is cut off.
48. **Linked highlighting from the figure uses wide invisible strokes** along thin lines (mapping lines, radii, segments), so they are easy to point at; the visible lines stay thin.
49. **On paper, figures scale to the sheet** (at most 9.5 cm high) instead of keeping their screen size; `npm run print-pdf` makes the A4 proof.

## Stretch goals and polish (after the definition of done)

50. **The teacher's own wording is used on the About page.** The requirement table now quotes the task (summative option 1 for criterion D, plus criterion C) and says which criterion each row belongs to. A list of exact demo links opens the Lab with the numbers already set, so the teacher can check every requirement in one click.
51. **Scrollytelling is used in one place only: the proof of the 90° rule**, on screens at least 900px wide. Time t is the position of the middle of the window inside step 2, so the triangle turns while that step is read; the figure stays in view (sticky) and keeps its Play button and scrubber. Phones and reduced motion keep the plain figure with steps. A scroll listener is used, not an observer, and nothing appears or fades in.
52. **"For the curious" is a chapter after "What stays the same", not part of 2.1 or 2.2.** It says that it goes beyond the textbook. It shows only transformations about O, where v = 0, so the whole transformation is the matrix; the matrix shown is the map on screen, so its numbers change during the animation, and det M can be watched passing 0 during a fold.
53. **The matrix is drawn in HTML, not KaTeX,** so that each column can be pointed at: hovering a column marks its arrow (i′ or j′) in the figure, and the reverse. Elsewhere (Lab, Composition studio, the Example 7 product) matrices are KaTeX.
54. **Composition order for matrices is written as in function notation:** the step done second is written first (M = M₂ · M₁), as in the code (`compose`) and the textbook's A → A′ → A″ read from the right.
55. **The 3D flip keeps the brief's projection** (distance d · cos(180° · e), seen from straight above). The polish is a side view next to the figure: the plane edge-on, the mirror as a hinge, the card turning by 180° · e, and the drop from the card to the table that is exactly what the main figure shows. A perspective camera was not added, because it would change the honest distances.
56. **The Lab's control column is positioned**, so hidden captions for screen readers and KaTeX's hidden MathML stay inside it; before, they made the whole Lab page scroll by about 400px.
57. **The hero heading is sized by its column** (`13cqi`, container query units), so the longest word "Transformations" never runs into the figure on laptop screens.
58. **Every page except the Lab ends with a short footer**, and Learn ends with one paragraph of plain links to the other pages instead of stopping after the last table.
59. **`STUDENT_GUIDE.md` gives headings, questions, a word list and hand checks, not text.** The brief allows headings and pointers; the explanation itself stays the student's.
60. **The Challenge names its four transformations under the icons.** A learner who is being tested should not have to guess which icon is which; the Composition studio keeps icons only (with names for screen readers), because its step cards are narrow.
61. **On paper, the table "What stays the same" drops its 760px minimum width** and uses a smaller size, so all seven columns fit on A4.
62. **`npm run a11y` is a project script**, so the checks of the quality pass can be repeated before submitting.
63. **A label that would sit on another label first turns around its own vertex** (by 35° or 70°), and is pushed further out only if every nearby side is taken. Pushed out, a label such as B′ could end up nearer to B than to its own point.
64. **On a phone, the Glossary and the requirements table on About become cards.** Sideways scrolling left the meaning column a few letters wide; as cards, each word reads as the word, its meaning, then Russian and Kazakh side by side. The markup stays a table, so screen readers and wide screens are unchanged.

## A living plane (the student asked for more motion and ideas of my own)

65. **The brief banned decorative motion; the student later asked for an animated background, particles and more motion.** The later request wins, but the motion still has to mean something. So the "particles" are points of the coordinate plane itself, on whole-number positions, and the background does what the chapter teaches: every point of the plane moves, not only the figure. Nothing glows, nothing uses a gradient, and nothing fades in on scroll.
66. **Behind the hero, the dots move with the triangle**, by the same map and at the same time. The dots are mapped with the hero figure's own scale and center, so a dot under the figure would land exactly on the figure's grid. Pointing at a dot shows its coordinates, its image and the path between them ("P(−3, 1) → P′(−1, −3)"), so the background can also be read.
67. **Behind the rest of Learn, the background moves by the chapter on screen**: translations in the translation chapter, quarter turns about O in the rotation chapter, reflections in the reflection chapter, a glide in compositions and k = 2 then k = 1/2 in dilation. Each image becomes the next preimage, as in "Use image as new preimage". The moves keep whole points whole, and translations wrap around, so the field never drifts away (fieldMath.test.ts).
68. **The background can be paused (WCAG 2.2.2)** with the dots button in the top bar; the choice is remembered. With reduced motion it starts paused. It is hidden on paper and in the Lab, where the figure needs the whole attention, and on windows taller than any screen (a full-page capture), where it would need an enormous canvas.
69. **The tree of transformations became a map of the chapter**: seven cards in two families (isometries from 2.1, dilations from 2.2). Each card shows its move on a small figure (on hover or focus), what it needs, its rule and what it keeps. The tree only showed names; the map shows the whole chapter on one screen.
70. **Two new kinds of practice in the Challenge.** "Find the rule": a hidden machine sends P to P′, the reader moves P and chooses the rule from four; a wrong choice is answered with a point where the chosen rule and the machine disagree. "Spot the mistake": eight worked solutions with one wrong line each, made from mistakes students really make (clockwise for counterclockwise, the wrong mirror, the forgotten center, a sign slip, the order of two steps). Every rule is written from its map and every number of a solution is computed, and tests check that the text and the mathematics agree.
71. **The red underline of the current page moves to the new link** (a translation) instead of jumping; with reduced motion it jumps.
72. **The progress rail on Learn shows its chapter numbers only on screens at least 1280px wide.** Between 900px and 1280px the text starts 48px from the edge, and "2.1" or "2.2" sat on the first letters of a line; there the rail keeps its ticks without numbers.
