# Guide for your criterion C explanation

This file helps you plan the part you write yourself: the "How I built it" section on the About page
(or the document you hand in). It gives you **headings, questions to answer, words to use and checks to do**.
It does not give you the text: the explanation must be yours, in your own English.

The teacher's words for criterion C: *the student must explain his steps in English, with appropriate
mathematical words.*

---

## 1. The structure (the same headings as on the About page)

Under each heading, answer the questions in a few short paragraphs. Use the words from section 2.

### The steps I took, from the task to the finished site
- What did the task ask for? (Look at the table "How this site meets the task" on the About page.)
- What did you decide first, and why? (For example: which topic, which transformations, light or dark design.)
- In what order was the site built? (`BUILD_LOG.md` lists the milestones; describe them in your words.)
- What did you check, and how did you know it was correct?

### What each transformation is, and its rule
For **each** of translation, rotation, reflection and dilation:
- one sentence that defines it (what moves, what stays fixed);
- its coordinate rule, for example the rule for a translation by the vector (a, b);
- one example with numbers from the textbook, written with prime notation (A → A′).

### How each animation is computed from t
Read the comments in `src/math/interpolate.ts` (the function `frameAt`). For each transformation, explain:
- what t = 0, t = 0.5 and t = 1 show;
- why a rotation must move points along circles and not in straight lines;
- why a reflection (the "fold") must pass through a moment when the figure is flat;
- why a dilation with a negative k passes through the center.

### Checks on textbook examples, by hand
Do the four checks in section 3 on paper. Photograph or copy your working, then compare it with the site.

### My design decisions
- Why is the preimage blue and the image red?
- Why are the default shapes asymmetric (not equilateral, not a square)?
- Why can every value be dragged and also typed?
- One thing you would change if you had more time.

---

## 2. Words and notation to use (as in the textbook)

Tick each word when you have used it correctly at least once.

- [ ] transformation, preimage, image
- [ ] translation, translation vector, "units to the left / right / up / down"
- [ ] rotation, center of rotation, angle of rotation, clockwise, counterclockwise
- [ ] reflection, line of reflection (mirror line), perpendicular bisector
- [ ] isometry, congruent
- [ ] composition of transformations, glide reflection
- [ ] dilation (homothetic transformation), center of dilation, scale factor k
- [ ] enlargement, reduction, similar, collinear
- [ ] invariant point, orientation

Notation:
- [ ] prime notation: A → A′ → A″ (not A' with an apostrophe on paper if you can avoid it)
- [ ] coordinate rules written as (x, y) → (…, …)
- [ ] "positive angle = counterclockwise" stated once
- [ ] the scale factor written as k, with CA′ = k · CA

---

## 3. Checks to do by hand (choose at least four)

Work each one on paper first. Then open the link and compare your answer with the coordinate table in the Lab.

1. Translate D(1, 2), E(3, 1), F(4, −1), G(2, 0) by the vector (−5, −3) (textbook Example 2, with E corrected to (3, 1)).
   Check: https://meryy-afk.github.io/a-to-a-prime/#/lab?shape=custom&pts=1,2;3,1;4,-1;2,0&op=translate&a=-5&b=-3
2. Rotate A(2, −2), B(4, 1), C(5, 1), D(5, −1) by 90° counterclockwise about O (textbook Example 4).
   Check: https://meryy-afk.github.io/a-to-a-prime/#/lab?shape=custom&pts=2,-2;4,1;5,1;5,-1&op=rotate&angle=90&cx=0&cy=0
3. Reflect M(1, 2), N(1, 4), P(3, 3) in the y-axis (textbook Example 6a).
   Check: https://meryy-afk.github.io/a-to-a-prime/#/lab?shape=custom&pts=1,2;1,4;3,3&op=reflect&line=y-axis
4. Rotate R(1, 2), S(1, 4), T(−3, 4) by 90° about O, then reflect the image in the y-axis (textbook Example 7).
   Which single transformation does the same? Check: the Composition studio, preset "Example 7".
5. Dilate A(1, 1), B(4, 0), C(3, 5) with center O and k = 2 (textbook Example 12).
   Check: https://meryy-afk.github.io/a-to-a-prime/#/lab?shape=custom&pts=1,1;4,0;3,5&op=dilate&k=2&cx=0&cy=0
6. Dilate M(0, 3), N(6, 0), P(0, −3) with center O and k = −1/3 (textbook Practice 12a).
   Check: https://meryy-afk.github.io/a-to-a-prime/#/lab?shape=custom&pts=0,3;6,0;0,-3&op=dilate&k=-1%2F3&cx=0&cy=0

In the Lab, the coordinate table on the right lists every vertex and its image. The Lab names the vertices A, B, C, …
in the order you give them, so in check 1 the Lab's A, B, C, D are the textbook's D, E, F, G.
To check other points: in the Lab choose **Custom** under Shape, click your points on the grid, and set the transformation.

---

## 4. Links you can quote in your explanation

The About page has a list "Exact demos, one click each". Each link opens the Lab with the numbers set, so you can
write, for example, "the rotation by 90° about O (see the demo link)" and the teacher can check it at once.

Two pages help you practise before you write. In Challenge, "Find the rule" (`#/challenge?mode=rule`) lets you
find a rule from points, the way the textbook finds it; try to say in words why your rule is right. "Spot the
mistake" (`#/challenge?mode=mistake`) shows the mistakes students make most often; check that your own hand
calculations do not make them.

---

## 5. Before you submit (target: Thursday 17 December)

- [ ] The About page section "How I built it" is written by you.
- [ ] The acknowledgement of AI help is written, if the school asks for it.
- [ ] The Russian and Kazakh words in the Glossary are checked against the textbook (entries marked "check in the textbook").
- [ ] The live site opens on a school computer: https://meryy-afk.github.io/a-to-a-prime/
- [ ] The link you hand in is the live site, not a file on your computer.
