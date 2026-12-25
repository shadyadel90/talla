# Talla

**Know what to wear today, from the clothes you already have.** Photograph a piece and its background comes off. Talla picks an outfit for the day, packs a bag for a trip, and says what is missing. Everything stays on your own device.

[The screens](#the-screens) · [How to run it](#run-it) · [What is not real yet](#what-is-not-real-yet)

[![Test](https://github.com/shadyadel90/talla/actions/workflows/test.yml/badge.svg)](https://github.com/shadyadel90/talla/actions/workflows/test.yml)

![Three phone screens: the closet, the camera saying the photo looks good, and an outfit for dinner](docs/showcase/hero.webp)

*Real screens from the code in this repository. Every piece of clothing is drawn.*

[Watch it in 25 seconds](docs/showcase/tour.mp4), from a photo to an outfit. No sound, and the camera's waits are cut short.

## The problem

A closet on a phone is only as good as its photos. A dark or cut-off photo gives a bad cutout, and you find out after the shirt is back on its hanger. The photos also show your room, which is nobody else's business.

## The idea

**The camera helps before the photo is taken, and the photo never leaves the phone.** One instruction at a time: move near a window, hold still, step back. When it says "Looks good", take it. One tap on what it is, and the piece has a name and a place.

## The screens

| Something is wrong | It looks good | One tap to name it | It hangs in the closet |
|---|---|---|---|
| ![The camera says: bottom cut off, move back a little](docs/showcase/cut.webp) | ![The camera says: looks good](docs/showcase/good.webp) | ![A cut out jacket, and the question: what is it?](docs/showcase/what.webp) | ![The closet, two pieces in a row](docs/showcase/closet.webp) |
| It says what to do about it. | The light and the outline were both read. | The background is already gone. | Search in English or Arabic. |

| An outfit for today | A bag for the trip | Sizes, if you like | In the dark |
|---|---|---|---|
| ![A light blue shirt, beige chinos, a blazer, shoes and a belt](docs/showcase/today.webp) | ![A bag for Dahab with a list to tick](docs/showcase/bag.webp) | ![Usual sizes, typed in](docs/showcase/sizes.webp) | ![The closet in dark colours](docs/showcase/dark.webp) |
| With the reason it was picked. | An outfit for each day, and what else to bring. | Typed, never read from a photo of you. One tap removes them. | It follows the phone. |

On a computer:

![The closet on a computer, five pieces in a row](docs/showcase/computer.webp)

## The motion

<table><tr><td><img src="docs/showcase/motion.gif" width="260" alt="The camera asks to move back, then to turn the phone, then says the photo looks good"></td><td>

**The frame answers you.**

1. The jacket is cut off, and the camera says to move back.
2. It is crooked, and the camera says to turn the phone.
3. It is right. The frame closes around it, and the shutter lights up.

One thing to do at a time.

</td></tr></table>

## Under the hood

- There is no server. Pieces, photos, outfits and trips are kept in the browser's own database.
- The background remover is a small neural network that runs on the device. It is about 15 MB, fetched the first time you add a piece.
- The camera reads light, blur and outline four times a second, off the main thread, so the picture stays smooth.
- Outfits come from rules about colour, occasion, season and wear. Each one says why it was picked.
- Plain HTML, CSS and JavaScript. No framework, no build, and nothing to install to run it.

```mermaid
flowchart LR
  C[Camera] --> K[Photo check<br>light, blur, outline]
  K -->|what to do| C
  K -->|good photo| R[Background remover<br>U-2-Net in ONNX Runtime]
  R --> D[(On the device<br>IndexedDB)]
  D --> O[Outfit rules]
  O --> T[Today]
  O --> B[Travel bag]
  O --> M[Missing pieces]
```

## Checks

| What | Result |
|---|---|
| Rules and photo check | 17 of 17 pass |
| Pages in a real browser, on a phone and a computer | 15 of 15 pass |
| The camera, with a drawn scene in place of the lens | 2 of 2 pass |
| Photo check on 223 drawn scenes not used to tune it | 56 of 57 good photos accepted, 160 of 166 bad ones caught. [Each kind](docs/photo-check.md) |

Measured on 25 December 2026. GitHub repeats the first three on every pull request. One of the tests fails if anything leaves the page.

## What is not real yet

- It has never been tried on a real phone, or with a photo of real clothes. The camera was tested with drawn scenes in Chromium.
- It has no users. The closet in the pictures is the sample one.
- Nothing syncs between devices, and clearing the browser's data clears the closet.
- The weather is chosen by hand. It does not read a forecast.

## Run it

You need [Node](https://nodejs.org) 22 or later. There is nothing to install.

```sh
git clone https://github.com/shadyadel90/talla
cd talla
npm start        # http://localhost:4173
```

Open `http://localhost:4173/?demo` for a closet that is already full of drawn clothes. It is a separate closet, so it never mixes with yours.

A browser opens the camera only on `localhost` or over `https`. Any host that serves plain files over `https` can serve the `app` folder.

To run the tests, see [how work gets in](CONTRIBUTING.md).

## Where things are

```
app/js/shot.js      Is the photo good? Plain arithmetic on a small copy of the picture.
app/js/camera.js    The camera screen. eye.js finds the outline beside it, off the main thread.
app/js/cutout.js    Removes the background, trims, and reads the main colour.
app/js/brain.js     Colours, outfits, packing and missing pieces.
app/js/store.js     What is kept, on the device.
app/js/main.js      Opens the store and draws the screens. Each screen has a file of its own.
app/samples         The drawn clothes.
tests/unit          The rules and the photo check.
tests/browser       The pages, the camera and the film.
```

## Read next

[Why it is this way](docs/decisions.md) · [How good the photo check is](docs/photo-check.md) · [How work gets in](CONTRIBUTING.md) · [Third-party parts](THIRD-PARTY.md)

## Licences

The parts made by others keep their own licences, listed in [THIRD-PARTY.md](THIRD-PARTY.md). No licence has been chosen for the rest of this repository, so all rights are reserved.
