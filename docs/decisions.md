# Decisions

Each one says what was chosen, why, and what it costs. The designs are [in Figma](https://www.figma.com/design/i3RFX3El1bfqC0KGsasA02), open to anyone to look at: colours and sizes on page 1, Talla on page 3.

## 1. No server

Everything is kept in the browser's own database (IndexedDB), in [`app/js/store.js`](../app/js/store.js). Photos of someone's clothes and home are private, and the page works without them leaving the device.

**It costs:** no sync between a phone and a computer, and no copy anywhere else. If the browser's data is cleared, the closet is gone. The page asks the browser once not to clear it when space runs low, and the browser may say no.

## 2. The background is removed on the device

U-2-Net's small model runs through ONNX Runtime Web. It is about 15 MB, fetched the first time a piece is added, and then kept in the browser's cache.

**It costs:** a wait the first time, and weaker cutouts than a big model gives. So every cutout can be fixed by hand, with a finger.

## 3. The camera says what is wrong, and never blocks

The camera looks four times a second at the light, the blur and the outline of the piece. It gives one instruction at a time, and "Looks good" only when the light and the outline were both read. "Use it anyway" is always there. How well it does is in [photo-check.md](photo-check.md).

## 4. Outfits come from rules

Colour, occasion, season and wear decide, in [`app/js/brain.js`](../app/js/brain.js). Each outfit comes with the reason it was picked, and works without a connection.

**It costs:** it has no taste of its own, and it does not know what is in fashion.

## 5. Sizes are typed, never read from the body

Reading measurements from a photo of a person needs a close, private photo and is still off by centimetres. Sizes are optional, typed in, and one tap removes them all.

## 6. No framework and no build

The page is plain modules that the browser loads as they are written. There is nothing to compile, and nothing to install to run it.

**It costs:** small helpers of our own in [`app/js/dom.js`](../app/js/dom.js), and modules that call each other in a circle where two screens open each other.

## 7. The sample closet is a separate one

`?demo` opens its own database. Trying Talla never mixes drawn clothes into a real closet.
