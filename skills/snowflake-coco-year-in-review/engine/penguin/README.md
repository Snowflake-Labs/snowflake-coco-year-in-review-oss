# Penguin library (vendored)

The pixel CoCo penguin by Mantas Lilis, used with permission and kept unchanged here.
Never edit these five files; refresh them from their source as a set.

| File | Global | What |
| --- | --- | --- |
| `poses.js` | `Poses` | 32 poses measured off the shipping CoCo Desktop SVGs, plus cycles (walk, slip, fall, hop) |
| `sprite.js` | `Sprite` | the pixel tier: 7px cell, 161x119 canvas, `Sprite.pose(name)`, `Sprite.render(grid, { dx, dy, rot, mirror })` |
| `props.js` | `Props` | the vector tier: cards, bubbles, chips, spinners, bars, ground |
| `actions.js` | `CocoActions` | 100 actions, each tied to the CoCo Desktop event that fires it |
| `motion.js` | `Motion` | 18 motion studies (slip, waddle, artifacts...) |

Rules: translate freely, rotate only by 90 degrees, never scale except by a whole-number zoom,
never fade the bird, leave frame by walking out.

The penguin is a Snowflake brand asset. It is not covered by this repository's code license.
