<p align="center">
  <img src="assets/logo.svg" alt="webAsciiLens Logo" width="96" height="96">
</p>

<h1 align="center">webAsciiLens</h1>

<p align="center">
  <strong>Turning Pixels Into Colourful Characters.</strong>
</p>

<p align="center">
  webAsciiLens is a browser-based colourful ASCII image converter that transforms photographs into detailed ASCII artwork while preserving their original RGB colours.
</p>

<p align="center">
  <a href="https://aruack.github.io/webAsciiLens/">Live Demo</a> &middot;
  <a href="https://aruack.github.io/">aruack.github.io</a> &middot;
  <a href="https://github.com/Aruack/webAsciiLens">GitHub Repository</a> &middot;
  <a href="LICENSE">MIT License</a>
</p>

---

## Features

- **RGB Colour Preservation** — Extracts and applies each pixel's original RGB colour to its matching ASCII character.
- **Real-Time Conversion** — Adjust sliders and controls and watch the output update immediately with debounced, chunked Canvas rendering.
- **High-Resolution ASCII** — Presets for Low (`60`), Medium (`120`), High (`180`), and Ultra (`240`) columns, plus a custom slider from `24` to `300` columns.
- **Custom Character Sets** — Built-in Standard, Simple, Blocks, and Symbols ramps, or enter your own characters.
- **4 Colour Modes** — Original RGB, Grayscale, Neon (electric purple/cyan/pink triad), and Monochrome (with colour picker).
- **Full Image Controls** — Brightness, Contrast, Character Size, Character Density, Background (`Black`, `White`, `Transparent`), Invert Brightness, Preserve Aspect Ratio, and Smooth Rendering.
- **Instant Preview & Comparison** — Switch between `ASCII Artwork`, `Original Image`, and `Side-by-Side` comparison, with zoom and fullscreen preview.
- **Multiple Export Formats** — Export as **PNG** (1x, 2x, 3x with background options), **TXT**, **HTML** (colour-preserved with run-length grouping), or **Copy to Clipboard**.
- **Built-In Sample Images** — Test immediately with locally generated samples (`Neon Sunset`, `Emerald Forest`, `Cyber Prism`, `Studio Pop`).
- **100% Privacy Focused** — All processing happens locally inside your browser using the HTML5 Canvas API. Zero images are ever uploaded to any server.

## Technologies Used

- **HTML5** (Semantic markup & Canvas API)
- **CSS3** (Custom properties, CSS Grid, Flexbox, Glassmorphism, Responsive layout)
- **Vanilla JavaScript** (ES6+, modular client-side engine, chunked `requestAnimationFrame` rendering)
- **GitHub Pages** (Static hosting, zero build process)

## Screenshots

| Live Comparison Preview | RGB ASCII Studio Workspace |
| :---: | :---: |
| *Interactive draggable split preview converting a sunset landscape into true RGB ASCII art.* | *Upload, customize brightness/contrast/colour modes, compare side-by-side, and export as PNG, TXT, or HTML.* |

> Open the [live website](https://aruack.github.io/webAsciiLens/) to try the interactive preview and converter directly in your browser.

## Supported Image Formats

- `JPG` / `JPEG`
- `PNG`
- `WEBP`

## How to Use

1. **Upload** — Drag and drop your photograph into the converter zone, click **Browse Files**, or pick one of the built-in sample images.
2. **Pixel Analysis** — webAsciiLens loads the image onto an offscreen HTML5 Canvas, computes per-pixel luminance using `(0.299 × R) + (0.587 × G) + (0.114 × B)`, and applies your brightness/contrast adjustments.
3. **ASCII Conversion** — Pixels are mapped to characters from your selected ramp while preserving original RGB colours and accurate monospace aspect ratio.
4. **Download** — Export your finished artwork as high-resolution **PNG**, plain **TXT**, self-contained **HTML**, or copy directly to your clipboard.

## Project Structure

```text
webAsciiLens/
├── index.html
├── css/
│   └── style.css
├── js/
│   └── script.js
├── assets/
│   ├── logo.svg
│   └── favicon.svg
├── README.md
└── LICENSE
```

## Installation (Run Locally)

No build tools, Node.js, or backend required.

```bash
git clone https://github.com/Aruack/webAsciiLens.git
cd webAsciiLens
```

Open `index.html` directly in any modern browser (Chrome, Edge, Firefox, Safari).

## GitHub Pages Deployment

1. Upload all project files to the GitHub repository (`https://github.com/Aruack/webAsciiLens`).
2. Open repository **Settings**.
3. Navigate to **Pages**.
4. Select **Deploy from a branch**.
5. Select the `main` branch.
6. Select the `/ (root)` directory.
7. Save the configuration.

Your live site will be available at:
`https://aruack.github.io/webAsciiLens/`

## Privacy Information

> Your images stay on your device. All conversion happens directly in your browser.

webAsciiLens does not use any backend, database, analytics tracker, or external image-processing API. Temporary object URLs created for uploaded images are revoked automatically when images are replaced, removed, or when you leave the page.

## Developer

- **Author:** Aruack
- **Website:** [https://aruack.github.io/](https://aruack.github.io/)
- **GitHub:** [@Aruack](https://github.com/Aruack)
- **Repository:** [https://github.com/Aruack/webAsciiLens](https://github.com/Aruack/webAsciiLens)
- **Live Website:** [https://aruack.github.io/webAsciiLens/](https://aruack.github.io/webAsciiLens/)

## License

This project is licensed under the [MIT License](LICENSE).

---

© 2026 Aruack. All Rights Reserved.
