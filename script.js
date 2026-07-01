(function () {
  'use strict';

  /* ===== DOM Elements ===== */
  var dropZone = document.getElementById('dropZone');
  var fileInput = document.getElementById('fileInput');
  var settingsSection = document.getElementById('settingsSection');
  var fileQueueSection = document.getElementById('fileQueueSection');
  var fileQueueList = document.getElementById('fileQueueList');
  var fileCountEl = document.getElementById('fileCount');
  var queueTotalSize = document.getElementById('queueTotalSize');
  var clearQueueBtn = document.getElementById('clearQueueBtn');
  var progressSection = document.getElementById('progressSection');
  var summarySection = document.getElementById('summarySection');
  var resultsSection = document.getElementById('resultsSection');
  var resultsList = document.getElementById('resultsList');
  var convertBtn = document.getElementById('convertBtn');
  var downloadAllBtn = document.getElementById('downloadAllBtn');
  var reconvertBtn = document.getElementById('reconvertBtn');
  var clearBtn = document.getElementById('clearBtn');
  var cancelBtn = document.getElementById('cancelBtn');
  var qualitySlider = document.getElementById('qualitySlider');
  var qualityValue = document.getElementById('qualityValue');
  var resizeToggle = document.getElementById('resizeToggle');
  var resizeControls = document.getElementById('resizeControls');
  var maxWidthInput = document.getElementById('maxWidth');
  var maxHeightInput = document.getElementById('maxHeight');
  var preserveTransparency = document.getElementById('preserveTransparency');
  var progressBar = document.getElementById('progressBar');
  var progressText = document.getElementById('progressText');
  var progressSpeed = document.getElementById('progressSpeed');
  var summaryCount = document.getElementById('summaryCount');
  var summaryOriginal = document.getElementById('summaryOriginal');
  var summaryConverted = document.getElementById('summaryConverted');
  var summarySaved = document.getElementById('summarySaved');
  var previewModal = document.getElementById('previewModal');
  var previewTitle = document.getElementById('previewTitle');
  var modalClose = document.getElementById('modalClose');
  var modalPrev = document.getElementById('modalPrev');
  var modalNext = document.getElementById('modalNext');
  var previewOriginal = document.getElementById('previewOriginal');
  var previewWebp = document.getElementById('previewWebp');
  var previewOriginalLabel = document.getElementById('previewOriginalLabel');
  var previewWebpLabel = document.getElementById('previewWebpLabel');
  var sliderHandle = document.getElementById('sliderHandle');
  var presetBtns = document.querySelectorAll('.preset-btn');
  var toastContainer = document.getElementById('toastContainer');
  var themeToggle = document.getElementById('themeToggle');
  var themeIconSun = document.querySelector('.theme-icon-sun');
  var themeIconMoon = document.querySelector('.theme-icon-moon');
  var dropZoneBadge = document.getElementById('dropZoneBadge');
  var html = document.documentElement;

  /* ===== State ===== */
  var uploadedFiles = [];
  var results = [];
  var isConverting = false;
  var hasConverted = false;
  var cancelRequested = false;
  var previewIndex = -1;
  var PARALLEL_LIMIT = 3;

  /* ===== Settings Persistence ===== */
  var SETTINGS_KEY = 'webp-converter-settings';

  function loadSettings() {
    try {
      var raw = localStorage.getItem(SETTINGS_KEY);
      if (!raw) return;
      var s = JSON.parse(raw);
      if (s.quality && s.quality >= 10 && s.quality <= 100) {
        qualitySlider.value = s.quality;
        qualityValue.textContent = s.quality + '%';
        updatePresetHighlight(s.quality);
      }
      if (typeof s.resizeEnabled === 'boolean') {
        resizeToggle.checked = s.resizeEnabled;
        if (s.resizeEnabled) { resizeControls.classList.remove('hidden'); }
        else { resizeControls.classList.add('hidden'); }
      }
      if (s.maxWidth) maxWidthInput.value = s.maxWidth;
      if (s.maxHeight) maxHeightInput.value = s.maxHeight;
      if (typeof s.preserveTransparency === 'boolean') {
        preserveTransparency.checked = s.preserveTransparency;
      }
    } catch (_) {}
  }

  var saveSettingsTimer = null;
  function saveSettings() {
    clearTimeout(saveSettingsTimer);
    saveSettingsTimer = setTimeout(function () {
      try {
        localStorage.setItem(SETTINGS_KEY, JSON.stringify({
          quality: parseInt(qualitySlider.value, 10),
          resizeEnabled: resizeToggle.checked,
          maxWidth: maxWidthInput.value,
          maxHeight: maxHeightInput.value,
          preserveTransparency: preserveTransparency.checked
        }));
      } catch (_) {}
    }, 200);
  }

  function saveSettingsImmediate() {
    clearTimeout(saveSettingsTimer);
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify({
        quality: parseInt(qualitySlider.value, 10),
        resizeEnabled: resizeToggle.checked,
        maxWidth: maxWidthInput.value,
        maxHeight: maxHeightInput.value,
        preserveTransparency: preserveTransparency.checked
      }));
    } catch (_) {}
  }

  function updatePresetHighlight(val) {
    presetBtns.forEach(function (btn) {
      var pv = parseInt(btn.dataset.quality, 10);
      btn.classList.toggle('active', pv === val);
    });
  }

  /* ===== Dark Mode ===== */
  var DARK_MODE_KEY = 'webp-converter-theme';

  function applyTheme(isDark) {
    html.setAttribute('data-theme', isDark ? 'dark' : 'light');
    if (themeIconSun) themeIconSun.style.display = isDark ? 'none' : '';
    if (themeIconMoon) themeIconMoon.style.display = isDark ? '' : 'none';
  }

  function toggleTheme() {
    var isDark = html.getAttribute('data-theme') === 'dark';
    var next = !isDark;
    applyTheme(next);
    try { localStorage.setItem(DARK_MODE_KEY, next ? 'dark' : 'light'); } catch (_) {}
  }

  function loadTheme() {
    var stored = null;
    try { stored = localStorage.getItem(DARK_MODE_KEY); } catch (_) {}
    if (stored === 'dark') {
      applyTheme(true);
    } else if (stored === 'light') {
      applyTheme(false);
    } else {
      /* System preference */
      applyTheme(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
    }
  }

  /* ===== Toast Notifications ===== */

  function showToast(msg, type) {
    type = type || 'info';
    if (!toastContainer) return;
    var iconMap = { success: '\u2713', warning: '!', error: '\u00d7', info: 'i', celebrate: '\u2728' };
    var bgMap = { success: 'success', warning: 'warning', error: 'error', info: 'primary', celebrate: 'success' };

    var toast = document.createElement('div');
    toast.className = 'toast';
    toast.innerHTML = '<span class="toast-icon ' + bgMap[type] + '">' + iconMap[type] + '</span><span class="toast-msg">' + msg + '</span>';
    toast.addEventListener('click', function () { removeToast(toast); });
    toastContainer.appendChild(toast);

    var dismissTimer = setTimeout(function () { removeToast(toast); }, 4000);
    toast._dismissTimer = dismissTimer;
  }

  function removeToast(toast) {
    if (!toast || !toast.parentNode) return;
    clearTimeout(toast._dismissTimer);
    toast.style.animation = 'toastOut 0.15s ease forwards';
    setTimeout(function () {
      if (toast.parentNode) toast.parentNode.removeChild(toast);
    }, 180);
  }

  /* ===== Helpers ===== */

  function formatBytes(bytes) {
    if (bytes === 0) return '0 B';
    var units = ['B', 'KB', 'MB', 'GB'];
    var k = 1024;
    var i = Math.floor(Math.log(bytes) / Math.log(k));
    var val = (bytes / Math.pow(k, i)).toFixed(i === 0 ? 0 : 1);
    return val + ' ' + units[i];
  }

  function getPercentSaved(original, converted) {
    if (original <= 0) return 0;
    return ((original - converted) / original) * 100;
  }

  function getBaseName(filename) {
    var dotIndex = filename.lastIndexOf('.');
    return dotIndex > 0 ? filename.substring(0, dotIndex) : filename;
  }

  function isPNG(file) {
    return file.type === 'image/png';
  }

  function fileToDataUrl(file) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onload = function () { resolve(reader.result); };
      reader.onerror = function () { reject(new Error('Failed to read file')); };
      reader.readAsDataURL(file);
    });
  }

  function getTotalQueuedSize() {
    var total = 0;
    uploadedFiles.forEach(function (f) { total += f.size; });
    return total;
  }

  function animateValue(el, start, end, duration, formatter) {
    var startTime = null;
    formatter = formatter || function (v) { return String(v); };
    function step(timestamp) {
      if (!startTime) startTime = timestamp;
      var progress = Math.min((timestamp - startTime) / duration, 1);
      /* ease-out cubic */
      var eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = formatter(Math.round((end - start) * eased + start));
      if (progress < 1) {
        requestAnimationFrame(step);
      } else {
        el.textContent = formatter(end);
      }
    }
    requestAnimationFrame(step);
  }

  /* ===== Image Loading ===== */

  function loadImage(src) {
    return new Promise(function (resolve, reject) {
      var img = new Image();
      img.onload = function () { resolve(img); };
      img.onerror = function () { reject(new Error('Failed to load image')); };
      img.src = src;
    });
  }

  /* ===== Conversion Engine ===== */

  function calcDimensions(img) {
    var origW = img.naturalWidth;
    var origH = img.naturalHeight;
    var maxW = null;
    var maxH = null;

    if (resizeToggle.checked) {
      var w = parseInt(maxWidthInput.value, 10);
      var h = parseInt(maxHeightInput.value, 10);
      if (!isNaN(w) && w > 0) maxW = w;
      if (!isNaN(h) && h > 0) maxH = h;
    }

    var targetW = origW;
    var targetH = origH;

    if (maxW !== null && maxW < targetW) {
      targetH = Math.round(targetH * (maxW / targetW));
      targetW = maxW;
    }

    if (maxH !== null && maxH < targetH) {
      targetW = Math.round(targetW * (maxH / targetH));
      targetH = maxH;
    }

    if (targetW > origW) targetW = origW;
    if (targetH > origH) targetH = origH;

    return { width: targetW, height: targetH, origW: origW, origH: origH };
  }

  function convertImage(file, dataUrl) {
    return loadImage(dataUrl).then(function (img) {
      var dims = calcDimensions(img);

      var canvas = document.createElement('canvas');
      canvas.width = dims.width;
      canvas.height = dims.height;

      var ctx = canvas.getContext('2d');

      if (!preserveTransparency.checked && isPNG(file)) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, dims.width, dims.height);
      }

      ctx.drawImage(img, 0, 0, dims.width, dims.height);

      var quality = qualitySlider.value / 100;

      return new Promise(function (resolve, reject) {
        canvas.toBlob(function (blob) {
          if (!blob) {
            reject(new Error('Canvas toBlob returned null'));
            return;
          }
          var webpUrl = URL.createObjectURL(blob);
          resolve({
            file: file,
            blob: blob,
            originalSize: file.size,
            webpSize: blob.size,
            dataUrl: dataUrl,
            webpUrl: webpUrl,
            dims: dims
          });
        }, 'image/webp', quality);
      });
    });
  }

  /* ===== Batch Processing (parallel) ===== */

  function convertAll() {
    if (isConverting || uploadedFiles.length === 0) return;

    isConverting = true;
    cancelRequested = false;
    results.forEach(function (r) { if (r.webpUrl) URL.revokeObjectURL(r.webpUrl); });
    results = [];
    resultsList.innerHTML = '';
    convertBtn.disabled = true;
    reconvertBtn.disabled = true;

    uploadedFiles.forEach(function (file, i) {
      results.push({ file: file, status: 'pending' });
      addResultItem(file, i);
    });

    progressSection.hidden = false;
    summarySection.hidden = true;
    resultsSection.hidden = false;
    progressBar.style.width = '0%';
    progressText.textContent = '0 / ' + uploadedFiles.length;
    progressSpeed.textContent = '';
    updateDropZoneBadge();

    /* Smooth scroll to progress on mobile */
    progressSection.scrollIntoView({ behavior: 'smooth', block: 'start' });

    var completed = 0;
    var nextIndex = 0;
    var activeCount = 0;
    var totalCount = uploadedFiles.length;
    var startTime = Date.now();
    var totalConvertedBytes = 0;

    /* Show initial processing state */
    progressSpeed.textContent = 'Processing\u2026';

    function updateProgress() {
      var pct = totalCount > 0 ? Math.round((completed / totalCount) * 100) : 0;
      progressBar.style.width = pct + '%';
      progressText.textContent = completed + ' / ' + totalCount;

      var elapsed = (Date.now() - startTime) / 1000;
      if (elapsed > 0.5 && completed > 0 && totalConvertedBytes > 0) {
        var speed = totalConvertedBytes / elapsed;
        var unit = 'B/s';
        if (speed > 1024) { speed /= 1024; unit = 'KB/s'; }
        if (speed > 1024) { speed /= 1024; unit = 'MB/s'; }
        progressSpeed.textContent = '~' + speed.toFixed(1) + ' ' + unit;
      }
    }

    function onOneDone(index) {
      completed++;
      updateProgress();
      activeCount--;
      processNextBatch();
    }

    function launchConversion(idx) {
      results[idx].status = 'converting';
      updateResultItem(idx);
      convertSingleFile(idx).finally(function () {
        onOneDone(idx);
      });
    }

    function processNextBatch() {
      if (cancelRequested) {
        isConverting = false;
        progressSection.hidden = true;
        progressSpeed.textContent = '';
        showToast('Conversion cancelled', 'warning');
        showSummary();
        return;
      }

      while (activeCount < PARALLEL_LIMIT && nextIndex < totalCount) {
        launchConversion(nextIndex);
        nextIndex++;
        activeCount++;
      }

      if (activeCount === 0 && nextIndex >= totalCount) {
        isConverting = false;
        hasConverted = true;
        progressSection.hidden = true;
        progressSpeed.textContent = '';
        showToast('All done! ' + totalCount + ' file(s) optimised', 'celebrate');
        showSummary();
        summarySection.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }

    function convertSingleFile(index) {
      var file = uploadedFiles[index];
      return fileToDataUrl(file)
        .then(function (dataUrl) {
          if (cancelRequested) return;
          return convertImage(file, dataUrl);
        })
        .then(function (result) {
          if (cancelRequested) {
            results[index].status = 'error';
            results[index].error = 'Cancelled';
            updateResultItem(index);
            return;
          }
          results[index] = Object.assign({}, result, { status: 'done' });
          totalConvertedBytes += result.originalSize;
          updateResultItem(index);
        })
        .catch(function (err) {
          results[index].status = 'error';
          results[index].error = err.message;
          updateResultItem(index);
        });
    }

    processNextBatch();
  }

  function cancelConversion() {
    if (!isConverting) return;
    cancelRequested = true;
    cancelBtn.disabled = true;
  }

  /* ===== UI Rendering ===== */

  function addResultItem(file, index) {
    var li = document.createElement('li');
    li.className = 'result-item';
    li.id = 'result-' + index;

    var thumb = document.createElement('img');
    thumb.className = 'result-thumb';
    thumb.alt = file.name;

    var info = document.createElement('div');
    info.className = 'result-info';

    var nameEl = document.createElement('div');
    nameEl.className = 'result-name';
    nameEl.textContent = file.name;

    var dimsEl = document.createElement('div');
    dimsEl.className = 'result-dims';

    var sizesEl = document.createElement('div');
    sizesEl.className = 'result-sizes';

    var statusEl = document.createElement('div');
    statusEl.className = 'result-status';

    var actionsEl = document.createElement('div');
    actionsEl.className = 'result-actions';

    fileToDataUrl(file).then(function (dataUrl) {
      thumb.src = dataUrl;
    }).catch(function () {
      thumb.style.display = 'none';
    });

    info.appendChild(nameEl);
    info.appendChild(dimsEl);
    info.appendChild(sizesEl);

    li.appendChild(thumb);
    li.appendChild(info);
    li.appendChild(statusEl);
    li.appendChild(actionsEl);

    resultsList.appendChild(li);
  }

  function updateResultItem(index) {
    var r = results[index];
    var li = document.getElementById('result-' + index);
    if (!li) return;

    var statusEl = li.querySelector('.result-status');
    var sizesEl = li.querySelector('.result-sizes');
    var dimsEl = li.querySelector('.result-dims');
    var actionsEl = li.querySelector('.result-actions');

    if (r.status === 'pending') {
      statusEl.innerHTML = '<span class="status-spinner"></span> Queued';
      statusEl.className = 'result-status';
      sizesEl.textContent = formatBytes(r.file.size) + ' \u2014 waiting';
      dimsEl.textContent = '';
    } else if (r.status === 'converting') {
      statusEl.innerHTML = '<span class="status-spinner"></span> Converting';
      statusEl.className = 'result-status';
      sizesEl.textContent = formatBytes(r.file.size) + ' \u2014 processing';
      dimsEl.textContent = '';
    } else if (r.status === 'done') {
      var saved = getPercentSaved(r.originalSize, r.webpSize);
      var savedClass = saved >= 0 ? 'positive' : 'warning';
      var savedSign = saved >= 0 ? '-' : '+';
      var savedAbs = Math.abs(saved).toFixed(1);
      var note = saved < -1 ? ' (original may already be optimized)' : '';

      statusEl.textContent = 'Done';
      statusEl.className = 'result-status done';

      var dimLabel = r.dims.origW + '\u00d7' + r.dims.origH;
      if (r.dims.width !== r.dims.origW || r.dims.height !== r.dims.origH) {
        dimLabel += ' \u2192 ' + r.dims.width + '\u00d7' + r.dims.height;
      }
      /* Show source format */
      var fmt = r.file.type || '';
      if (fmt === 'image/png') fmt = 'PNG';
      else if (fmt === 'image/jpeg' || fmt === 'image/jpg') fmt = 'JPEG';
      else if (fmt === 'image/webp') fmt = 'WebP';
      else if (fmt) fmt = fmt.replace('image/', '').toUpperCase();
      if (fmt) dimLabel += ' \u00b7 ' + fmt + ' \u2192 WebP';
      dimsEl.textContent = dimLabel;

      sizesEl.innerHTML =
        formatBytes(r.originalSize) +
        ' <span class="result-arrow">&rarr;</span> ' +
        formatBytes(r.webpSize) +
        ' <span class="result-saved ' + savedClass + '">' +
        (saved >= 0 ? savedSign : '+') + savedAbs + '%' +
        '</span>';

      if (note) {
        var noteEl = document.createElement('span');
        noteEl.className = 'result-saved warning';
        noteEl.textContent = note;
        noteEl.style.marginLeft = '4px';
        sizesEl.appendChild(noteEl);
      }

      var downBtn = document.createElement('button');
      downBtn.className = 'btn btn-primary btn-sm';
      downBtn.textContent = 'Download';
      downBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        downloadOne(index);
      });

      var previewBtn2 = document.createElement('button');
      previewBtn2.className = 'btn btn-secondary btn-sm';
      previewBtn2.textContent = 'Preview';
      previewBtn2.addEventListener('click', function (e) {
        e.stopPropagation();
        showPreview(index);
      });

      actionsEl.innerHTML = '';
      actionsEl.appendChild(previewBtn2);
      actionsEl.appendChild(downBtn);
    } else if (r.status === 'error') {
      statusEl.textContent = 'Error';
      statusEl.className = 'result-status error';
      dimsEl.textContent = '';
      sizesEl.textContent = r.error || 'Conversion failed';
    }
  }

  function showSummary() {
    var doneResults = results.filter(function (r) { return r.status === 'done'; });
    if (doneResults.length === 0) return;

    var totalOriginal = 0;
    var totalConverted = 0;
    doneResults.forEach(function (r) {
      totalOriginal += r.originalSize;
      totalConverted += r.webpSize;
    });

    var totalSaved = getPercentSaved(totalOriginal, totalConverted);

    summaryCount.textContent = doneResults.length;
    summaryOriginal.textContent = formatBytes(totalOriginal);
    summaryConverted.textContent = formatBytes(totalConverted);
    summarySaved.textContent = (totalSaved >= 0 ? '-' : '+') + Math.abs(totalSaved).toFixed(1) + '% (' + formatBytes(Math.abs(totalOriginal - totalConverted)) + ')';

    /* Animate the file count */
    animateValue(summaryCount, 0, doneResults.length, 600, function (v) { return String(v); });

    summarySection.hidden = false;
    convertBtn.disabled = false;
    reconvertBtn.disabled = false;
    cancelBtn.disabled = false;
    updateDropZoneBadge();
  }

  /* ===== File Queue ===== */

  function updateDropZoneBadge() {
    if (uploadedFiles.length > 0 && !isConverting) {
      dropZoneBadge.hidden = false;
      dropZoneBadge.textContent = uploadedFiles.length + ' file' + (uploadedFiles.length > 1 ? 's' : '') + ' queued';
    } else {
      dropZoneBadge.hidden = true;
    }
  }

  function renderFileQueue() {
    fileQueueList.innerHTML = '';
    if (uploadedFiles.length === 0) {
      fileQueueSection.hidden = true;
      fileCountEl.textContent = '0';
      queueTotalSize.textContent = '';
      clearQueueBtn.hidden = true;
      return;
    }

    fileQueueSection.hidden = false;
    fileCountEl.textContent = uploadedFiles.length;
    queueTotalSize.textContent = 'Total: ' + formatBytes(getTotalQueuedSize());
    clearQueueBtn.hidden = uploadedFiles.length <= 1;

    uploadedFiles.forEach(function (file, i) {
      var li = document.createElement('li');
      li.className = 'file-queue-item';

      var thumb = document.createElement('img');
      thumb.className = 'file-queue-thumb';
      thumb.alt = file.name;

      fileToDataUrl(file).then(function (url) { thumb.src = url; }).catch(function () {});

      var nameSpan = document.createElement('span');
      nameSpan.className = 'file-queue-name';
      nameSpan.textContent = file.name;

      var sizeSpan = document.createElement('span');
      sizeSpan.className = 'file-queue-size';
      sizeSpan.textContent = formatBytes(file.size);

      var estSpan = document.createElement('span');
      estSpan.className = 'file-queue-estimate';
      var quality = qualitySlider.value / 100;
      var estBytes = Math.round(file.size * (quality * 0.6 + 0.2));
      estSpan.textContent = '\u2248 ' + formatBytes(Math.max(estBytes, file.size * 0.1));

      var removeBtn = document.createElement('button');
      removeBtn.className = 'file-queue-remove';
      removeBtn.innerHTML = '&times;';
      removeBtn.title = 'Remove';
      removeBtn.addEventListener('click', function () {
        removeFile(i);
      });

      li.appendChild(thumb);
      li.appendChild(nameSpan);
      li.appendChild(estSpan);
      li.appendChild(sizeSpan);
      li.appendChild(removeBtn);
      fileQueueList.appendChild(li);
    });
  }

  function renderFileQueueEstimates() {
    if (uploadedFiles.length === 0) return;
    var quality = qualitySlider.value / 100;
    var items = fileQueueList.querySelectorAll('.file-queue-item');
    for (var i = 0; i < items.length && i < uploadedFiles.length; i++) {
      var estEl = items[i].querySelector('.file-queue-estimate');
      if (estEl) {
        var estBytes = Math.round(uploadedFiles[i].size * (quality * 0.6 + 0.2));
        estEl.textContent = '\u2248 ' + formatBytes(Math.max(estBytes, uploadedFiles[i].size * 0.1));
      }
    }
  }

  function removeFile(index) {
    if (isConverting) return;
    uploadedFiles.splice(index, 1);
    renderFileQueue();
    updateDropZoneBadge();
    onFilesChanged();
  }

  function clearAllQueue() {
    if (isConverting) return;
    uploadedFiles = [];
    renderFileQueue();
    updateDropZoneBadge();
    onFilesChanged();
  }

  /* ===== Download ===== */

  function downloadOne(index) {
    var r = results[index];
    if (!r || r.status !== 'done') return;

    var name = getBaseName(r.file.name) + '.webp';
    var a = document.createElement('a');
    a.href = r.webpUrl;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }

  function downloadAll() {
    var doneResults = results.filter(function (r) { return r.status === 'done'; });
    if (doneResults.length === 0) {
      showToast('No converted files to download', 'warning');
      return;
    }
    doneResults.forEach(function (item, i) {
      setTimeout(function () {
        var idx = results.indexOf(item);
        if (idx !== -1) downloadOne(idx);
      }, i * 300);
    });
    showToast('Downloading ' + doneResults.length + ' file(s)', 'success');
  }

  /* ===== Preview ===== */

  function showPreview(index) {
    var r = results[index];
    if (!r || r.status !== 'done') return;

    previewIndex = index;
    updatePreviewContent();
    /* Compensate scrollbar width to prevent layout shift */
    var scrollbarW = window.innerWidth - document.documentElement.clientWidth;
    document.documentElement.style.setProperty('--scrollbar-width', scrollbarW + 'px');
    previewModal.classList.add('visible');
    document.body.classList.add('modal-open');
  }

  function updatePreviewContent() {
    var r = results[previewIndex];
    if (!r) return;

    var filename = getBaseName(r.file.name) + '.webp';
    previewTitle.textContent = filename;

    previewOriginal.src = r.dataUrl;
    previewWebp.src = r.webpUrl;
    previewOriginalLabel.textContent = 'Original \u2014 ' + r.dims.origW + '\u00d7' + r.dims.origH + ' \u00b7 ' + formatBytes(r.originalSize);
    previewWebpLabel.textContent = 'WebP \u2014 ' + r.dims.width + '\u00d7' + r.dims.height + ' \u00b7 ' + formatBytes(r.webpSize);

    /* Reset slider to center */
    previewWebp.style.clipPath = 'inset(0 50% 0 0)';
    sliderHandle.style.left = '50%';

    /* Update nav buttons */
    var doneResults = results.filter(function (x) { return x.status === 'done'; });
    var currentDoneIdx = doneResults.indexOf(r);
    modalPrev.disabled = currentDoneIdx <= 0;
    modalNext.disabled = currentDoneIdx >= doneResults.length - 1;
  }

  function navigatePreview(direction) {
    var doneResults = results.filter(function (x) { return x.status === 'done'; });
    if (doneResults.length === 0) return;

    var currentDoneIdx = doneResults.indexOf(results[previewIndex]);
    var newDoneIdx = currentDoneIdx + direction;
    if (newDoneIdx < 0 || newDoneIdx >= doneResults.length) return;

    previewIndex = results.indexOf(doneResults[newDoneIdx]);
    updatePreviewContent();
  }

  function hidePreview() {
    previewModal.classList.remove('visible');
    document.body.classList.remove('modal-open');
  }

  /* Comparison Slider */

  (function initSlider() {
    var track = document.querySelector('.comparison-slider-track');
    if (!track) return;
    var dragging = false;

    function moveSlider(clientX) {
      var rect = track.getBoundingClientRect();
      var x = clientX - rect.left;
      var pct = Math.max(2, Math.min(98, (x / rect.width) * 100));
      var right = 100 - pct;
      previewWebp.style.clipPath = 'inset(0 ' + right + '% 0 0)';
      sliderHandle.style.left = pct + '%';
    }

    track.addEventListener('mousedown', function (e) {
      dragging = true;
      moveSlider(e.clientX);
      e.preventDefault();
    });

    track.addEventListener('touchstart', function (e) {
      dragging = true;
      moveSlider(e.touches[0].clientX);
    }, { passive: true });

    document.addEventListener('mousemove', function (e) {
      if (!dragging) return;
      moveSlider(e.clientX);
    });

    document.addEventListener('touchmove', function (e) {
      if (!dragging) return;
      moveSlider(e.touches[0].clientX);
    }, { passive: true });

    document.addEventListener('mouseup', function () { dragging = false; });
    document.addEventListener('touchend', function () { dragging = false; });
  })();

  /* ===== File Upload Handling ===== */

  function isValidImage(file) {
    if (file.type && file.type.startsWith('image/')) return true;
    var name = file.name.toLowerCase();
    return /\.(jpe?g|png|webp|gif|bmp|svg\+xml|tiff?)$/i.test(name);
  }

  function handleFiles(files) {
    if (!files || files.length === 0) return;
    if (isConverting) {
      showToast('Wait for current conversion to finish', 'warning');
      return;
    }

    var validFiles = [];
    var invalidFiles = [];

    Array.from(files).forEach(function (f) {
      if (isValidImage(f)) {
        validFiles.push(f);
      } else {
        invalidFiles.push(f.name);
      }
    });

    if (invalidFiles.length > 0) {
      showToast('Skipped ' + invalidFiles.length + ' unsupported file(s)', 'warning');
    }

    if (validFiles.length > 0) {
      uploadedFiles = uploadedFiles.concat(validFiles);
      renderFileQueue();
      updateDropZoneBadge();
      onFilesChanged();
      showToast('Added ' + validFiles.length + ' file(s)', 'success');

      /* Pro tip: show on first batch of 3+ files */
      if (uploadedFiles.length >= 3 && !hasConverted) {
        setTimeout(function () {
          showToast('Tip: Press Ctrl+V to paste images from clipboard', 'info');
        }, 600);
      }
    }
  }

  function onFilesChanged() {
    if (uploadedFiles.length > 0) {
      settingsSection.classList.add('active');
      convertBtn.disabled = false;
      var label = uploadedFiles.length + ' file' + (uploadedFiles.length > 1 ? 's' : '');
      convertBtn.textContent = 'Convert ' + label + ' to WebP';
      convertBtn.classList.add('convert-btn-ready');
    } else {
      settingsSection.classList.remove('active');
      convertBtn.disabled = true;
      convertBtn.textContent = 'Convert to WebP';
      convertBtn.classList.remove('convert-btn-ready');
    }
    updateDropZoneBadge();
    if (!isConverting && !hasConverted) {
      summarySection.hidden = true;
      resultsSection.hidden = true;
      progressSection.hidden = true;
    }
  }

  function resetAll() {
    results.forEach(function (r) {
      if (r.webpUrl) URL.revokeObjectURL(r.webpUrl);
    });

    uploadedFiles = [];
    results = [];
    hasConverted = false;
    cancelRequested = false;

    resultsList.innerHTML = '';
    renderFileQueue();
    updateDropZoneBadge();
    progressSection.hidden = true;
    summarySection.hidden = true;
    resultsSection.hidden = true;
    previewModal.classList.remove('visible');
    document.body.classList.remove('modal-open');
    fileInput.value = '';

    onFilesChanged();
  }

  /* ===== ClipBoard Paste ===== */

  document.addEventListener('paste', function (e) {
    if (isConverting) return;
    /* Don't intercept paste when user is focused on an input or textarea */
    var activeTag = document.activeElement && document.activeElement.tagName;
    if (activeTag === 'INPUT' || activeTag === 'TEXTAREA') return;

    var items = e.clipboardData && e.clipboardData.items;
    if (!items) return;

    var imageFiles = [];
    Array.from(items).forEach(function (item) {
      if (item.type && item.type.startsWith('image/')) {
        var file = item.getAsFile();
        if (file) imageFiles.push(file);
      }
    });

    if (imageFiles.length > 0) {
      e.preventDefault();
      handleFiles(imageFiles);
    }
  });

  /* ===== Drag & Drop Events ===== */

  function preventDefaults(e) {
    e.preventDefault();
    e.stopPropagation();
  }

  ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(function (eventName) {
    document.body.addEventListener(eventName, preventDefaults, false);
  });

  dropZone.addEventListener('dragenter', function () {
    dropZone.classList.add('drag-over');
  });

  dropZone.addEventListener('dragover', function () {
    dropZone.classList.add('drag-over');
  });

  dropZone.addEventListener('dragleave', function (e) {
    if (!dropZone.contains(e.relatedTarget)) {
      dropZone.classList.remove('drag-over');
    }
  });

  dropZone.addEventListener('drop', function (e) {
    dropZone.classList.remove('drag-over');
    var dt = e.dataTransfer;
    if (dt && dt.files) {
      handleFiles(dt.files);
    }
  });

  dropZone.addEventListener('click', function (e) {
    if (e.target.closest('label, button')) return;
    fileInput.click();
  });

  dropZone.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      fileInput.click();
    }
  });

  fileInput.addEventListener('change', function () {
    handleFiles(fileInput.files);
    fileInput.value = '';
  });

  /* ===== Settings Events ===== */

  qualitySlider.addEventListener('input', function () {
    qualityValue.textContent = qualitySlider.value + '%';
    updatePresetHighlight(parseInt(qualitySlider.value, 10));
    saveSettings();
    /* Update estimated sizes in queue while not converting */
    if (!isConverting && uploadedFiles.length > 0) {
      renderFileQueueEstimates();
    }
  });

  presetBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var val = parseInt(btn.dataset.quality, 10);
      qualitySlider.value = val;
      qualityValue.textContent = val + '%';
      updatePresetHighlight(val);
      saveSettingsImmediate();
      if (!isConverting && uploadedFiles.length > 0) {
        renderFileQueueEstimates();
      }
    });
  });

  resizeToggle.addEventListener('change', function () {
    if (resizeToggle.checked) {
      resizeControls.classList.remove('hidden');
    } else {
      resizeControls.classList.add('hidden');
    }
    saveSettingsImmediate();
  });

  maxWidthInput.addEventListener('change', saveSettings);
  maxHeightInput.addEventListener('change', saveSettings);
  preserveTransparency.addEventListener('change', saveSettingsImmediate);

  /* ===== Button Events ===== */

  /* Click delegation on results list to open preview */
  resultsList.addEventListener('click', function (e) {
    /* Ignore clicks on buttons inside results */
    if (e.target.closest('button')) return;
    var item = e.target.closest('.result-item');
    if (!item) return;
    var id = item.id;
    if (!id || id.indexOf('result-') !== 0) return;
    var idx = parseInt(id.replace('result-', ''), 10);
    showPreview(idx);
  });

  convertBtn.addEventListener('click', function () {
    if (!isConverting && uploadedFiles.length > 0) {
      saveSettingsImmediate();
      convertAll();
    }
  });

  reconvertBtn.addEventListener('click', function () {
    if (!isConverting && uploadedFiles.length > 0) {
      saveSettingsImmediate();
      convertAll();
    }
  });

  cancelBtn.addEventListener('click', cancelConversion);
  downloadAllBtn.addEventListener('click', downloadAll);

  clearBtn.addEventListener('click', function () {
    if (isConverting) return;
    resetAll();
  });

  clearQueueBtn.addEventListener('click', clearAllQueue);

  /* ===== Keyboard shortcuts ===== */

  document.addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      if (!isConverting && uploadedFiles.length > 0 && !convertBtn.disabled) {
        e.preventDefault();
        saveSettingsImmediate();
        convertAll();
      }
    }

    if (e.key === 'Escape') {
      if (previewModal.classList.contains('visible')) {
        hidePreview();
        return;
      }
      if (isConverting) {
        cancelConversion();
        return;
      }
    }

    if (!previewModal.classList.contains('visible')) return;

    if (e.key === 'ArrowLeft') { e.preventDefault(); navigatePreview(-1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); navigatePreview(1); }
  });

  /* ===== Modal Events ===== */

  modalClose.addEventListener('click', hidePreview);
  modalPrev.addEventListener('click', function () { navigatePreview(-1); });
  modalNext.addEventListener('click', function () { navigatePreview(1); });

  themeToggle.addEventListener('click', toggleTheme);

  previewModal.addEventListener('click', function (e) {
    if (e.target === previewModal) {
      hidePreview();
    }
  });

  /* ===== Init ===== */
  loadTheme();
  loadSettings();

})();
