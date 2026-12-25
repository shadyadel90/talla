# Third-party parts

Everything here is served from this repository. The page asks no other host for anything.

| Part | Where | By | Licence |
|---|---|---|---|
| ONNX Runtime Web 1.17.3 | `app/lib/ort.wasm.min.js`, `app/lib/ort-wasm-simd.wasm` | Microsoft | MIT |
| U-2-Net, small model (u2netp) | `app/lib/u2netp.onnx` | Xuebin Qin and others | Apache 2.0, in [app/lib/APACHE-2.0.txt](app/lib/APACHE-2.0.txt) |
| Phosphor Icons | the symbols in `app/index.html`, and `app/icon.svg` | Phosphor Icons | MIT |
| IBM Plex Sans Arabic | `app/fonts/` | IBM | SIL Open Font License 1.1, in [app/fonts/OFL.txt](app/fonts/OFL.txt) |

The two ONNX Runtime files are the ones published in the npm package, unchanged. The sample clothes in `app/samples/` were drawn for this project.

## MIT License

Copyright (c) Microsoft Corporation (ONNX Runtime Web)

Copyright (c) 2023 Phosphor Icons (icons)

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
