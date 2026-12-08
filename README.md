# ImageConvertor

An image-to-JPEG converter that processes your pictures locally. Use the hosted app or download it for offline use.

![ImageConvertor](docs/screenshots/overview.jpg)

**[Open ImageConvertor online](https://adong.github.io/imageconvertor/)** — image conversion stays in your browser; pictures are not uploaded.

Download the HTML or offline ZIP from [GitHub Releases](https://github.com/adong/imageconvertor/releases). Release assets include SHA-256 checksums.

Open **ImageConvertor.html** in your browser. This is the complete app in one file; it needs no installation, account, internet connection or server. Keep this file wherever you like. All images are processed in browser memory. Your original files are never changed.

1. Choose or drop one or more images.
2. Set JPEG quality (1–100%). This controls compression quality, not a promised percentage of bytes saved.
3. Set resize percentage and optionally a maximum width. Images keep their proportions and are never enlarged.
4. Optionally set a target in KB (1 KB = 1,000 bytes). The app reduces quality first, then dimensions. Review the result before saving.
5. Choose the background for transparent areas.
6. Convert, compare the original and JPEG previews, then save individual JPEGs or download the batch as a ZIP.

![JPEG conversion and preview](docs/screenshots/conversion.jpg)

These are actual app screenshots using its generated sample image.

## Format coverage

- PNG, JPEG/JPG, WebP (including transparency), GIF, BMP and SVG: browser decoding.
- HEIC/HEIF: browser decoding where available, plus a bundled heic2any fallback.
- TIFF/TIF: browser decoding where available, plus a bundled UTIF fallback.
- AVIF and other browser-readable image formats: available when your browser can decode them.

The app exports one still image, not an animation or a multi-page document. Unsupported encodings, damaged files, camera RAW and PSD are not guaranteed. Some HEIC variants may not work. Individual failures are reported without discarding successful conversions. No finite decoder set supports literally every image format and variant.

JPEG cannot preserve transparency. Metadata such as EXIF/GPS is not copied. Color profiles and HDR may change during decoding and re-encoding. Tiny or already well-compressed inputs can become larger as JPEG; actual sizes are displayed honestly.

Limits: 30 files, 100 MB total input, 50 MB per file, 40 megapixels and 32,767 pixels per decoded dimension. Limits reduce memory use; decoding exceptionally large input may still stress a browser before dimensions are available.

## Development

The editable source is `index.html`, `style.css`, `converter.js`, `app.js`, and `vendor/`. No build tools or npm install are needed. The standalone `ImageConvertor.html` embeds the same code and dependencies. When changing source, regenerate the standalone file with `python3 build.py`.

Optional local preview: `python3 -m http.server 18341 --bind 127.0.0.1` from this folder, then visit `http://127.0.0.1:18341/`. This server only serves the app; conversions still happen in your browser.

Dependencies are bundled locally: heic2any 0.0.4 (MIT), UTIF 3.1.0 (MIT), pako 1.0.11 (MIT/Zlib), and fflate 0.8.2 (MIT). License files are included in `vendor/`. Upstream sources: https://www.npmjs.com/package/heic2any, https://www.npmjs.com/package/utif, https://www.npmjs.com/package/pako, https://www.npmjs.com/package/fflate.

Browser JPEG encoding documentation: https://developer.mozilla.org/en-US/docs/Web/API/HTMLCanvasElement/toBlob

## Tests and automatic releases

Pushes to main and pull requests run build integrity checks and browser tests in Chromium, Firefox and WebKit. Each browser runs the 17-check format harness plus UI, download and mobile-layout tests. See [verification notes](VERIFICATION.md) for completed results and limits.

To publish a version, update `package.json` and [CHANGELOG.md](CHANGELOG.md), regenerate `ImageConvertor.html`, commit and push, then push a matching `vX.Y.Z` tag. The workflow tests and packages the HTML and offline ZIP, creates SHA256SUMS.txt, uploads all assets to a draft release and publishes only when those steps succeed. Existing published assets are never replaced.

Run `shasum -a 256 -c SHA256SUMS.txt` beside the downloaded HTML and ZIP to verify them. See [CONTRIBUTING.md](CONTRIBUTING.md) for developer commands.

GitHub Pages deploys the tested standalone app after successful main-branch CI. Pull requests and version tags do not deploy the site. Downloaded HTML remains available for offline use.
