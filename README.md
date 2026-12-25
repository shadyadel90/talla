<picture>
  <source media="(max-width: 600px) and (prefers-color-scheme: dark)" srcset="docs/readme/open-phone-dark.svg">
  <source media="(max-width: 600px)" srcset="docs/readme/open-phone-light.svg">
  <source media="(prefers-color-scheme: dark)" srcset="docs/readme/open-wide-dark.svg">
  <img src="docs/readme/open-wide-light.svg" width="100%" alt="Clothes fall into place as three outfits, one after another: for a wedding, for dinner, for an easy day. The words say: Nothing to wear? Look again.">
</picture>

<h1 align="center">Talla</h1>

<p align="center">
  Photograph your clothes once. Say where you’re going.<br>Get an outfit from your own closet.
</p>

<p align="center">
  <a href="#try-it-on"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/try-dark.svg"><img src="docs/readme/try-light.svg" height="56" alt="Try it on"></picture></a>
  <a href="docs/showcase/tour.mp4"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/film-dark.svg"><img src="docs/readme/film-light.svg" height="56" alt="Watch it, 25 seconds"></picture></a>
</p>

<p align="center">
  <sub>No account and no server. Your photos stay on your own device.</sub>
</p>

<br>

### The camera helps before you press.

<picture>
  <source media="(max-width: 600px) and (prefers-color-scheme: dark)" srcset="docs/readme/camera-phone-dark.svg">
  <source media="(max-width: 600px)" srcset="docs/readme/camera-phone-light.svg">
  <source media="(prefers-color-scheme: dark)" srcset="docs/readme/camera-wide-dark.svg">
  <img src="docs/readme/camera-wide-light.svg" width="100%" alt="The camera says the jacket is cut off, then tilted, then that it looks good. One press, one tap on Jacket, and it is in the closet.">
</picture>

<br>

### Then you just say where you're going.

<picture>
  <source media="(max-width: 600px) and (prefers-color-scheme: dark)" srcset="docs/readme/today-phone-dark.svg">
  <source media="(max-width: 600px)" srcset="docs/readme/today-phone-light.svg">
  <source media="(prefers-color-scheme: dark)" srcset="docs/readme/today-wide-dark.svg">
  <img src="docs/readme/today-wide-light.svg" width="100%" alt="Dinner out is chosen, and an outfit appears: a light blue shirt, beige chinos, a blazer, shoes and a belt. One piece can be swapped, and the outfit is marked as worn.">
</picture>

<br>

### It packs too. And it's honest about your closet.

<picture>
  <source media="(max-width: 600px) and (prefers-color-scheme: dark)" srcset="docs/readme/bag-phone-dark.svg">
  <source media="(max-width: 600px)" srcset="docs/readme/bag-phone-light.svg">
  <source media="(prefers-color-scheme: dark)" srcset="docs/readme/bag-wide-dark.svg">
  <img src="docs/readme/bag-wide-light.svg" width="100%" alt="A packing list for four days in Dahab, then the one thing missing from the closet: light pants or shorts.">
</picture>

<sub>Real screens from the code in this repository. Every piece of clothing is drawn.</sub>

<!-- iPhone and Android pictures: add docs/readme/phones-*.svg here -->

## Your turn

**It's cold, and you're out for dinner. Which one does Talla pick?**

<table>
<tr>
<td align="center" width="33%"><img src="app/samples/hoodie-grey.webp" width="120" alt="A gray hoodie"><br>The hoodie</td>
<td align="center" width="33%"><img src="app/samples/shirt-blue.webp" width="120" alt="A light blue shirt"><br>The blue shirt</td>
<td align="center" width="33%"><img src="app/samples/tee-black.webp" width="112" alt="A black T-shirt"><br>The black tee</td>
</tr>
</table>

<details>
<summary>Pick one, then open this</summary>
<br>

**The blue shirt**, with beige chinos, the charcoal blazer, brown shoes and a belt.<br>Talla always says why: *The colors go well together, and the pieces are all smart.* No AI picks it. Rules do, by colour, occasion, season and how often you wore a piece.

</details>

## Try it on

You need [Node](https://nodejs.org) 22 or later. There is nothing to install.

```sh
git clone https://github.com/shadyadel90/talla
cd talla
npm start        # http://localhost:4173
```

Open `http://localhost:4173/?demo` for a closet that is already full of drawn clothes. It is a separate closet, so it never mixes with yours.

A browser opens the camera only on `localhost` or over `https`. Any host that serves plain files over `https` can serve the `app` folder.

To run the tests, see [how work gets in](CONTRIBUTING.md).

## What is not real yet

- It has never been tried on a real phone, or with a photo of real clothes. The camera was tested with drawn scenes in Chromium.
- It has no users. The closet in the pictures is the sample one.
- Nothing syncs between devices, and clearing the browser's data clears the closet.
- The weather is chosen by hand. It does not read a forecast.

## Look inside

<details>
<summary><b>How it works, without a server</b></summary>
<br>

**The problem.** A closet on a phone is only as good as its photos. A dark or cut-off photo gives a bad cutout, and you find out after the shirt is back on its hanger. The photos also show your room, which is nobody else's business.

**The idea.** **The camera helps before the photo is taken, and the photo never leaves the phone.** One instruction at a time: move near a window, hold still, step back. When it says "Looks good", take it. One tap on what it is, and the piece has a name and a place.

**Under the hood.**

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

</details>

<details>
<summary><b>Every screen</b></summary>
<br>

| Something is wrong | It looks good | One tap to name it | It hangs in the closet |
|---|---|---|---|
| ![The camera says: bottom cut off, move back a little](docs/showcase/cut.webp) | ![The camera says: looks good](docs/showcase/good.webp) | ![A cut out jacket, and the question: what is it?](docs/showcase/what.webp) | ![The closet, two pieces in a row](docs/showcase/closet.webp) |
| It says what to do about it. | The light and the outline were both read. | The background is already gone. | Search in English or Arabic. |

| An outfit for today | A bag for the trip | Sizes, if you like | In the dark |
|---|---|---|---|
| ![A light blue shirt, beige chinos, a blazer, shoes and a belt](docs/showcase/today.webp) | ![A bag for Dahab with a list to tick](docs/showcase/bag.webp) | ![Usual sizes, typed in](docs/showcase/sizes.webp) | ![The closet in dark colours](docs/showcase/dark.webp) |
| With the reason it was picked. | An outfit for each day, and what else to bring. | Typed, never read from a photo of you. One tap removes them. | It follows the phone. |

On a computer:

![The closet on a computer, five pieces in a row](docs/readme/computer.webp)

</details>

<details>
<summary><b>What was tested</b></summary>
<br>

[![Test](https://github.com/shadyadel90/talla/actions/workflows/test.yml/badge.svg)](https://github.com/shadyadel90/talla/actions/workflows/test.yml)

| What | Result |
|---|---|
| Rules and photo check | 17 of 17 pass |
| Pages in a real browser, on a phone and a computer | 15 of 15 pass |
| The camera, with a drawn scene in place of the lens | 2 of 2 pass |
| Photo check on 223 drawn scenes not used to tune it | 56 of 57 good photos accepted, 160 of 166 bad ones caught. [Each kind](docs/photo-check.md) |

Measured on 25 December 2026. GitHub repeats the first three on every pull request. One of the tests fails if anything leaves the page.

</details>

<details>
<summary><b>Where things are</b></summary>
<br>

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

</details>

<details>
<summary><b>Every page of the docs</b></summary>
<br>

[Why it is this way](docs/decisions.md) · [How good the photo check is](docs/photo-check.md) · [How work gets in](CONTRIBUTING.md) · [Third-party parts](THIRD-PARTY.md)

</details>

## The look

Quiet colours and lots of room, so the clothes do the talking. [Open the designs in Figma](https://www.figma.com/design/i3RFX3El1bfqC0KGsasA02) (page 3), or read [why it is this way](docs/decisions.md).

## Who made it

I'm [Shady](https://shadyadel90.github.io). I planned Talla, designed it and built it. AI did the heavy lifting, and I checked the work.

More from me: [Keepside](https://github.com/shadyadel90/crossborder-freelancer-ledger), know what to keep for tax, [Stillwarm](https://github.com/shadyadel90/food-rescue-dispatch), good food finds a table.

## Licences

The parts made by others keep their own licences, listed in [THIRD-PARTY.md](THIRD-PARTY.md). No licence has been chosen for the rest of this repository, so all rights are reserved.
