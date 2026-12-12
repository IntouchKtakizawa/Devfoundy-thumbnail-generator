# Brand assets

## Source of truth

| Asset | Source | Location here |
| --- | --- | --- |
| Mark (orange tile + four bars) | `IntouchKtakizawa/Devfoundy-content-formula` `carousel/assets/mark.svg` (byte-identical to the brand reference print file) | `public/brand/mark.svg`, `public/favicon.svg` |
| Colour tokens | `Devfoundy-content-formula` `components/brand/tokens.ts` | `src/brand/tokens.ts` |
| Wordmark | "DevFoundy" set in the brand grotesk with an orange full stop, as used across DevFoundy content | drawn by `drawLogo()` in `src/render/draw.ts` |
| Academy lockup | Wordmark + "ACADEMY" tag (content-formula Academy covers) | logo variant `academy` |
| Safe areas | content-formula `SAFE` (9:16 top ≈14 %, bottom ≈22 %, right ≈11 %) | `safeArea()` in `src/core/util.ts` |

The mark is never redrawn or approximated: every render draws the official SVG. If it fails to load, export is
blocked.

## Colours

Primary: orange `#fb633e`, blue `#3339a9`, night `#0d0c11`, cream `#f7f2e4`. Secondary: orange soft `#ffb482`,
blue light `#c0bbff`, band `#292e93`, paper `#faf8f1`, ink `#212023`, indigo `#8e92ff`, indigo deep `#0b0c26`.
School colours are used for Academy course cards.

## Typography

House style: a heavy grotesk title with one italic serif accent word, and mono uppercase labels with an orange
asterisk. The brand stacks name the DevFoundy system faces first (Helvetica Neue, Iowan Old Style, SF Mono) and fall
back to bundled open-licence faces (Inter, Fraunces, JetBrains Mono). The Brand kit view shows which face is active
on the current machine; exports render with whatever is active, so export from a Mac for exact brand faces.

## Logo rules (enforced in code)

- Always present, fully opaque, unrotated, on top of every other layer, inside the canvas.
- Approved positions: the four corners, inset by the clear-space margin. Dragging snaps to the nearest corner.
- Size: 4.5 %–12 % of the shorter side; aspect ratio locked.
- Approved variants only: lockup, Academy lockup, mark only.
- Wordmark colour (cream or ink) and an optional dark backing plate are chosen automatically for contrast.
- Text is laid out to avoid the logo's clear-space box; overlaps are reported as warnings.
- Export validation fails if the logo is missing, hidden, transparent, out of bounds, obscured, too small or did not
  load; the exported pixels are checked for the mark.

## Usage

The DevFoundy name, mark and wordmark belong to DevFoundy. They are included so the studio can produce official
DevFoundy material; they are not licensed for other uses under the repository's MIT licence.
