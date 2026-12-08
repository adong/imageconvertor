# Contributing

Runtime files are plain HTML, CSS and JavaScript. Users do not need Node or Python. Node 22+ and Python 3 are used for development and release checks.

Run `npm ci`, `npx playwright install --with-deps chromium firefox webkit`, `python3 build.py`, `npm run check`, and `npm test`. Tests run through a loopback server with synthetic images. Keep representative format tests and clear unsupported-file errors. Preserve local-only conversion and never add analytics or remote image uploads.

After source changes, regenerate and commit ImageConvertor.html. Keep dependency versions and package-lock.json pinned; bundled runtime dependencies and their licenses live in vendor/.

For a release, update package.json and CHANGELOG.md, pass CI, commit and push, then push the matching vX.Y.Z tag. The workflow tests, packages, checksums and publishes all assets through a draft release. Published assets are immutable; fixes need a new version.
