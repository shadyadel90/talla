# How work gets in

1. Make a branch and open a pull request. The checks run by themselves.
2. Before you push:

```sh
npm ci
npm run check            # style and mistakes
npm test                 # the rules, in seconds
npx playwright install chromium
npm run test:browser     # the pages and the camera
```

- The page may only talk to itself. A test fails if a picture or a word leaves the device.
- One filled button on a screen, and one size for each kind of button. A test checks it.
- Colours, sizes and corners are named once, at the top of `app/style.css`.
- Use drawn clothes in tests and pictures, never real photos.
