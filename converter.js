/* ImageConvertor: local decoding, resizing and bounded JPEG encoding. */
'use strict';
window.ImageConverter = (() => {
  const MAX_PIXELS = 40000000;
  const checkDimensions = (w, h) => {
    if (!w || !h || w * h > MAX_PIXELS || w > 32767 || h > 32767) throw new Error('Image exceeds the 40 megapixel / 32,767 px limit. Resize it first.');
  };
  async function nativeDecode(blob) {
    if (typeof createImageBitmap === 'function') {
      try { return await createImageBitmap(blob); } catch (_) { /* Try the browser image decoder. */ }
    }
    const url = URL.createObjectURL(blob);
    try {
      const img = new Image(); img.src = url;
      await img.decode();
      return img;
    } finally { URL.revokeObjectURL(url); }
  }
  const jpeg = (canvas, quality) => new Promise((resolve, reject) => {
    canvas.toBlob(blob => blob && blob.type === 'image/jpeg' ? resolve(blob) : reject(new Error('The browser could not encode this image as JPEG.')), 'image/jpeg', quality);
  });
  const png = canvas => new Promise((resolve, reject) => canvas.toBlob(b => b ? resolve(b) : reject(new Error('Could not create preview.')), 'image/png'));
  async function decode(file) {
    if (file.size > 50 * 1024 * 1024) throw new Error('File exceeds 50 MB.');
    const head = new Uint8Array(await file.slice(0, 32).arrayBuffer());
    const tiff = (head[0] === 73 && head[1] === 73 && head[2] === 42) || (head[0] === 77 && head[1] === 77 && head[3] === 42);
    const brand = String.fromCharCode(...head);
    const heic = /\.(heic|heif)$/i.test(file.name) || /image\/hei[cf]/i.test(file.type) || /ftyp(?:heic|heix|hevc|hevx|mif1|msf1)/.test(brand);
    let image;
    // Some drag-and-drop sources omit the MIME type required by SVG decoders.
    const nativeBlob = /\.svg$/i.test(file.name) && file.type !== 'image/svg+xml' ? new Blob([file], {type: 'image/svg+xml'}) : file;
    try { image = await nativeDecode(nativeBlob); }
    catch (_) {
      if (tiff) {
        const buffer = await file.arrayBuffer();
        const pages = UTIF.decode(buffer), page = pages[0];
        if (!page) throw new Error('This TIFF contains no readable pages.');
        checkDimensions(page.t256?.[0], page.t257?.[0]);
        UTIF.decodeImage(buffer, page);
        const canvas = document.createElement('canvas'); canvas.width = page.width; canvas.height = page.height;
        canvas.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(UTIF.toRGBA8(page)), page.width, page.height), 0, 0);
        image = canvas;
      } else if (heic) {
        try {
          const decoded = await heic2any({ blob: file, toType: 'image/png' });
          image = await nativeDecode(Array.isArray(decoded) ? decoded[0] : decoded);
        } catch (_) { throw new Error('This HEIC variant could not be decoded. Try exporting it as PNG or JPEG from Photos.'); }
      } else { throw new Error('Unsupported or damaged image. Try PNG, HEIC, TIFF, WebP, JPG, GIF, BMP, SVG or AVIF.'); }
    }
    const width = image.naturalWidth || image.width, height = image.naturalHeight || image.height;
    try { checkDimensions(width, height); } catch (e) { image.close?.(); throw e; }
    return { image, width, height };
  }
  function draw(source, width, height, background) {
    const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas is unavailable. Try a different browser.');
    ctx.fillStyle = background; ctx.fillRect(0, 0, width, height);
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(source.image, 0, 0, width, height);
    return canvas;
  }
  async function thumbnail(source) {
    const ratio = Math.min(1, 1000 / Math.max(source.width, source.height));
    const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(source.width * ratio)); c.height = Math.max(1, Math.round(source.height * ratio));
    c.getContext('2d').drawImage(source.image, 0, 0, c.width, c.height);
    return png(c);
  }
  async function convert(source, options) {
    const {quality, scale, maxWidth, target, background} = options;
    if (!(quality >= 1 && quality <= 100 && scale >= 1 && scale <= 100 && maxWidth >= 0 && target >= 0)) throw new Error('Please check the conversion settings.');
    const ratio = Math.min(scale / 100, maxWidth ? maxWidth / source.width : 1, 1);
    let width = Math.max(1, Math.round(source.width * ratio)), height = Math.max(1, Math.round(source.height * ratio));
    const ceiling = quality / 100, floor = Math.min(ceiling, .1);
    let output, actualQuality = ceiling;
    // Keep the largest dimensions that fit at the configured quality or lower.
    for (let pass = 0; pass < 30; pass++) {
      const canvas = draw(source, width, height, background);
      try {
        output = await jpeg(canvas, ceiling); actualQuality = ceiling;
        if (!target || output.size <= target) break;
        const lowBlob = await jpeg(canvas, floor);
        if (lowBlob.size <= target) {
          let lo = floor, hi = ceiling; output = lowBlob; actualQuality = floor;
          for (let i = 0; i < 8; i++) {
            const mid = (lo + hi) / 2, trial = await jpeg(canvas, mid);
            if (trial.size <= target) { lo = mid; output = trial; actualQuality = mid; } else hi = mid;
          }
          break;
        }
        output = lowBlob; actualQuality = floor;
        if (width === 1 && height === 1) break;
        const shrink = Math.min(.85, Math.max(.1, Math.sqrt(target / lowBlob.size) * .9));
        width = Math.max(1, Math.floor(width * shrink)); height = Math.max(1, Math.floor(height * shrink));
      } finally { canvas.width = canvas.height = 1; }
    }
    return { blob: output, width, height, quality: Math.round(actualQuality * 100), targetMet: !target || output.size <= target };
  }
  return { decode, convert, thumbnail };
})();
