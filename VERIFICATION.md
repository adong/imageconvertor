# Verification — December 7, 2026

17 browser checks passed, 0 failed, using synthetic fixtures in the Codex in-app browser:

- PNG, JPEG, ordinary WebP, transparent WebP, HEIC, TIFF, GIF, BMP, SVG and AVIF converted to JPEG, with decoded output dimensions and JPEG byte signatures checked (10 checks).
- Transparent WebP composited onto a green background; decoded JPEG pixels checked.
- 50% resize and maximum-width cap produced expected dimensions.
- A 2,000-byte target was met, with reported dimensions checked against decoded output.
- Deliberately corrupt input was rejected.
- Bundled HEIC and TIFF fallback decoders each decoded a synthetic fixture.
- ZIP encoding/decoding preserved two JPEGs byte for byte.

Additional UI checks: sample image loading, original/JPEG preview switching, quality controls, output invalidation after settings change, batch conversion with one corrupt file, unique names for same-stem files, target-size conversion, mobile and wider layouts. A downloaded JPEG was independently identified by macOS sips as JPEG at 1244 × 829 pixels. The 10 KB target sample produced 9.9 KB. The ZIP button initiated a download; its final saved file was not inspected. ZIP contents were separately verified by the binary round-trip check.

The final single-file bundle loaded and converted the sample successfully over a loopback-only HTTP server, with no console errors observed. All assets, code and decoders are embedded. Network connections are disabled by its content security policy.

Direct file:// opening could not be tested because the browser automation tool prohibits file:// navigation. Test coverage uses representative fixtures, not every encoding variant, device or browser. Camera RAW and PSD remain outside guaranteed coverage. Metadata fidelity, HDR and full color management are not guaranteed.

To repeat the checks: serve this folder locally and open /tests/index.html. Tests contain generated fixtures only; no user photos.

## Automated CI

[GitHub CI run 48015023428](https://github.com/adong/imageconvertor/actions/runs/48015023428) passed on commit `28ed4e24d7f7f5e6008803a3f11296febeca758a` on December 7, 2026 (Pacific time). All 12 Playwright tests passed across Chromium, Firefox and WebKit. Each engine ran the 17-check compatibility harness, standalone-bundle conversion and JPEG download, WebP batch ZIP download with duplicate names and a corrupt file, and mobile-width checks. Downloaded ZIP entries were inspected by these CI tests.

The generated standalone file matched the committed bundle. Script hashes, local documentation links, release packaging and artifact upload passed. This verifies HTTP-based browser execution and downloaded output; direct file:// launching remains untested.
