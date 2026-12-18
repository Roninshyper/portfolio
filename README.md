# Portfolio

Static site — no build step. Run `node serve.js` and open http://127.0.0.1:5200.

| File | What it's for |
|---|---|
| `js/content.js` | **Edit this.** Name, Behance link, hero cards, work grid projects |
| `cards/` | Drop card designs here (`cards/washpod.png`, 1712 × 1080 px = 1.585 : 1) |
| `css/cards.css` | 3D card object + placeholder. Styles for HTML-built card designs go at the bottom |
| `js/conveyor.js` | Card motion. Tune `CONFIG` at the top (speed, turn, depth, bob, hover tilt…) |
| `js/main.js` | Hero → first-tile scroll transition, grid rendering, reveals, nav |
| `css/style.css` | Page layout, colours (`:root` tokens), typography |

## Adding a card design
In `js/content.js`, on any card:
- `face: "cards/washpod.png"` — image design, or
- `html: \`<div class="c-washpod">…</div>\`` — live HTML design (style it in `css/cards.css`)
- optional `back:` for the reverse side, `tilt:` for its resting angle.

Cards without a design show a numbered placeholder in their `color` / `ink`.
