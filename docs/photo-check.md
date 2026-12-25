# How good is the photo check?

It was measured on 25 December 2026, on 223 drawn scenes that were not used to set its limits. Each scene is one of the sample garments on a plain or textured background, made dark, blurred, cut off, tilted, too close or too far.

| Scene | Right answer |
|---|---|
| A good photo | 56 of 57 |
| Too dark | 19 of 19 |
| Blurred | 37 of 38 |
| Part of the piece cut off | 33 of 33 |
| Tilted by 13 or 19 degrees | 33 of 38 |
| Too close or too far, never called good | 38 of 38 |

What this does not show: these are drawings, not real clothes in a real room. A crumpled shirt on a patterned bed will be harder. The scenes themselves are not in this repository.

## What it looks at

| Check | How |
|---|---|
| Light | Even the brightest tenth of the picture is dim. A black shirt on a white sheet passes. |
| Blur | At the strongest edges, how much of the change happens within one pixel. Across and down are read apart, because a moving hand blurs only one of them. |
| Cut off | The outline touches one side of the picture. |
| Too close, too far | The outline touches more than one side, or fills less than 42% of the frame. |
| Tilted | The outline matches its own mirror image better when it is turned by 8 degrees or more. |

The arithmetic is in [`app/js/shot.js`](../app/js/shot.js), and its limits are tested in [`tests/unit/shot.test.js`](../tests/unit/shot.test.js).
