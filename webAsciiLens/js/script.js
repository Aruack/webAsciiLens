/**
 * webAsciiLens — Browser-Based Colourful ASCII Image Converter
 * Turning Pixels Into Colourful Characters.
 * Developer: Aruack
 * Repository: https://github.com/Aruack/webAsciiLens
 *
 * 100% client-side processing via HTML5 Canvas API. Zero external uploads.
 */

'use strict';

(() => {
  /* ========================================================================
     Constants & Default Configuration
     ======================================================================== */

  const CHAR_SETS = Object.freeze({
    standard: '@#W$9876543210?!abc;:+=-,._ ',
    simple: '@%#*+=-:. ',
    blocks: '█▓▒░ ',
    symbols: '◆◇■□●○▲△▽ ',
  });

  const ALLOWED_MIME_TYPES = new Set([
    'image/jpeg',
    'image/jpg',
    'image/png',
    'image/webp',
  ]);

  const ALLOWED_EXTENSIONS = new Set(['jpg', 'jpeg', 'png', 'webp']);

  const FONT_FAMILY = "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";

  const DEFAULT_SETTINGS = Object.freeze({
    resolution: 120,
    charsetKey: 'standard',
    customCharset: '@#%*=+-:. ',
    charSize: 10,
    brightness: 0,
    contrast: 10,
    density: 100,
    colorMode: 'rgb',
    monoColor: '#22D3EE',
    bgMode: 'black',
    invertBrightness: false,
    preserveAspect: true,
    smoothRendering: true,
  });

  const COLOR_MODE_LABELS = Object.freeze({
    rgb: 'Original RGB',
    grayscale: 'Grayscale',
    neon: 'Neon',
    monochrome: 'Monochrome',
  });

  /* ========================================================================
     Application State
     ======================================================================== */

  const state = {
    settings: { ...DEFAULT_SETTINGS },
    image: null, // HTMLImageElement of active uploaded/sample image
    imageUrl: null, // Object URL to revoke on replace/remove
    imageName: 'artwork',
    imageSizeBytes: 0,
    isSample: false,
    activeSampleKey: null,

    viewMode: 'ascii', // 'ascii' | 'original' | 'split'
    outputZoom: 'fit', // 'fit' or numeric multiplier (0.25 - 3.0)
    origZoom: 1,

    asciiResult: null, // Cached conversion result for fast zoom & exports
    renderToken: 0, // Incremented on each conversion to cancel stale frames
    debounceTimer: null,
  };

  /* ========================================================================
     DOM Element References
     ======================================================================== */

  const dom = {
    header: document.getElementById('site-header'),
    hamburger: document.getElementById('hamburger-btn'),
    navLinks: document.getElementById('nav-links'),
    navLinkItems: Array.from(document.querySelectorAll('.nav-links .nav-link')),

    // Hero
    heroBgCanvas: document.getElementById('hero-bg-canvas'),
    heroCompareStage: document.getElementById('hero-compare-stage'),
    heroOriginalCanvas: document.getElementById('hero-original-canvas'),
    heroAsciiCanvas: document.getElementById('hero-ascii-canvas'),
    heroOriginalClip: document.getElementById('hero-original-clip'),
    heroCompareHandle: document.getElementById('hero-compare-handle'),

    // Upload
    dropZone: document.getElementById('drop-zone'),
    fileInput: document.getElementById('file-input'),
    browseBtn: document.getElementById('browse-btn'),
    uploadError: document.getElementById('upload-error'),
    uploadErrorText: document.getElementById('upload-error-text'),
    sampleBtns: Array.from(document.querySelectorAll('.pill-btn[data-sample]')),
    fileStatusRow: document.getElementById('file-status-row'),
    uploadStatusChip: document.getElementById('upload-status-chip'),
    fileNameChip: document.getElementById('file-name-chip'),
    fileDimChip: document.getElementById('file-dim-chip'),
    fileSizeChip: document.getElementById('file-size-chip'),
    replaceImgBtn: document.getElementById('replace-img-btn'),
    removeImgBtn: document.getElementById('remove-img-btn'),
    topResetBtn: document.getElementById('top-reset-btn'),

    // Original Preview
    origPreviewViewport: document.getElementById('orig-preview-viewport'),
    origEmpty: document.getElementById('orig-empty'),
    origPreviewImg: document.getElementById('original-preview-img'),
    origMetaDim: document.getElementById('orig-meta-dim'),
    origMetaSize: document.getElementById('orig-meta-size'),
    origZoomIn: document.getElementById('orig-zoom-in'),
    origZoomOut: document.getElementById('orig-zoom-out'),
    origZoomVal: document.getElementById('orig-zoom-val'),
    origRemoveBtn: document.getElementById('orig-remove-btn'),

    // Controls
    resetSettingsBtn: document.getElementById('reset-settings-btn'),
    resolutionSlider: document.getElementById('resolution-slider'),
    resolutionVal: document.getElementById('resolution-val'),
    resPresetBtns: Array.from(document.querySelectorAll('.seg-btn[data-res]')),
    charsetSelect: document.getElementById('charset-select'),
    charsetCountVal: document.getElementById('charset-count-val'),
    customCharsetWrap: document.getElementById('custom-charset-wrap'),
    customCharsetInput: document.getElementById('custom-charset-input'),
    charsizeSlider: document.getElementById('charsize-slider'),
    charsizeVal: document.getElementById('charsize-val'),
    brightnessSlider: document.getElementById('brightness-slider'),
    brightnessVal: document.getElementById('brightness-val'),
    contrastSlider: document.getElementById('contrast-slider'),
    contrastVal: document.getElementById('contrast-val'),
    densitySlider: document.getElementById('density-slider'),
    densityVal: document.getElementById('density-val'),
    colorModeBtns: Array.from(document.querySelectorAll('.seg-btn[data-colormode]')),
    monoPickerWrap: document.getElementById('mono-picker-wrap'),
    monoColorInput: document.getElementById('mono-color-input'),
    monoColorHex: document.getElementById('mono-color-hex'),
    bgBtns: Array.from(document.querySelectorAll('.seg-btn[data-bg]')),
    invertToggle: document.getElementById('invert-toggle'),
    aspectToggle: document.getElementById('aspect-toggle'),
    smoothToggle: document.getElementById('smooth-toggle'),

    // Output
    outputPanel: document.getElementById('output-panel'),
    viewTabs: Array.from(document.querySelectorAll('.view-tab[data-view]')),
    outZoomOut: document.getElementById('out-zoom-out'),
    outZoomIn: document.getElementById('out-zoom-in'),
    outZoomFit: document.getElementById('out-zoom-fit'),
    outZoomVal: document.getElementById('out-zoom-val'),
    regenerateBtn: document.getElementById('regenerate-btn'),
    fullscreenBtn: document.getElementById('fullscreen-btn'),
    progressWrap: document.getElementById('progress-wrap'),
    progressBarFill: document.getElementById('progress-bar-fill'),
    progressText: document.getElementById('progress-text'),
    outputStage: document.getElementById('output-stage'),
    outputEmpty: document.getElementById('output-empty'),
    stageAscii: document.getElementById('stage-ascii'),
    stageOriginal: document.getElementById('stage-original'),
    stageSplit: document.getElementById('stage-split'),
    asciiOutputCanvas: document.getElementById('ascii-output-canvas'),
    stageOriginalImg: document.getElementById('stage-original-img'),
    splitOriginalImg: document.getElementById('split-original-img'),
    splitAsciiCanvas: document.getElementById('split-ascii-canvas'),

    // Telemetry
    statGrid: document.getElementById('stat-grid'),
    statChars: document.getElementById('stat-chars'),
    statCanvas: document.getElementById('stat-canvas'),
    statTime: document.getElementById('stat-time'),
    statMode: document.getElementById('stat-mode'),

    // Exports
    exportScaleSelect: document.getElementById('export-scale-select'),
    exportBgSelect: document.getElementById('export-bg-select'),
    downloadPngBtn: document.getElementById('download-png-btn'),
    downloadTxtBtn: document.getElementById('download-txt-btn'),
    downloadHtmlBtn: document.getElementById('download-html-btn'),
    copyAsciiBtn: document.getElementById('copy-ascii-btn'),

    // Toast
    toastContainer: document.getElementById('toast-container'),
  };

  /* ========================================================================
     Utility Helpers
     ======================================================================== */

  function clampByte(value) {
    return value < 0 ? 0 : value > 255 ? 255 : Math.round(value);
  }

  function formatFileSize(bytes) {
    if (!bytes || bytes <= 0) return 'Generated';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  function getBaseFileName(name) {
    return (name || 'webasciilens')
      .replace(/\.[^/.]+$/, '')
      .replace(/[^a-zA-Z0-9_-]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'webasciilens';
  }

  function escapeHtml(text) {
    return String(text)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function hexToRgb(hex) {
    const clean = hex.replace('#', '');
    if (clean.length !== 6) return { r: 34, g: 211, b: 238 };
    return {
      r: parseInt(clean.slice(0, 2), 16),
      g: parseInt(clean.slice(2, 4), 16),
      b: parseInt(clean.slice(4, 6), 16),
    };
  }

  function rgbToHsl(r, g, b) {
    const rn = r / 255;
    const gn = g / 255;
    const bn = b / 255;
    const max = Math.max(rn, gn, bn);
    const min = Math.min(rn, gn, bn);
    let h = 0;
    let s = 0;
    const l = (max + min) / 2;

    if (max !== min) {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      switch (max) {
        case rn: h = (gn - bn) / d + (gn < bn ? 6 : 0); break;
        case gn: h = (bn - rn) / d + 2; break;
        default: h = (rn - gn) / d + 4; break;
      }
      h /= 6;
    }
    return { h, s, l };
  }

  function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.setAttribute('role', 'status');

    const icon = document.createElement('span');
    icon.textContent = type === 'success' ? '✓' : type === 'error' ? '!' : '●';
    icon.style.fontWeight = '700';
    icon.style.color = type === 'success' ? '#34D399' : type === 'error' ? '#FB7185' : '#22D3EE';

    const label = document.createElement('span');
    label.textContent = message;

    toast.appendChild(icon);
    toast.appendChild(label);
    dom.toastContainer.appendChild(toast);

    window.setTimeout(() => {
      toast.classList.add('fade-out');
      window.setTimeout(() => toast.remove(), 260);
    }, 2900);
  }

  function showUploadError(message) {
    dom.uploadErrorText.textContent = message;
    dom.uploadError.hidden = false;
    showToast(message, 'error');
  }

  function clearUploadError() {
    dom.uploadError.hidden = true;
    dom.uploadErrorText.textContent = '';
  }

  function getBgHex(bgMode) {
    if (bgMode === 'white') return '#FFFFFF';
    if (bgMode === 'transparent') return null;
    return '#05070D';
  }

  /* ========================================================================
     Character Ramp Builder (with Density Sampling)
     ======================================================================== */

  function getRawCharset(settings) {
    if (settings.charsetKey === 'custom') {
      const custom = (settings.customCharset || '').length >= 2
        ? settings.customCharset
        : DEFAULT_SETTINGS.customCharset;
      return custom;
    }
    return CHAR_SETS[settings.charsetKey] || CHAR_SETS.standard;
  }

  function buildActiveRamp(settings) {
    const raw = getRawCharset(settings);
    const chars = Array.from(raw); // Proper Unicode surrogate/block support
    if (chars.length <= 2 || settings.density >= 100) {
      return { ramp: chars, rawLength: chars.length };
    }

    const ratio = Math.max(0.15, Math.min(1, settings.density / 100));
    const targetCount = Math.max(2, Math.round(chars.length * ratio));
    const sampled = [];

    for (let i = 0; i < targetCount; i++) {
      const idx = Math.round((i / (targetCount - 1)) * (chars.length - 1));
      sampled.push(chars[idx]);
    }
    return { ramp: sampled, rawLength: chars.length };
  }

  function updateCharsetBadge() {
    const { ramp, rawLength } = buildActiveRamp(state.settings);
    dom.charsetCountVal.textContent = ramp.length === rawLength
      ? `${rawLength} chars`
      : `${ramp.length}/${rawLength} chars`;
  }

  /* ========================================================================
     Procedural Sample Artwork Generator (Zero External URLs / Offline Safe)
     ======================================================================== */

  function drawSampleArtwork(sampleKey, width = 640, height = 440) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');

    if (sampleKey === 'sunset') {
      // Sky gradient (blue -> violet -> coral pink -> amber)
      const sky = ctx.createLinearGradient(0, 0, 0, height * 0.68);
      sky.addColorStop(0, '#0E2468');
      sky.addColorStop(0.32, '#2B59C3');
      sky.addColorStop(0.62, '#A842B8');
      sky.addColorStop(0.86, '#F25C69');
      sky.addColorStop(1, '#FFD166');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, width, height);

      // Soft clouds
      const drawCloud = (cx, cy, rw, rh, color) => {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.ellipse(cx, cy, rw, rh, 0, 0, Math.PI * 2);
        ctx.ellipse(cx - rw * 0.48, cy + rh * 0.16, rw * 0.62, rh * 0.72, 0, 0, Math.PI * 2);
        ctx.ellipse(cx + rw * 0.5, cy + rh * 0.2, rw * 0.55, rh * 0.65, 0, 0, Math.PI * 2);
        ctx.fill();
      };
      drawCloud(width * 0.22, height * 0.2, 68, 20, 'rgba(255, 224, 240, 0.36)');
      drawCloud(width * 0.78, height * 0.26, 76, 18, 'rgba(255, 210, 170, 0.34)');
      drawCloud(width * 0.52, height * 0.14, 54, 14, 'rgba(190, 230, 255, 0.28)');

      // Glowing Sun
      const sunX = width * 0.5;
      const sunY = height * 0.53;
      const sunR = Math.min(width, height) * 0.19;
      const sunGlow = ctx.createRadialGradient(sunX, sunY, sunR * 0.3, sunX, sunY, sunR * 2.2);
      sunGlow.addColorStop(0, 'rgba(255, 246, 190, 0.95)');
      sunGlow.addColorStop(0.4, 'rgba(255, 162, 74, 0.52)');
      sunGlow.addColorStop(1, 'rgba(236, 72, 153, 0)');
      ctx.fillStyle = sunGlow;
      ctx.beginPath();
      ctx.arc(sunX, sunY, sunR * 2.2, 0, Math.PI * 2);
      ctx.fill();

      const sunGrad = ctx.createLinearGradient(0, sunY - sunR, 0, sunY + sunR);
      sunGrad.addColorStop(0, '#FFF8CC');
      sunGrad.addColorStop(0.55, '#FFB703');
      sunGrad.addColorStop(1, '#FB5607');
      ctx.fillStyle = sunGrad;
      ctx.beginPath();
      ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2);
      ctx.fill();

      // Distant Mountain Range
      ctx.fillStyle = '#3C1D63';
      ctx.beginPath();
      ctx.moveTo(0, height * 0.65);
      ctx.lineTo(width * 0.14, height * 0.44);
      ctx.lineTo(width * 0.29, height * 0.57);
      ctx.lineTo(width * 0.43, height * 0.48);
      ctx.lineTo(width * 0.58, height * 0.6);
      ctx.lineTo(width * 0.74, height * 0.41);
      ctx.lineTo(width * 0.89, height * 0.53);
      ctx.lineTo(width, height * 0.45);
      ctx.lineTo(width, height * 0.68);
      ctx.lineTo(0, height * 0.68);
      ctx.closePath();
      ctx.fill();

      // Foreground Mountain Ridge
      const ridgeGrad = ctx.createLinearGradient(0, height * 0.52, 0, height * 0.7);
      ridgeGrad.addColorStop(0, '#241447');
      ridgeGrad.addColorStop(1, '#0D1B3E');
      ctx.fillStyle = ridgeGrad;
      ctx.beginPath();
      ctx.moveTo(0, height * 0.68);
      ctx.lineTo(width * 0.18, height * 0.54);
      ctx.lineTo(width * 0.36, height * 0.64);
      ctx.lineTo(width * 0.52, height * 0.59);
      ctx.lineTo(width * 0.68, height * 0.65);
      ctx.lineTo(width * 0.86, height * 0.51);
      ctx.lineTo(width, height * 0.61);
      ctx.lineTo(width, height * 0.69);
      ctx.lineTo(0, height * 0.69);
      ctx.closePath();
      ctx.fill();

      // Ocean Water
      const waterGrad = ctx.createLinearGradient(0, height * 0.67, 0, height);
      waterGrad.addColorStop(0, '#1B498B');
      waterGrad.addColorStop(0.42, '#0A7499');
      waterGrad.addColorStop(1, '#04223B');
      ctx.fillStyle = waterGrad;
      ctx.fillRect(0, height * 0.67, width, height * 0.33);

      // Sun Shimmer on Ocean
      for (let i = 0; i < 24; i++) {
        const y = height * 0.685 + i * ((height * 0.29) / 24);
        const w = (sunR * 1.45) * (1 - i / 30) + Math.sin(i * 1.7) * 28;
        ctx.fillStyle = i % 2 === 0
          ? `rgba(255, 224, 115, ${0.82 - i * 0.025})`
          : `rgba(255, 110, 145, ${0.6 - i * 0.02})`;
        ctx.fillRect(sunX - w / 2 + Math.cos(i * 2.1) * 14, y, w, 4.5);
      }

      // Stylized Cyan Stars in upper sky
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      const starSeeds = [
        [0.08, 0.09], [0.16, 0.14], [0.27, 0.07], [0.41, 0.11],
        [0.64, 0.08], [0.73, 0.15], [0.85, 0.09], [0.92, 0.18],
      ];
      starSeeds.forEach(([sx, sy], idx) => {
        ctx.beginPath();
        ctx.arc(width * sx, height * sy, idx % 2 === 0 ? 2.6 : 1.7, 0, Math.PI * 2);
        ctx.fill();
      });
    } else if (sampleKey === 'forest') {
      // Crisp sky
      const sky = ctx.createLinearGradient(0, 0, 0, height * 0.62);
      sky.addColorStop(0, '#0C63B8');
      sky.addColorStop(0.55, '#4CC9F0');
      sky.addColorStop(1, '#D8F3FF');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, width, height);

      // Warm sun orb
      const sunGrad = ctx.createRadialGradient(width * 0.72, height * 0.24, 14, width * 0.72, height * 0.24, 110);
      sunGrad.addColorStop(0, '#FFFBEB');
      sunGrad.addColorStop(0.35, '#FDE047');
      sunGrad.addColorStop(1, 'rgba(253, 224, 71, 0)');
      ctx.fillStyle = sunGrad;
      ctx.beginPath();
      ctx.arc(width * 0.72, height * 0.24, 110, 0, Math.PI * 2);
      ctx.fill();

      // Distant snowy peaks
      ctx.fillStyle = '#5B8FB9';
      ctx.beginPath();
      ctx.moveTo(0, height * 0.64);
      ctx.lineTo(width * 0.22, height * 0.34);
      ctx.lineTo(width * 0.44, height * 0.56);
      ctx.lineTo(width * 0.64, height * 0.38);
      ctx.lineTo(width * 0.88, height * 0.52);
      ctx.lineTo(width, height * 0.42);
      ctx.lineTo(width, height * 0.68);
      ctx.lineTo(0, height * 0.68);
      ctx.closePath();
      ctx.fill();

      // Turquoise lake
      const lake = ctx.createLinearGradient(0, height * 0.62, 0, height);
      lake.addColorStop(0, '#14B8A6');
      lake.addColorStop(0.55, '#0F766E');
      lake.addColorStop(1, '#083344');
      ctx.fillStyle = lake;
      ctx.fillRect(0, height * 0.62, width, height * 0.38);

      // Rolling green hills
      ctx.fillStyle = '#16A34A';
      ctx.beginPath();
      ctx.ellipse(width * 0.22, height * 0.68, width * 0.38, height * 0.14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#15803D';
      ctx.beginPath();
      ctx.ellipse(width * 0.82, height * 0.7, width * 0.35, height * 0.15, 0, 0, Math.PI * 2);
      ctx.fill();

      // Pine trees with sunlit emerald edges
      const drawPine = (x, baseY, treeH, color) => {
        ctx.fillStyle = '#5C3A21';
        ctx.fillRect(x - 4, baseY - 12, 8, 16);
        ctx.fillStyle = color;
        for (let tier = 0; tier < 3; tier++) {
          const topY = baseY - treeH + tier * (treeH * 0.22);
          const halfW = (treeH * 0.28) * (1 + tier * 0.26);
          ctx.beginPath();
          ctx.moveTo(x, topY);
          ctx.lineTo(x - halfW, topY + treeH * 0.4);
          ctx.lineTo(x + halfW, topY + treeH * 0.4);
          ctx.closePath();
          ctx.fill();
        }
      };

      const trees = [
        [0.06, 0.74, 128, '#0F5132'],
        [0.14, 0.77, 154, '#198754'],
        [0.24, 0.73, 118, '#22C55E'],
        [0.33, 0.76, 136, '#14532D'],
        [0.68, 0.75, 130, '#166534'],
        [0.77, 0.78, 162, '#22C55E'],
        [0.86, 0.76, 144, '#15803D'],
        [0.94, 0.79, 122, '#0B3D24'],
      ];
      trees.forEach(([tx, ty, th, col]) => drawPine(width * tx, height * ty, th, col));

      // Autumn red accents & foreground wildflowers
      const flowers = ['#EF4444', '#F97316', '#FACC15', '#EC4899'];
      for (let i = 0; i < 24; i++) {
        ctx.fillStyle = flowers[i % flowers.length];
        ctx.beginPath();
        ctx.arc(width * (0.04 + (i * 0.041) % 0.92), height * (0.86 + Math.sin(i * 3) * 0.07), 5 + (i % 3) * 2, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (sampleKey === 'prism') {
      ctx.fillStyle = '#070913';
      ctx.fillRect(0, 0, width, height);

      // Diagonal spectrum rays out of prism
      const spectrum = ['#FF2E63', '#FF8E3C', '#FFD93D', '#38E54D', '#00D2FF', '#A855F7'];
      const px = width * 0.5;
      const py = height * 0.48;
      spectrum.forEach((col, i) => {
        ctx.fillStyle = col;
        ctx.globalAlpha = 0.88;
        ctx.beginPath();
        ctx.moveTo(px + 20, py - 24 + i * 10);
        ctx.lineTo(width, height * 0.14 + i * (height * 0.135));
        ctx.lineTo(width, height * 0.24 + i * (height * 0.135));
        ctx.lineTo(px + 30, py - 6 + i * 10);
        ctx.closePath();
        ctx.fill();
      });
      ctx.globalAlpha = 1;

      // Incoming crisp white beam
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 18;
      ctx.beginPath();
      ctx.moveTo(0, height * 0.62);
      ctx.lineTo(px - 36, py + 4);
      ctx.stroke();

      // Ambient glow behind prism
      const pGlow = ctx.createRadialGradient(px, py, 16, px, py, 175);
      pGlow.addColorStop(0, 'rgba(34, 211, 238, 0.48)');
      pGlow.addColorStop(0.5, 'rgba(168, 85, 247, 0.24)');
      pGlow.addColorStop(1, 'rgba(8, 11, 20, 0)');
      ctx.fillStyle = pGlow;
      ctx.beginPath();
      ctx.arc(px, py, 175, 0, Math.PI * 2);
      ctx.fill();

      // Triangle prism body
      const triGrad = ctx.createLinearGradient(px - 95, py + 85, px + 95, py - 105);
      triGrad.addColorStop(0, '#1E293B');
      triGrad.addColorStop(0.5, '#67E8F9');
      triGrad.addColorStop(1, '#E879F9');
      ctx.fillStyle = triGrad;
      ctx.beginPath();
      ctx.moveTo(px, height * 0.17);
      ctx.lineTo(px - 125, height * 0.78);
      ctx.lineTo(px + 125, height * 0.78);
      ctx.closePath();
      ctx.fill();

      // Inner crystal facet
      ctx.fillStyle = 'rgba(8, 11, 20, 0.55)';
      ctx.beginPath();
      ctx.moveTo(px, height * 0.26);
      ctx.lineTo(px - 88, height * 0.73);
      ctx.lineTo(px + 88, height * 0.73);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(px, height * 0.17);
      ctx.lineTo(px - 125, height * 0.78);
      ctx.lineTo(px + 125, height * 0.78);
      ctx.closePath();
      ctx.stroke();
    } else {
      // 'portrait' — Studio Pop showcasing Blue Sky, Green Foliage, Red Clothing & Natural Skin Tones
      const bg = ctx.createLinearGradient(0, 0, width, height);
      bg.addColorStop(0, '#1D74F5');
      bg.addColorStop(0.5, '#38BDF8');
      bg.addColorStop(1, '#0EA5E9');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);

      // Green trees / botanical backdrop on left & right
      ctx.fillStyle = '#16A34A';
      ctx.beginPath();
      ctx.arc(width * 0.12, height * 0.62, 115, 0, Math.PI * 2);
      ctx.arc(width * 0.88, height * 0.58, 128, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#22C55E';
      ctx.beginPath();
      ctx.arc(width * 0.08, height * 0.45, 76, 0, Math.PI * 2);
      ctx.arc(width * 0.92, height * 0.42, 82, 0, Math.PI * 2);
      ctx.fill();

      // Sun halo behind subject
      ctx.fillStyle = 'rgba(255, 237, 150, 0.35)';
      ctx.beginPath();
      ctx.arc(width * 0.5, height * 0.38, 148, 0, Math.PI * 2);
      ctx.fill();

      // Red jacket / shoulders
      const jacket = ctx.createLinearGradient(width * 0.3, height * 0.6, width * 0.7, height);
      jacket.addColorStop(0, '#EF4444');
      jacket.addColorStop(0.6, '#DC2626');
      jacket.addColorStop(1, '#991B1B');
      ctx.fillStyle = jacket;
      ctx.beginPath();
      ctx.moveTo(width * 0.24, height);
      ctx.quadraticCurveTo(width * 0.26, height * 0.66, width * 0.44, height * 0.64);
      ctx.lineTo(width * 0.56, height * 0.64);
      ctx.quadraticCurveTo(width * 0.74, height * 0.66, width * 0.76, height);
      ctx.closePath();
      ctx.fill();

      // White inner shirt collar
      ctx.fillStyle = '#F8FAFC';
      ctx.beginPath();
      ctx.moveTo(width * 0.44, height * 0.64);
      ctx.lineTo(width * 0.5, height * 0.8);
      ctx.lineTo(width * 0.56, height * 0.64);
      ctx.closePath();
      ctx.fill();

      // Neck (natural warm skin tone)
      ctx.fillStyle = '#E0A37E';
      ctx.fillRect(width * 0.455, height * 0.54, width * 0.09, height * 0.13);

      // Head (warm skin gradient)
      const skin = ctx.createRadialGradient(width * 0.48, height * 0.38, 12, width * 0.5, height * 0.41, 88);
      skin.addColorStop(0, '#F5C6A5');
      skin.addColorStop(0.75, '#E4A882');
      skin.addColorStop(1, '#C98A63');
      ctx.fillStyle = skin;
      ctx.beginPath();
      ctx.ellipse(width * 0.5, height * 0.41, 66, 82, 0, 0, Math.PI * 2);
      ctx.fill();

      // Hair
      ctx.fillStyle = '#1E1B2E';
      ctx.beginPath();
      ctx.ellipse(width * 0.5, height * 0.31, 70, 50, 0, Math.PI, 0);
      ctx.quadraticCurveTo(width * 0.58, height * 0.34, width * 0.565, height * 0.44);
      ctx.lineTo(width * 0.55, height * 0.32);
      ctx.quadraticCurveTo(width * 0.48, height * 0.25, width * 0.44, height * 0.34);
      ctx.lineTo(width * 0.435, height * 0.44);
      ctx.quadraticCurveTo(width * 0.415, height * 0.35, width * 0.39, height * 0.32);
      ctx.closePath();
      ctx.fill();

      // Stylish cyan/purple sunglasses
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.roundRect(width * 0.415, height * 0.365, width * 0.072, height * 0.068, 12);
      ctx.roundRect(width * 0.513, height * 0.365, width * 0.072, height * 0.068, 12);
      ctx.fill();
      ctx.fillRect(width * 0.483, height * 0.388, width * 0.034, 6);

      // Lens reflections
      ctx.fillStyle = 'rgba(34, 211, 238, 0.72)';
      ctx.beginPath();
      ctx.roundRect(width * 0.425, height * 0.376, width * 0.024, height * 0.044, 6);
      ctx.roundRect(width * 0.523, height * 0.376, width * 0.024, height * 0.044, 6);
      ctx.fill();

      // Friendly smile
      ctx.strokeStyle = '#9A483D';
      ctx.lineWidth = 4.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(width * 0.5, height * 0.455, 22, 0.18 * Math.PI, 0.82 * Math.PI);
      ctx.stroke();
    }

    return canvas;
  }

  /* ========================================================================
     Core ASCII Conversion Engine (Canvas API)
     Uses drawImage(), getImageData(), createImageData(), putImageData()
     ======================================================================== */

  /**
   * Measures monospace character cell dimensions for accurate aspect compensation.
   */
  function measureCellMetrics(fontSize) {
    const probeCanvas = document.createElement('canvas');
    const pCtx = probeCanvas.getContext('2d');
    pCtx.font = `600 ${fontSize}px ${FONT_FAMILY}`;
    const measured = pCtx.measureText('M').width;
    const cellW = Math.max(3, measured);
    const cellH = Math.max(4, fontSize * 1.05);
    return { cellW, cellH };
  }

  /**
   * Maps a pixel's adjusted RGB + luminance according to the selected colour mode.
   */
  function transformPixelColor(r, g, b, lum, settings) {
    switch (settings.colorMode) {
      case 'grayscale': {
        const v = clampByte(lum);
        return [v, v, v];
      }
      case 'neon': {
        const { h, l } = rgbToHsl(r, g, b);
        const norm = lum / 255;
        // Blend source hue influence with electric purple / cyan / neon pink triad
        const stops = [
          [168, 85, 247], // Electric Purple
          [34, 211, 238], // Cyan Blue
          [236, 72, 153], // Neon Pink
        ];
        const pos = ((h * 1.2 + norm * 0.8) % 1) * (stops.length - 1);
        const idx = Math.floor(pos);
        const frac = pos - idx;
        const c1 = stops[idx];
        const c2 = stops[Math.min(stops.length - 1, idx + 1)];
        const intensity = Math.max(0.28, Math.pow(Math.max(0, l * 1.25), 0.72));
        return [
          clampByte((c1[0] + (c2[0] - c1[0]) * frac) * intensity * 1.15),
          clampByte((c1[1] + (c2[1] - c1[1]) * frac) * intensity * 1.15),
          clampByte((c1[2] + (c2[2] - c1[2]) * frac) * intensity * 1.15),
        ];
      }
      case 'monochrome': {
        const base = hexToRgb(settings.monoColor);
        const factor = Math.max(0.08, lum / 255);
        return [
          clampByte(base.r * factor),
          clampByte(base.g * factor),
          clampByte(base.b * factor),
        ];
      }
      case 'rgb':
      default:
        return [clampByte(r), clampByte(g), clampByte(b)];
    }
  }

  /**
   * High-quality stepped downsampling to prevent aliasing on large images.
   */
  function sampleImageToGrid(source, cols, rows, smooth) {
    const srcW = source.naturalWidth || source.width;
    const srcH = source.naturalHeight || source.height;

    let current = source;
    let curW = srcW;
    let curH = srcH;

    if (smooth) {
      while (curW * 0.5 > cols && curH * 0.5 > rows) {
        const nextW = Math.max(cols, Math.floor(curW * 0.5));
        const nextH = Math.max(rows, Math.floor(curH * 0.5));
        const stepCanvas = document.createElement('canvas');
        stepCanvas.width = nextW;
        stepCanvas.height = nextH;
        const stepCtx = stepCanvas.getContext('2d');
        stepCtx.imageSmoothingEnabled = true;
        stepCtx.imageSmoothingQuality = 'high';
        stepCtx.drawImage(current, 0, 0, nextW, nextH);
        current = stepCanvas;
        curW = nextW;
        curH = nextH;
      }
    }

    const sampleCanvas = document.createElement('canvas');
    sampleCanvas.width = cols;
    sampleCanvas.height = rows;
    const sCtx = sampleCanvas.getContext('2d', { willReadFrequently: true });
    sCtx.imageSmoothingEnabled = smooth;
    if (smooth) sCtx.imageSmoothingQuality = 'high';
    sCtx.clearRect(0, 0, cols, rows);
    sCtx.drawImage(current, 0, 0, cols, rows);
    return { canvas: sampleCanvas, ctx: sCtx };
  }

  /**
   * Converts an HTMLImageElement or HTMLCanvasElement into structured ASCII grid data.
   * Uses createImageData() and putImageData() for the brightness/contrast adjustment pass.
   */
  function convertImageToAsciiData(source, settings) {
    const srcW = source.naturalWidth || source.width;
    const srcH = source.naturalHeight || source.height;
    const cols = Math.max(12, Math.min(320, Math.round(settings.resolution)));
    const { cellW, cellH } = measureCellMetrics(settings.charSize);

    const aspect = srcH / srcW;
    const rows = settings.preserveAspect
      ? Math.max(1, Math.round(cols * aspect * (cellW / cellH)))
      : Math.max(1, Math.round(cols * aspect));

    const { ctx: sCtx } = sampleImageToGrid(source, cols, rows, settings.smoothRendering);
    const rawImageData = sCtx.getImageData(0, 0, cols, rows);
    const srcData = rawImageData.data;

    // Create adjusted pixel buffer via createImageData() and commit with putImageData()
    const adjustedImageData = sCtx.createImageData(cols, rows);
    const adjData = adjustedImageData.data;

    const brightnessOffset = (settings.brightness / 100) * 128;
    const contrastVal = settings.contrast * 2.55; // [-255, 255]
    const contrastFactor = (259 * (contrastVal + 255)) / (255 * (259 - contrastVal));

    const { ramp } = buildActiveRamp(settings);
    const maxRampIdx = ramp.length - 1;

    // White background uses dark->dense (classic ink-on-paper).
    // Dark/transparent backgrounds invert ramp polarity so bright subjects stay vibrant.
    const isDarkBg = settings.bgMode !== 'white';
    const flipPolarity = isDarkBg ? !settings.invertBrightness : settings.invertBrightness;

    const chars = new Array(rows);
    const colors = new Array(rows);

    for (let y = 0; y < rows; y++) {
      const rowChars = new Array(cols);
      const rowColors = new Array(cols);

      for (let x = 0; x < cols; x++) {
        const i = (y * cols + x) * 4;
        const a = srcData[i + 3];

        // Composite semi-transparent pixels over effective preview background for accurate sampling
        const bgBase = settings.bgMode === 'white' ? 255 : 0;
        const alphaNorm = a / 255;
        let r = srcData[i] * alphaNorm + bgBase * (1 - alphaNorm);
        let g = srcData[i + 1] * alphaNorm + bgBase * (1 - alphaNorm);
        let b = srcData[i + 2] * alphaNorm + bgBase * (1 - alphaNorm);

        // Apply brightness & contrast adjustments
        r = clampByte(contrastFactor * (r + brightnessOffset - 128) + 128);
        g = clampByte(contrastFactor * (g + brightnessOffset - 128) + 128);
        b = clampByte(contrastFactor * (b + brightnessOffset - 128) + 128);

        adjData[i] = r;
        adjData[i + 1] = g;
        adjData[i + 2] = b;
        adjData[i + 3] = a;

        if (settings.bgMode === 'transparent' && a < 20) {
          rowChars[x] = ' ';
          rowColors[x] = null;
          continue;
        }

        // Exact luminance formula requested
        const lum = (0.299 * r) + (0.587 * g) + (0.114 * b);
        const normLum = lum / 255;

        const mappedPos = flipPolarity ? (1 - normLum) : normLum;
        const charIdx = Math.max(0, Math.min(maxRampIdx, Math.round(mappedPos * maxRampIdx)));

        rowChars[x] = ramp[charIdx];
        rowColors[x] = transformPixelColor(r, g, b, lum, settings);
      }

      chars[y] = rowChars;
      colors[y] = rowColors;
    }

    sCtx.putImageData(adjustedImageData, 0, 0);

    return {
      cols,
      rows,
      chars,
      colors,
      fontSize: settings.charSize,
      cellW,
      cellH,
      bgMode: settings.bgMode,
      colorMode: settings.colorMode,
      monoColor: settings.monoColor,
      smoothRendering: settings.smoothRendering,
    };
  }

  /**
   * Renders ASCII grid data onto a target HTML Canvas.
   * Supports synchronous fast-path (for hero & PNG exports) or chunked async rAF rendering.
   */
  function renderAsciiToCanvas(result, targetCanvas, options = {}) {
    const scale = options.scale || 1;
    const bgHex = options.bgHex !== undefined ? options.bgHex : getBgHex(result.bgMode);
    const padX = Math.round(12 * scale);
    const padY = Math.round(12 * scale);

    const fontSize = result.fontSize * scale;
    const cellW = result.cellW * scale;
    const cellH = result.cellH * scale;

    const canvasW = Math.max(1, Math.ceil(result.cols * cellW + padX * 2));
    const canvasH = Math.max(1, Math.ceil(result.rows * cellH + padY * 2));

    // Guard against exceeding browser canvas max pixel limits
    const maxDim = 16384;
    if (canvasW > maxDim || canvasH > maxDim) {
      throw new Error(`Export dimensions (${canvasW}×${canvasH}px) exceed browser limits. Lower Resolution, Character Size, or Scale.`);
    }

    targetCanvas.width = canvasW;
    targetCanvas.height = canvasH;
    const ctx = targetCanvas.getContext('2d');

    ctx.clearRect(0, 0, canvasW, canvasH);
    if (bgHex) {
      ctx.fillStyle = bgHex;
      ctx.fillRect(0, 0, canvasW, canvasH);
    }

    ctx.font = `600 ${fontSize}px ${FONT_FAMILY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const drawRow = (y) => {
      const rowChars = result.chars[y];
      const rowColors = result.colors[y];
      const py = padY + (y + 0.5) * cellH;
      let lastStyle = '';

      for (let x = 0; x < result.cols; x++) {
        const ch = rowChars[x];
        if (!ch || ch === ' ') continue;
        const rgb = rowColors[x];
        if (!rgb) continue;

        const style = `rgb(${rgb[0]},${rgb[1]},${rgb[2]})`;
        if (style !== lastStyle) {
          ctx.fillStyle = style;
          lastStyle = style;
        }
        ctx.fillText(ch, padX + (x + 0.5) * cellW, py);
      }
    };

    const totalCells = result.cols * result.rows;
    const asyncMode = Boolean(options.async) && totalCells > 10000;

    if (!asyncMode) {
      for (let y = 0; y < result.rows; y++) {
        drawRow(y);
      }
      if (options.onDone) options.onDone(canvasW, canvasH);
      return;
    }

    const token = options.token;
    const rowsPerFrame = Math.max(4, Math.floor(4200 / result.cols));
    let currentY = 0;

    const step = () => {
      if (token !== state.renderToken) return;
      const endY = Math.min(result.rows, currentY + rowsPerFrame);
      for (let y = currentY; y < endY; y++) {
        drawRow(y);
      }
      currentY = endY;

      const pct = Math.round((currentY / result.rows) * 100);
      if (options.onProgress) options.onProgress(pct);

      if (currentY < result.rows) {
        window.requestAnimationFrame(step);
      } else if (options.onDone) {
        options.onDone(canvasW, canvasH);
      }
    };

    window.requestAnimationFrame(step);
  }

  /* ========================================================================
     Hero Ambient ASCII Background & Live Before/After Showcase
     ======================================================================== */

  function initHeroBackground() {
    const canvas = dom.heroBgCanvas;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const glyphs = '@#W$9870?!;:+=-.*';
    const palette = ['#8B5CF6', '#22D3EE', '#94A3B8', '#EC4899'];
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let drops = [];
    let rafId = null;
    let width = 0;
    let height = 0;
    const fontSize = 13;

    const resize = () => {
      const rect = canvas.parentElement.getBoundingClientRect();
      width = canvas.width = Math.max(300, Math.floor(rect.width));
      height = canvas.height = Math.max(300, Math.floor(rect.height));
      const count = Math.floor(width / 56);
      drops = Array.from({ length: count }, (_, idx) => ({
        x: idx * 56 + 18,
        y: Math.random() * height,
        speed: 0.25 + Math.random() * 0.42,
        color: palette[idx % palette.length],
        charIdx: Math.floor(Math.random() * glyphs.length),
      }));
    };

    const drawStatic = () => {
      ctx.clearRect(0, 0, width, height);
      ctx.font = `500 ${fontSize}px ${FONT_FAMILY}`;
      drops.forEach((d) => {
        ctx.fillStyle = d.color;
        ctx.globalAlpha = 0.2;
        ctx.fillText(glyphs[d.charIdx], d.x, d.y);
      });
      ctx.globalAlpha = 1;
    };

    const animate = () => {
      ctx.clearRect(0, 0, width, height);
      ctx.font = `500 ${fontSize}px ${FONT_FAMILY}`;

      for (let i = 0; i < drops.length; i++) {
        const d = drops[i];
        d.y += d.speed;
        if (Math.random() < 0.025) {
          d.charIdx = (d.charIdx + 1) % glyphs.length;
        }
        if (d.y > height + 30) {
          d.y = -20;
        }

        ctx.fillStyle = d.color;
        ctx.globalAlpha = 0.22;
        ctx.fillText(glyphs[d.charIdx], d.x, d.y);
        ctx.globalAlpha = 0.08;
        ctx.fillText(glyphs[(d.charIdx + 3) % glyphs.length], d.x, d.y - 24);
      }

      ctx.globalAlpha = 1;
      rafId = window.requestAnimationFrame(animate);
    };

    resize();
    if (reducedMotion) {
      drawStatic();
    } else {
      animate();
    }

    let resizeTimer;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        resize();
        if (reducedMotion) drawStatic();
      }, 160);
    });

    // Pause animation when tab hidden for battery efficiency
    document.addEventListener('visibilitychange', () => {
      if (reducedMotion) return;
      if (document.hidden && rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      } else if (!document.hidden && !rafId) {
        animate();
      }
    });
  }

  function initHeroShowcase() {
    // Render hero showcase at 2x internal resolution for crisp HiDPI typography
    const W = 1040;
    const H = 720;
    dom.heroOriginalCanvas.width = W;
    dom.heroOriginalCanvas.height = H;
    dom.heroAsciiCanvas.width = W;
    dom.heroAsciiCanvas.height = H;

    const sample = drawSampleArtwork('sunset', W, H);
    const origCtx = dom.heroOriginalCanvas.getContext('2d');
    origCtx.drawImage(sample, 0, 0);

    // Run real ASCII engine for the hero showcase card
    const heroAsciiData = convertImageToAsciiData(sample, {
      ...DEFAULT_SETTINGS,
      resolution: 96,
      charSize: 10,
      contrast: 18,
      brightness: 6,
      bgMode: 'black',
    });

    const tmp = document.createElement('canvas');
    renderAsciiToCanvas(heroAsciiData, tmp, { scale: 2, bgHex: '#05070D' });
    const asciiCtx = dom.heroAsciiCanvas.getContext('2d');
    asciiCtx.fillStyle = '#05070D';
    asciiCtx.fillRect(0, 0, W, H);
    asciiCtx.drawImage(tmp, 0, 0, W, H);

    // Draggable before/after slider
    let dragging = false;
    let currentPct = 42;

    const setSplit = (pct) => {
      currentPct = Math.max(4, Math.min(96, pct));
      dom.heroOriginalClip.style.clipPath = `inset(0 ${100 - currentPct}% 0 0)`;
      dom.heroCompareHandle.style.left = `${currentPct}%`;
      dom.heroCompareHandle.setAttribute('aria-valuenow', String(Math.round(currentPct)));
    };

    const updateFromClientX = (clientX) => {
      const rect = dom.heroCompareStage.getBoundingClientRect();
      if (rect.width <= 0) return;
      setSplit(((clientX - rect.left) / rect.width) * 100);
    };

    dom.heroCompareStage.addEventListener('pointerdown', (e) => {
      dragging = true;
      dom.heroCompareStage.setPointerCapture(e.pointerId);
      updateFromClientX(e.clientX);
    });

    dom.heroCompareStage.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      updateFromClientX(e.clientX);
    });

    const stopDrag = () => { dragging = false; };
    dom.heroCompareStage.addEventListener('pointerup', stopDrag);
    dom.heroCompareStage.addEventListener('pointercancel', stopDrag);

    dom.heroCompareHandle.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') { e.preventDefault(); setSplit(currentPct - 4); }
      if (e.key === 'ArrowRight') { e.preventDefault(); setSplit(currentPct + 4); }
    });

    setSplit(42);
  }

  /* ========================================================================
     Image Upload, Validation & Sample Loading
     ======================================================================== */

  function validateImageFile(file) {
    if (!file) return 'No file selected.';
    const ext = (file.name.split('.').pop() || '').toLowerCase();
    const mimeOk = ALLOWED_MIME_TYPES.has((file.type || '').toLowerCase());
    const extOk = ALLOWED_EXTENSIONS.has(ext);
    if (!mimeOk && !extOk) {
      return `Unsupported format "${file.name}". Please upload a JPG, JPEG, PNG, or WEBP image.`;
    }
    if (file.size === 0) {
      return 'The selected file is empty. Please choose a valid photograph.';
    }
    return null;
  }

  function revokeActiveUrl() {
    if (state.imageUrl && state.imageUrl.startsWith('blob:')) {
      URL.revokeObjectURL(state.imageUrl);
    }
    state.imageUrl = null;
  }

  function setStatusChip(label, isWorking = false) {
    dom.uploadStatusChip.textContent = label;
    dom.uploadStatusChip.className = isWorking
      ? 'status-chip status-working'
      : 'status-chip status-ready';
  }

  function updateExportButtons(enabled) {
    dom.downloadPngBtn.disabled = !enabled;
    dom.downloadTxtBtn.disabled = !enabled;
    dom.downloadHtmlBtn.disabled = !enabled;
    dom.copyAsciiBtn.disabled = !enabled;
  }

  function setLoadedImageUI(img, name, sizeBytes, dataUrlOrBlobUrl, isSample, sampleKey) {
    revokeActiveUrl();
    state.image = img;
    state.imageUrl = dataUrlOrBlobUrl;
    state.imageName = name;
    state.imageSizeBytes = sizeBytes;
    state.isSample = isSample;
    state.activeSampleKey = sampleKey || null;

    const dims = `${img.naturalWidth} × ${img.naturalHeight} px`;
    const sizeText = formatFileSize(sizeBytes);

    dom.fileNameChip.textContent = name;
    dom.fileNameChip.title = name;
    dom.fileDimChip.textContent = dims;
    dom.fileSizeChip.textContent = sizeText;
    dom.fileStatusRow.hidden = false;
    setStatusChip('Loaded', false);

    dom.origEmpty.hidden = true;
    dom.origPreviewImg.src = dataUrlOrBlobUrl;
    dom.origPreviewImg.hidden = false;
    dom.origMetaDim.textContent = dims;
    dom.origMetaSize.textContent = sizeText;

    dom.stageOriginalImg.src = dataUrlOrBlobUrl;
    dom.splitOriginalImg.src = dataUrlOrBlobUrl;

    state.origZoom = 1;
    applyOriginalPreviewZoom();

    dom.sampleBtns.forEach((btn) => {
      btn.classList.toggle('active', Boolean(sampleKey && btn.dataset.sample === sampleKey));
    });

    clearUploadError();
    runConversion(false);
  }

  function handleFileUpload(file) {
    const error = validateImageFile(file);
    if (error) {
      showUploadError(error);
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      setLoadedImageUI(img, file.name, file.size, objectUrl, false, null);
      showToast(`Loaded "${file.name}" (${img.naturalWidth}×${img.naturalHeight})`, 'success');
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      showUploadError('Could not decode this image file. It may be corrupted or unsupported.');
    };

    img.src = objectUrl;
  }

  function loadSampleImage(sampleKey) {
    const sampleCanvas = drawSampleArtwork(sampleKey, 680, 460);
    const labels = {
      sunset: 'neon-sunset-sample.png',
      forest: 'emerald-forest-sample.png',
      prism: 'cyber-prism-sample.png',
      portrait: 'studio-pop-sample.png',
    };

    sampleCanvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const img = new Image();
      img.onload = () => {
        setLoadedImageUI(img, labels[sampleKey] || 'sample.png', blob.size, url, true, sampleKey);
      };
      img.onerror = () => URL.revokeObjectURL(url);
      img.src = url;
    }, 'image/png');
  }

  function clearImage() {
    state.renderToken++;
    revokeActiveUrl();
    state.image = null;
    state.asciiResult = null;
    state.imageName = 'artwork';
    state.imageSizeBytes = 0;
    state.activeSampleKey = null;

    dom.fileInput.value = '';
    dom.fileStatusRow.hidden = true;
    dom.origPreviewImg.hidden = true;
    dom.origPreviewImg.removeAttribute('src');
    dom.origEmpty.hidden = false;
    dom.origMetaDim.textContent = '—';
    dom.origMetaSize.textContent = '—';

    dom.stageOriginalImg.removeAttribute('src');
    dom.splitOriginalImg.removeAttribute('src');

    const ctx = dom.asciiOutputCanvas.getContext('2d');
    ctx.clearRect(0, 0, dom.asciiOutputCanvas.width, dom.asciiOutputCanvas.height);
    const sCtx = dom.splitAsciiCanvas.getContext('2d');
    sCtx.clearRect(0, 0, dom.splitAsciiCanvas.width, dom.splitAsciiCanvas.height);

    dom.outputEmpty.hidden = false;
    dom.stageAscii.hidden = true;
    dom.stageOriginal.hidden = true;
    dom.stageSplit.hidden = true;
    dom.progressWrap.hidden = true;

    dom.statGrid.textContent = 'Grid: —';
    dom.statChars.textContent = 'Characters: —';
    dom.statCanvas.textContent = 'Canvas: —';
    dom.statTime.textContent = 'Time: —';

    dom.sampleBtns.forEach((btn) => btn.classList.remove('active'));
    updateExportButtons(false);
    clearUploadError();
  }

  /* ========================================================================
     Conversion Scheduling & View Updating
     ======================================================================== */

  function scheduleConversion(delayMs = 45) {
    if (!state.image) return;
    window.clearTimeout(state.debounceTimer);
    state.debounceTimer = window.setTimeout(() => runConversion(false), delayMs);
  }

  function syncStageBackground() {
    dom.outputStage.classList.remove('bg-transparent', 'bg-white');
    if (state.settings.bgMode === 'transparent') {
      dom.outputStage.classList.add('bg-transparent');
    } else if (state.settings.bgMode === 'white') {
      dom.outputStage.classList.add('bg-white');
    }
  }

  function updateViewMode() {
    dom.viewTabs.forEach((tab) => {
      const active = tab.dataset.view === state.viewMode;
      tab.classList.toggle('active', active);
      tab.setAttribute('aria-selected', String(active));
    });

    if (!state.image) {
      dom.outputEmpty.hidden = false;
      dom.stageAscii.hidden = true;
      dom.stageOriginal.hidden = true;
      dom.stageSplit.hidden = true;
      return;
    }

    dom.outputEmpty.hidden = true;
    dom.stageAscii.hidden = state.viewMode !== 'ascii';
    dom.stageOriginal.hidden = state.viewMode !== 'original';
    dom.stageSplit.hidden = state.viewMode !== 'split';

    applyOutputZoom();
  }

  function applyOriginalPreviewZoom() {
    if (!state.image) {
      dom.origZoomVal.textContent = '100%';
      return;
    }
    const baseFitW = Math.max(80, dom.origPreviewViewport.clientWidth - 20);
    const baseFitH = Math.max(80, dom.origPreviewViewport.clientHeight - 20);
    const imgRatio = state.image.naturalWidth / state.image.naturalHeight;
    let drawW = baseFitW;
    let drawH = drawW / imgRatio;
    if (drawH > baseFitH) {
      drawH = baseFitH;
      drawW = drawH * imgRatio;
    }
    dom.origPreviewImg.style.width = `${Math.round(drawW * state.origZoom)}px`;
    dom.origPreviewImg.style.height = `${Math.round(drawH * state.origZoom)}px`;
    dom.origZoomVal.textContent = `${Math.round(state.origZoom * 100)}%`;
  }

  function applyOutputZoom() {
    if (!state.image) return;
    const stageW = Math.max(180, dom.outputStage.clientWidth - 40);
    const stageH = Math.max(180, dom.outputStage.clientHeight - 40);

    const fitElement = (el, natW, natH) => {
      if (!natW || !natH) return;
      if (state.outputZoom === 'fit') {
        const scale = Math.min(stageW / natW, stageH / natH, 1.8);
        el.style.width = `${Math.round(natW * scale)}px`;
        el.style.height = `${Math.round(natH * scale)}px`;
      } else {
        el.style.width = `${Math.round(natW * state.outputZoom)}px`;
        el.style.height = `${Math.round(natH * state.outputZoom)}px`;
      }
    };

    fitElement(dom.asciiOutputCanvas, dom.asciiOutputCanvas.width, dom.asciiOutputCanvas.height);
    fitElement(dom.stageOriginalImg, state.image.naturalWidth, state.image.naturalHeight);

    dom.outZoomVal.textContent = state.outputZoom === 'fit'
      ? 'Fit'
      : `${Math.round(state.outputZoom * 100)}%`;
  }

  function copyOutputToSplitCanvas() {
    const src = dom.asciiOutputCanvas;
    const dst = dom.splitAsciiCanvas;
    dst.width = src.width;
    dst.height = src.height;
    const ctx = dst.getContext('2d');
    ctx.clearRect(0, 0, dst.width, dst.height);
    ctx.drawImage(src, 0, 0);
  }

  function runConversion(showNotice = false) {
    if (!state.image) return;

    const token = ++state.renderToken;
    const startTime = performance.now();

    setStatusChip('Converting…', true);
    syncStageBackground();
    updateCharsetBadge();
    dom.statMode.textContent = COLOR_MODE_LABELS[state.settings.colorMode] || 'Original RGB';

    let result;
    try {
      result = convertImageToAsciiData(state.image, state.settings);
    } catch (err) {
      setStatusChip('Error', false);
      showToast(err.message || 'Conversion failed.', 'error');
      return;
    }

    state.asciiResult = result;
    const totalChars = result.cols * result.rows;
    const isLarge = totalChars > 10000;

    if (isLarge) {
      dom.progressWrap.hidden = false;
      dom.progressBarFill.style.width = '0%';
      dom.progressText.textContent = 'Rendering 0%';
    } else {
      dom.progressWrap.hidden = true;
    }

    try {
      renderAsciiToCanvas(result, dom.asciiOutputCanvas, {
        scale: 1,
        async: isLarge,
        token,
        onProgress: (pct) => {
          dom.progressBarFill.style.width = `${pct}%`;
          dom.progressText.textContent = `Rendering ${pct}%`;
        },
        onDone: (canvasW, canvasH) => {
          if (token !== state.renderToken) return;
          const elapsed = Math.round(performance.now() - startTime);

          copyOutputToSplitCanvas();
          updateViewMode();
          applyOutputZoom();
          updateExportButtons(true);

          dom.progressWrap.hidden = true;
          setStatusChip('Ready', false);

          dom.statGrid.textContent = `Grid: ${result.cols} × ${result.rows}`;
          dom.statChars.textContent = `Characters: ${totalChars.toLocaleString()}`;
          dom.statCanvas.textContent = `Canvas: ${canvasW} × ${canvasH}px`;
          dom.statTime.textContent = `Time: ${elapsed} ms`;

          if (showNotice) {
            showToast(`Regenerated ${totalChars.toLocaleString()} characters in ${elapsed} ms`, 'success');
          }
        },
      });
    } catch (err) {
      dom.progressWrap.hidden = true;
      setStatusChip('Error', false);
      showToast(err.message || 'Failed to render canvas.', 'error');
    }
  }

  /* ========================================================================
     Export & Download System (PNG, TXT, HTML, Clipboard)
     ======================================================================== */

  function triggerDownload(blob, filename) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function resolveExportBgMode() {
    const sel = dom.exportBgSelect.value;
    if (sel === 'match') return state.settings.bgMode;
    return sel;
  }

  function buildPlainAsciiText(result) {
    return result.chars.map((row) => row.join('')).join('\n');
  }

  function handleDownloadPng() {
    if (!state.asciiResult) return;
    const scale = parseInt(dom.exportScaleSelect.value, 10) || 2;
    const bgMode = resolveExportBgMode();
    const bgHex = getBgHex(bgMode);

    const exportCanvas = document.createElement('canvas');
    try {
      renderAsciiToCanvas(state.asciiResult, exportCanvas, { scale, bgHex, async: false });
    } catch (err) {
      showToast(err.message || 'PNG export failed.', 'error');
      return;
    }

    exportCanvas.toBlob((blob) => {
      if (!blob) {
        showToast('Could not generate PNG file.', 'error');
        return;
      }
      const filename = `${getBaseFileName(state.imageName)}-webAsciiLens-${scale}x.png`;
      triggerDownload(blob, filename);
      showToast(`Downloaded ${filename}`, 'success');
    }, 'image/png');
  }

  function handleDownloadTxt() {
    if (!state.asciiResult) return;
    const txt = buildPlainAsciiText(state.asciiResult);
    const blob = new Blob([txt], { type: 'text/plain;charset=utf-8' });
    const filename = `${getBaseFileName(state.imageName)}-webAsciiLens.txt`;
    triggerDownload(blob, filename);
    showToast(`Downloaded ${filename}`, 'success');
  }

  function handleDownloadHtml() {
    if (!state.asciiResult) return;
    const res = state.asciiResult;
    const bgMode = resolveExportBgMode();
    const bgCss = bgMode === 'transparent'
      ? 'transparent'
      : bgMode === 'white'
        ? '#FFFFFF'
        : '#05070D';
    const defaultTextColor = bgMode === 'white' ? '#111827' : '#F8FAFC';

    // Run-length group adjacent characters sharing the same RGB colour for compact HTML
    const lines = [];
    for (let y = 0; y < res.rows; y++) {
      let line = '';
      let currentColor = null;
      let buffer = '';

      const flush = () => {
        if (!buffer) return;
        const safe = escapeHtml(buffer);
        if (currentColor) {
          line += `<span style="color:${currentColor}">${safe}</span>`;
        } else {
          line += safe;
        }
        buffer = '';
      };

      for (let x = 0; x < res.cols; x++) {
        const ch = res.chars[y][x] || ' ';
        const rgb = res.colors[y][x];
        const col = ch === ' ' || !rgb ? null : `rgb(${rgb[0]},${rgb[1]},${rgb[2]})`;
        if (col !== currentColor) {
          flush();
          currentColor = col;
        }
        buffer += ch;
      }
      flush();
      lines.push(line);
    }

    const safeTitle = escapeHtml(`${state.imageName} — webAsciiLens`);
    const htmlDoc = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${safeTitle}</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      background: ${bgCss};
      color: ${defaultTextColor};
      min-height: 100vh;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 20px;
      font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    }
    pre {
      font-size: ${res.fontSize}px;
      line-height: 1.05;
      letter-spacing: 0.02em;
      white-space: pre;
      font-weight: 600;
      overflow: auto;
      max-width: 100%;
    }
    .credit {
      margin-top: 18px;
      font-size: 11px;
      opacity: 0.55;
      font-family: system-ui, sans-serif;
    }
    .credit a { color: inherit; }
  </style>
</head>
<body>
  <pre>${lines.join('\n')}</pre>
  <p class="credit">Generated with <a href="https://github.com/Aruack/webAsciiLens" target="_blank" rel="noopener noreferrer">webAsciiLens</a> by <a href="https://aruack.github.io/" target="_blank" rel="noopener noreferrer">Aruack</a></p>
</body>
</html>`;

    const blob = new Blob([htmlDoc], { type: 'text/html;charset=utf-8' });
    const filename = `${getBaseFileName(state.imageName)}-webAsciiLens.html`;
    triggerDownload(blob, filename);
    showToast(`Downloaded ${filename}`, 'success');
  }

  async function handleCopyAscii() {
    if (!state.asciiResult) return;
    const text = buildPlainAsciiText(state.asciiResult);

    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.left = '-9999px';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
      }
      showToast(`Copied ${state.asciiResult.cols}×${state.asciiResult.rows} ASCII text to clipboard!`, 'success');
    } catch {
      showToast('Clipboard access blocked. Use Download TXT instead.', 'error');
    }
  }

  /* ========================================================================
     Controls Sync & Reset
     ======================================================================== */

  function syncControlsFromState() {
    const s = state.settings;

    dom.resolutionSlider.value = String(s.resolution);
    dom.resolutionVal.textContent = `${s.resolution} cols`;
    dom.resPresetBtns.forEach((btn) => {
      btn.classList.toggle('active', parseInt(btn.dataset.res, 10) === s.resolution);
    });

    dom.charsetSelect.value = s.charsetKey;
    dom.customCharsetWrap.hidden = s.charsetKey !== 'custom';
    dom.customCharsetInput.value = s.customCharset;
    updateCharsetBadge();

    dom.charsizeSlider.value = String(s.charSize);
    dom.charsizeVal.textContent = `${s.charSize} px`;

    dom.brightnessSlider.value = String(s.brightness);
    dom.brightnessVal.textContent = s.brightness > 0 ? `+${s.brightness}` : String(s.brightness);

    dom.contrastSlider.value = String(s.contrast);
    dom.contrastVal.textContent = s.contrast > 0 ? `+${s.contrast}` : String(s.contrast);

    dom.densitySlider.value = String(s.density);
    dom.densityVal.textContent = `${s.density}%`;

    dom.colorModeBtns.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.colormode === s.colorMode);
    });
    dom.monoPickerWrap.hidden = s.colorMode !== 'monochrome';
    dom.monoColorInput.value = s.monoColor;
    dom.monoColorHex.textContent = s.monoColor.toUpperCase();

    dom.bgBtns.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.bg === s.bgMode);
    });

    dom.invertToggle.checked = s.invertBrightness;
    dom.aspectToggle.checked = s.preserveAspect;
    dom.smoothToggle.checked = s.smoothRendering;

    syncStageBackground();
  }

  function resetAllSettings(notify = true) {
    state.settings = { ...DEFAULT_SETTINGS };
    state.outputZoom = 'fit';
    syncControlsFromState();
    if (state.image) {
      runConversion(false);
    }
    if (notify) {
      showToast('All customization settings reset to defaults.', 'info');
    }
  }

  /* ========================================================================
     Navigation, Fullscreen & Event Binding
     ======================================================================== */

  function initNavigation() {
    window.addEventListener('scroll', () => {
      dom.header.classList.toggle('scrolled', window.scrollY > 20);
    }, { passive: true });

    dom.hamburger.addEventListener('click', () => {
      const open = dom.navLinks.classList.toggle('open');
      dom.hamburger.classList.toggle('open', open);
      dom.hamburger.setAttribute('aria-expanded', String(open));
    });

    dom.navLinkItems.forEach((link) => {
      link.addEventListener('click', () => {
        dom.navLinks.classList.remove('open');
        dom.hamburger.classList.remove('open');
        dom.hamburger.setAttribute('aria-expanded', 'false');
      });
    });

    // Active section scroll spy for in-page navigation links
    const sections = ['converter', 'features', 'about']
      .map((id) => document.getElementById(id))
      .filter(Boolean);

    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const targetHref = `#${entry.target.id}`;
            dom.navLinkItems.forEach((link) => {
              const href = link.getAttribute('href') || '';
              if (href.startsWith('#')) {
                link.classList.toggle('active', href === targetHref);
              }
            });
          }
        });
      }, { rootMargin: '-35% 0px -55% 0px' });

      sections.forEach((sec) => observer.observe(sec));
    }
  }

  function toggleFullscreen() {
    const panel = dom.outputPanel;
    const isNativeFs = document.fullscreenElement === panel;
    const isCssFs = panel.classList.contains('is-fullscreen');

    if (isNativeFs) {
      document.exitFullscreen?.();
      panel.classList.remove('is-fullscreen');
    } else if (isCssFs) {
      panel.classList.remove('is-fullscreen');
    } else {
      panel.classList.add('is-fullscreen');
      if (panel.requestFullscreen) {
        panel.requestFullscreen().catch(() => {
          // CSS fullscreen fallback remains active
        });
      }
    }

    window.setTimeout(() => applyOutputZoom(), 120);
  }

  function bindEvents() {
    // Upload & Drag/Drop
    dom.browseBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      dom.fileInput.click();
    });

    dom.replaceImgBtn.addEventListener('click', () => dom.fileInput.click());

    dom.dropZone.addEventListener('click', () => dom.fileInput.click());
    dom.dropZone.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        dom.fileInput.click();
      }
    });

    dom.fileInput.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (file) handleFileUpload(file);
      dom.fileInput.value = '';
    });

    ['dragenter', 'dragover'].forEach((evt) => {
      dom.dropZone.addEventListener(evt, (e) => {
        e.preventDefault();
        e.stopPropagation();
        dom.dropZone.classList.add('drag-over');
      });
    });

    ['dragleave', 'drop'].forEach((evt) => {
      dom.dropZone.addEventListener(evt, (e) => {
        e.preventDefault();
        e.stopPropagation();
        dom.dropZone.classList.remove('drag-over');
      });
    });

    dom.dropZone.addEventListener('drop', (e) => {
      const file = e.dataTransfer?.files?.[0];
      if (file) handleFileUpload(file);
    });

    // Sample buttons
    dom.sampleBtns.forEach((btn) => {
      btn.addEventListener('click', () => loadSampleImage(btn.dataset.sample));
    });

    // Remove / Reset buttons
    dom.removeImgBtn.addEventListener('click', () => {
      clearImage();
      showToast('Image removed.', 'info');
    });
    dom.origRemoveBtn.addEventListener('click', () => {
      if (!state.image) return;
      clearImage();
      showToast('Image removed.', 'info');
    });
    dom.topResetBtn.addEventListener('click', () => resetAllSettings(true));
    dom.resetSettingsBtn.addEventListener('click', () => resetAllSettings(true));

    // Original Preview Zoom
    dom.origZoomIn.addEventListener('click', () => {
      state.origZoom = Math.min(3, +(state.origZoom + 0.25).toFixed(2));
      applyOriginalPreviewZoom();
    });
    dom.origZoomOut.addEventListener('click', () => {
      state.origZoom = Math.max(0.5, +(state.origZoom - 0.25).toFixed(2));
      applyOriginalPreviewZoom();
    });

    // Resolution presets & slider
    dom.resPresetBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const res = parseInt(btn.dataset.res, 10);
        state.settings.resolution = res;
        dom.resolutionSlider.value = String(res);
        dom.resolutionVal.textContent = `${res} cols`;
        dom.resPresetBtns.forEach((b) => b.classList.toggle('active', b === btn));
        scheduleConversion(20);
      });
    });

    dom.resolutionSlider.addEventListener('input', () => {
      const res = parseInt(dom.resolutionSlider.value, 10);
      state.settings.resolution = res;
      dom.resolutionVal.textContent = `${res} cols`;
      dom.resPresetBtns.forEach((b) => b.classList.toggle('active', parseInt(b.dataset.res, 10) === res));
      scheduleConversion(60);
    });

    // Character sets
    dom.charsetSelect.addEventListener('change', () => {
      state.settings.charsetKey = dom.charsetSelect.value;
      dom.customCharsetWrap.hidden = state.settings.charsetKey !== 'custom';
      updateCharsetBadge();
      scheduleConversion(20);
    });

    dom.customCharsetInput.addEventListener('input', () => {
      state.settings.customCharset = dom.customCharsetInput.value;
      updateCharsetBadge();
      scheduleConversion(60);
    });

    // Character Size
    dom.charsizeSlider.addEventListener('input', () => {
      state.settings.charSize = parseInt(dom.charsizeSlider.value, 10);
      dom.charsizeVal.textContent = `${state.settings.charSize} px`;
      scheduleConversion(65);
    });

    // Brightness
    dom.brightnessSlider.addEventListener('input', () => {
      const val = parseInt(dom.brightnessSlider.value, 10);
      state.settings.brightness = val;
      dom.brightnessVal.textContent = val > 0 ? `+${val}` : String(val);
      scheduleConversion(45);
    });

    // Contrast
    dom.contrastSlider.addEventListener('input', () => {
      const val = parseInt(dom.contrastSlider.value, 10);
      state.settings.contrast = val;
      dom.contrastVal.textContent = val > 0 ? `+${val}` : String(val);
      scheduleConversion(45);
    });

    // Density
    dom.densitySlider.addEventListener('input', () => {
      state.settings.density = parseInt(dom.densitySlider.value, 10);
      dom.densityVal.textContent = `${state.settings.density}%`;
      updateCharsetBadge();
      scheduleConversion(45);
    });

    // Colour Modes
    dom.colorModeBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        state.settings.colorMode = btn.dataset.colormode;
        dom.colorModeBtns.forEach((b) => b.classList.toggle('active', b === btn));
        dom.monoPickerWrap.hidden = state.settings.colorMode !== 'monochrome';
        scheduleConversion(20);
      });
    });

    dom.monoColorInput.addEventListener('input', () => {
      state.settings.monoColor = dom.monoColorInput.value.toUpperCase();
      dom.monoColorHex.textContent = state.settings.monoColor;
      scheduleConversion(45);
    });

    // Background Options
    dom.bgBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        state.settings.bgMode = btn.dataset.bg;
        dom.bgBtns.forEach((b) => b.classList.toggle('active', b === btn));
        syncStageBackground();
        scheduleConversion(20);
      });
    });

    // Toggles
    dom.invertToggle.addEventListener('change', () => {
      state.settings.invertBrightness = dom.invertToggle.checked;
      scheduleConversion(20);
    });

    dom.aspectToggle.addEventListener('change', () => {
      state.settings.preserveAspect = dom.aspectToggle.checked;
      scheduleConversion(20);
    });

    dom.smoothToggle.addEventListener('change', () => {
      state.settings.smoothRendering = dom.smoothToggle.checked;
      scheduleConversion(20);
    });

    // View Tabs
    dom.viewTabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        state.viewMode = tab.dataset.view;
        updateViewMode();
      });
    });

    // Output Zoom
    dom.outZoomIn.addEventListener('click', () => {
      const current = state.outputZoom === 'fit' ? 1 : state.outputZoom;
      state.outputZoom = Math.min(3, +(current + 0.25).toFixed(2));
      applyOutputZoom();
    });

    dom.outZoomOut.addEventListener('click', () => {
      const current = state.outputZoom === 'fit' ? 1 : state.outputZoom;
      state.outputZoom = Math.max(0.25, +(current - 0.25).toFixed(2));
      applyOutputZoom();
    });

    dom.outZoomFit.addEventListener('click', () => {
      state.outputZoom = 'fit';
      applyOutputZoom();
    });

    // Regenerate & Fullscreen
    dom.regenerateBtn.addEventListener('click', () => {
      if (!state.image) {
        showToast('Upload an image or select a sample first.', 'info');
        return;
      }
      runConversion(true);
    });

    dom.fullscreenBtn.addEventListener('click', toggleFullscreen);

    document.addEventListener('fullscreenchange', () => {
      if (!document.fullscreenElement) {
        dom.outputPanel.classList.remove('is-fullscreen');
        applyOutputZoom();
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (dom.outputPanel.classList.contains('is-fullscreen')) {
          dom.outputPanel.classList.remove('is-fullscreen');
          applyOutputZoom();
        }
        dom.navLinks.classList.remove('open');
        dom.hamburger.classList.remove('open');
        dom.hamburger.setAttribute('aria-expanded', 'false');
        return;
      }

      // Skip studio shortcuts while typing or holding modifiers
      const tag = (e.target?.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || e.ctrlKey || e.metaKey || e.altKey) {
        return;
      }

      if (!state.image) return;

      if (e.key === '1') {
        state.viewMode = 'ascii';
        updateViewMode();
      } else if (e.key === '2') {
        state.viewMode = 'original';
        updateViewMode();
      } else if (e.key === '3') {
        state.viewMode = 'split';
        updateViewMode();
      } else if (e.key === 'f' || e.key === 'F') {
        toggleFullscreen();
      } else if (e.key === 'r' || e.key === 'R') {
        runConversion(true);
      } else if (e.key === '+' || e.key === '=') {
        const current = state.outputZoom === 'fit' ? 1 : state.outputZoom;
        state.outputZoom = Math.min(3, +(current + 0.25).toFixed(2));
        applyOutputZoom();
      } else if (e.key === '-') {
        const current = state.outputZoom === 'fit' ? 1 : state.outputZoom;
        state.outputZoom = Math.max(0.25, +(current - 0.25).toFixed(2));
        applyOutputZoom();
      } else if (e.key === '0') {
        state.outputZoom = 'fit';
        applyOutputZoom();
      }
    });

    // Exports
    dom.downloadPngBtn.addEventListener('click', handleDownloadPng);
    dom.downloadTxtBtn.addEventListener('click', handleDownloadTxt);
    dom.downloadHtmlBtn.addEventListener('click', handleDownloadHtml);
    dom.copyAsciiBtn.addEventListener('click', handleCopyAscii);

    // Responsive zoom recalculation on resize
    let resizeTimeout;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimeout);
      resizeTimeout = setTimeout(() => {
        applyOriginalPreviewZoom();
        if (state.outputZoom === 'fit') applyOutputZoom();
      }, 150);
    });

    // Cleanup blob URLs when leaving page
    window.addEventListener('beforeunload', revokeActiveUrl);
  }

  /* ========================================================================
     Bootstrap
     ======================================================================== */

  function init() {
    initNavigation();
    initHeroBackground();
    initHeroShowcase();
    syncControlsFromState();
    bindEvents();

    // Load a vivid sample image on arrival so the converter workspace is immediately alive
    loadSampleImage('portrait');
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
