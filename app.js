(function () {
  'use strict';

  // DOM elements
  const dropzone = document.getElementById('dropzone');
  const fileInput = document.getElementById('file-input');
  const workspace = document.getElementById('workspace');
  const trackNameEl = document.getElementById('track-name');
  const trackDetailsEl = document.getElementById('track-details');
  const changeFileBtn = document.getElementById('change-file-btn');

  const waveformWrap = document.getElementById('waveform-wrap');
  const waveformCanvas = document.getElementById('waveform-canvas');
  const waveformLoading = document.getElementById('waveform-loading');
  const playheadEl = document.getElementById('playhead');
  const loopRegionEl = document.getElementById('loop-region');
  const trimMaskLeftEl = document.getElementById('trim-mask-left');
  const trimMaskRightEl = document.getElementById('trim-mask-right');
  const trimHandleStartEl = document.getElementById('trim-handle-start');
  const trimHandleEndEl = document.getElementById('trim-handle-end');
  const trimStartInput = document.getElementById('trim-start-input');
  const trimEndInput = document.getElementById('trim-end-input');
  const setStartBtn = document.getElementById('set-start-btn');
  const setEndBtn = document.getElementById('set-end-btn');
  const trimFadeCheckbox = document.getElementById('trim-fade-checkbox');
  const resetTrimBtn = document.getElementById('reset-trim-btn');

  const currentTimeEl = document.getElementById('current-time');
  const totalTimeEl = document.getElementById('total-time');
  const effectiveDurationEl = document.getElementById('effective-duration');

  const playBtn = document.getElementById('play-btn');
  const playIcon = document.getElementById('play-icon');
  const pauseIcon = document.getElementById('pause-icon');
  const backBtn = document.getElementById('back-btn');
  const fwdBtn = document.getElementById('fwd-btn');
  const loopBtn = document.getElementById('loop-btn');
  const abBtn = document.getElementById('ab-btn');
  const abClearBtn = document.getElementById('ab-clear-btn');
  const volumeSlider = document.getElementById('volume-slider');

  const speedSlider = document.getElementById('speed-slider');
  const speedValueEl = document.getElementById('speed-value');
  const speedPercentEl = document.getElementById('speed-percent');
  const presetBtns = Array.from(document.querySelectorAll('.preset-btn'));

  const preservePitchCheckbox = document.getElementById('preserve-pitch');
  const reverbSlider = document.getElementById('reverb-slider');
  const reverbValueEl = document.getElementById('reverb-value');

  const exportBtn = document.getElementById('export-btn');
  const exportBtnLabel = document.getElementById('export-btn-label');
  const exportProgressWrap = document.getElementById('export-progress-wrap');
  const exportProgressFill = document.getElementById('export-progress-fill');
  const exportStatusEl = document.getElementById('export-status');

  // State
  const audioEl = new Audio();
  audioEl.crossOrigin = 'anonymous';
  audioEl.preload = 'auto';

  let audioCtx = null;
  let mediaSourceNode = null;
  let dryGainNode = null;
  let wetGainNode = null;
  let convolverNode = null;
  let masterGainNode = null;

  let currentObjectUrl = null;
  let currentFile = null;
  let decodedBuffer = null;
  let peaks = null;

  let speed = 1.0;
  let preservePitch = true;
  let reverbWet = 0;
  let isLooping = false;
  let loopA = null;
  let loopB = null;
  let trimStart = 0;
  let trimEnd = 0;
  let isExporting = false;
  let rafId = null;

  function formatTime(sec) {
    if (!Number.isFinite(sec) || sec < 0) return '0:00';
    const total = Math.floor(sec);
    const hrs = Math.floor(total / 3600);
    const mins = Math.floor((total % 3600) / 60);
    const secs = total % 60;
    const pad = (n) => String(n).padStart(2, '0');
    return hrs > 0 ? `${hrs}:${pad(mins)}:${pad(secs)}` : `${mins}:${pad(secs)}`;
  }

  function formatTimePrecise(sec) {
    if (!Number.isFinite(sec) || sec < 0) return '0:00.0';
    const mins = Math.floor(sec / 60);
    const rem = sec - mins * 60;
    const whole = Math.floor(rem);
    const tenths = Math.floor((rem - whole) * 10);
    return `${mins}:${String(whole).padStart(2, '0')}.${tenths}`;
  }

  function parseTimeString(str) {
    const clean = str.trim();
    if (!clean) return NaN;
    const parts = clean.split(':').map((p) => parseFloat(p));
    if (parts.some((n) => Number.isNaN(n) || n < 0)) return NaN;
    if (parts.length === 1) return parts[0];
    if (parts.length === 2) return parts[0] * 60 + parts[1];
    if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
    return NaN;
  }

  function getTrackDuration() {
    if (decodedBuffer && Number.isFinite(decodedBuffer.duration)) return decodedBuffer.duration;
    if (Number.isFinite(audioEl.duration)) return audioEl.duration;
    return 0;
  }

  function isTrimmed() {
    const dur = getTrackDuration();
    if (dur <= 0) return false;
    return trimStart > 0.05 || (trimEnd > 0 && trimEnd < dur - 0.05);
  }

  function updateTrimUI() {
    const dur = getTrackDuration();
    if (dur <= 0) return;

    const startPct = Math.min(100, Math.max(0, (trimStart / dur) * 100));
    const endPct = Math.min(100, Math.max(0, (trimEnd / dur) * 100));

    trimMaskLeftEl.style.width = `${startPct}%`;
    trimMaskRightEl.style.width = `${Math.max(0, 100 - endPct)}%`;
    trimHandleStartEl.style.left = `${startPct}%`;
    trimHandleEndEl.style.left = `${endPct}%`;

    if (document.activeElement !== trimStartInput) {
      trimStartInput.value = formatTimePrecise(trimStart);
    }
    if (document.activeElement !== trimEndInput) {
      trimEndInput.value = formatTimePrecise(trimEnd);
    }

    resetTrimBtn.classList.toggle('hidden', !isTrimmed());
    updateEffectiveDuration();
  }

  function setTrimRange(newStart, newEnd) {
    const dur = getTrackDuration();
    if (dur <= 0) return;
    const minGap = Math.min(0.2, dur * 0.5);
    let s = Math.max(0, Math.min(dur - minGap, newStart));
    let e = Math.max(s + minGap, Math.min(dur, newEnd));
    trimStart = s;
    trimEnd = e;
    updateTrimUI();
  }

  function ensureAudioGraph() {
    if (audioCtx) return;
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    audioCtx = new AudioContextClass();

    mediaSourceNode = audioCtx.createMediaElementSource(audioEl);
    dryGainNode = audioCtx.createGain();
    wetGainNode = audioCtx.createGain();
    convolverNode = audioCtx.createConvolver();
    masterGainNode = audioCtx.createGain();

    convolverNode.buffer = window.TempoDSP.createReverbImpulse(audioCtx, 2.2, 2.6);

    mediaSourceNode.connect(dryGainNode);
    dryGainNode.connect(masterGainNode);

    mediaSourceNode.connect(convolverNode);
    convolverNode.connect(wetGainNode);
    wetGainNode.connect(masterGainNode);

    masterGainNode.connect(audioCtx.destination);
    applyReverbLevel();
    applyVolume();
  }

  function applyPlaybackRate() {
    audioEl.playbackRate = speed;
    if ('preservesPitch' in audioEl) audioEl.preservesPitch = preservePitch;
    if ('mozPreservesPitch' in audioEl) audioEl.mozPreservesPitch = preservePitch;
    if ('webkitPreservesPitch' in audioEl) audioEl.webkitPreservesPitch = preservePitch;

    speedSlider.value = speed.toFixed(2);
    speedValueEl.textContent = `${speed.toFixed(2)}×`;
    speedPercentEl.textContent = `${Math.round(speed * 100)}%`;

    presetBtns.forEach((btn) => {
      const val = parseFloat(btn.dataset.speed);
      btn.classList.toggle('active', Math.abs(val - speed) < 0.005);
    });

    updateEffectiveDuration();
  }

  function updateEffectiveDuration() {
    const dur = getTrackDuration();
    if (Number.isFinite(dur) && dur > 0) {
      const activeSpan = trimEnd > trimStart ? trimEnd - trimStart : dur;
      const adjusted = activeSpan / speed;
      if (isTrimmed()) {
        effectiveDurationEl.textContent = `Trimmed: ${formatTime(activeSpan)} → ${formatTime(adjusted)} at ${speed.toFixed(2)}×`;
      } else {
        effectiveDurationEl.textContent = `Adjusted length: ${formatTime(adjusted)}`;
      }
    }
  }

  function applyReverbLevel() {
    reverbValueEl.textContent = `${Math.round((reverbWet / 0.75) * 100)}%`;
    if (!dryGainNode || !wetGainNode) return;
    dryGainNode.gain.value = 1 - reverbWet * 0.45;
    wetGainNode.gain.value = reverbWet;
  }

  function applyVolume() {
    const vol = parseFloat(volumeSlider.value);
    if (masterGainNode) {
      masterGainNode.gain.value = vol;
    } else {
      audioEl.volume = vol;
    }
  }

  function setSpeed(newSpeed) {
    speed = Math.min(3.0, Math.max(0.10, Math.round(newSpeed * 100) / 100));
    applyPlaybackRate();
  }

  // Waveform extraction & rendering
  function computePeaks(audioBuffer, numBars) {
    const ch0 = audioBuffer.getChannelData(0);
    const ch1 = audioBuffer.numberOfChannels > 1 ? audioBuffer.getChannelData(1) : null;
    const blockSize = Math.max(1, Math.floor(ch0.length / numBars));
    const result = new Float32Array(numBars);

    for (let i = 0; i < numBars; i++) {
      const start = i * blockSize;
      const end = Math.min(ch0.length, start + blockSize);
      let max = 0;
      const step = Math.max(1, Math.floor((end - start) / 64));
      for (let j = start; j < end; j += step) {
        let v = Math.abs(ch0[j]);
        if (ch1) v = Math.max(v, Math.abs(ch1[j]));
        if (v > max) max = v;
      }
      result[i] = max;
    }
    return result;
  }

  function drawWaveform() {
    const rect = waveformWrap.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    const width = Math.max(1, Math.floor(rect.width));
    const height = Math.max(1, Math.floor(rect.height));

    if (waveformCanvas.width !== width * dpr || waveformCanvas.height !== height * dpr) {
      waveformCanvas.width = width * dpr;
      waveformCanvas.height = height * dpr;
    }

    const ctx = waveformCanvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    if (!peaks) return;

    const progress = audioEl.duration > 0 ? audioEl.currentTime / audioEl.duration : 0;
    const barCount = peaks.length;
    const gap = 1.5;
    const barWidth = Math.max(1.5, (width - gap * barCount) / barCount);
    const midY = height / 2;

    for (let i = 0; i < barCount; i++) {
      const x = i * (barWidth + gap);
      const amp = Math.max(0.04, peaks[i]);
      const barHeight = amp * (height * 0.84);
      const isPlayed = i / barCount <= progress;

      ctx.fillStyle = isPlayed ? '#f59e0b' : 'rgba(255, 255, 255, 0.22)';
      ctx.beginPath();
      ctx.roundRect(x, midY - barHeight / 2, barWidth, barHeight, 2);
      ctx.fill();
    }
  }

  function updatePlayhead() {
    const dur = audioEl.duration || 0;
    const cur = audioEl.currentTime || 0;

    // Enforce A-B loop if active
    if (loopA !== null && loopB !== null && !audioEl.paused && cur >= loopB) {
      audioEl.currentTime = loopA;
    } else if (trimEnd > trimStart && !audioEl.paused && cur >= trimEnd) {
      // Enforce trim end boundary
      if (isLooping) {
        audioEl.currentTime = trimStart;
      } else {
        audioEl.pause();
        audioEl.currentTime = trimEnd;
      }
    }

    const pct = dur > 0 ? Math.min(100, Math.max(0, (audioEl.currentTime / dur) * 100)) : 0;
    playheadEl.style.left = `${pct}%`;
    currentTimeEl.textContent = formatTime(audioEl.currentTime);
    drawWaveform();

    if (!audioEl.paused) {
      rafId = requestAnimationFrame(updatePlayhead);
    }
  }

  function updateLoopRegionUI() {
    const dur = audioEl.duration || (decodedBuffer ? decodedBuffer.duration : 0);
    if (loopA !== null && loopB !== null && dur > 0) {
      const left = (loopA / dur) * 100;
      const width = ((loopB - loopA) / dur) * 100;
      loopRegionEl.style.left = `${left}%`;
      loopRegionEl.style.width = `${width}%`;
      loopRegionEl.classList.remove('hidden');
      abBtn.classList.add('active');
      abBtn.querySelector('span').textContent = 'A–B On';
      abClearBtn.classList.remove('hidden');
    } else if (loopA !== null && dur > 0) {
      const left = (loopA / dur) * 100;
      loopRegionEl.style.left = `${left}%`;
      loopRegionEl.style.width = '2px';
      loopRegionEl.classList.remove('hidden');
      abBtn.classList.add('active');
      abBtn.querySelector('span').textContent = 'Set B';
      abClearBtn.classList.remove('hidden');
    } else {
      loopRegionEl.classList.add('hidden');
      abBtn.classList.remove('active');
      abBtn.querySelector('span').textContent = 'A–B';
      abClearBtn.classList.add('hidden');
    }
  }

  function clearABLoop() {
    loopA = null;
    loopB = null;
    updateLoopRegionUI();
  }

  function syncPlayButton() {
    const playing = !audioEl.paused;
    playIcon.classList.toggle('hidden', playing);
    pauseIcon.classList.toggle('hidden', !playing);
    playBtn.setAttribute('aria-label', playing ? 'Pause' : 'Play');
  }

  async function loadAudioFile(file) {
    if (!file) return;
    currentFile = file;

    // Reset playback & A-B loop
    audioEl.pause();
    clearABLoop();
    if (currentObjectUrl) URL.revokeObjectURL(currentObjectUrl);
    currentObjectUrl = URL.createObjectURL(file);
    audioEl.src = currentObjectUrl;
    audioEl.load();

    trackNameEl.textContent = file.name;
    trackDetailsEl.textContent = `${(file.size / (1024 * 1024)).toFixed(2)} MB · Decoding…`;

    dropzone.classList.add('hidden');
    workspace.classList.remove('hidden');
    waveformLoading.classList.remove('hidden');
    exportBtn.disabled = true;

    applyPlaybackRate();
    syncPlayButton();

    try {
      const arrayBuf = await file.arrayBuffer();
      const decodeCtx = new (window.AudioContext || window.webkitAudioContext)();
      decodedBuffer = await decodeCtx.decodeAudioData(arrayBuf);
      await decodeCtx.close();

      const chLabel = decodedBuffer.numberOfChannels === 1 ? 'Mono' : 'Stereo';
      const srKhz = (decodedBuffer.sampleRate / 1000).toFixed(1);
      trackDetailsEl.textContent = `${formatTime(decodedBuffer.duration)} · ${srKhz} kHz · ${chLabel}`;
      totalTimeEl.textContent = formatTime(decodedBuffer.duration);
      trimStart = 0;
      trimEnd = decodedBuffer.duration;
      updateTrimUI();

      peaks = computePeaks(decodedBuffer, 160);
      waveformLoading.classList.add('hidden');
      exportBtn.disabled = false;
      drawWaveform();
    } catch (err) {
      console.error('Decode error:', err);
      waveformLoading.textContent = 'Could not decode waveform (playback still available)';
      exportBtn.disabled = true;
    }
  }

  // File upload handlers
  dropzone.addEventListener('click', () => fileInput.click());
  dropzone.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      fileInput.click();
    }
  });
  changeFileBtn.addEventListener('click', () => fileInput.click());

  fileInput.addEventListener('change', (e) => {
    if (e.target.files && e.target.files[0]) {
      loadAudioFile(e.target.files[0]);
      fileInput.value = '';
    }
  });

  ['dragenter', 'dragover'].forEach((evt) => {
    window.addEventListener(evt, (e) => {
      e.preventDefault();
      dropzone.classList.add('drag-over');
    });
  });

  ['dragleave', 'drop'].forEach((evt) => {
    window.addEventListener(evt, (e) => {
      e.preventDefault();
      dropzone.classList.remove('drag-over');
    });
  });

  window.addEventListener('drop', (e) => {
    const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
    if (file) loadAudioFile(file);
  });

  // Playback controls
  async function togglePlay() {
    if (!currentFile) return;
    ensureAudioGraph();
    if (audioCtx.state === 'suspended') {
      await audioCtx.resume();
    }
    if (audioEl.paused) {
      if (trimEnd > trimStart && (audioEl.currentTime < trimStart || audioEl.currentTime >= trimEnd - 0.05)) {
        audioEl.currentTime = trimStart;
      }
      applyPlaybackRate();
      await audioEl.play();
    } else {
      audioEl.pause();
    }
  }

  playBtn.addEventListener('click', togglePlay);
  backBtn.addEventListener('click', () => {
    if (!Number.isFinite(audioEl.duration)) return;
    audioEl.currentTime = Math.max(0, audioEl.currentTime - 5);
    updatePlayhead();
  });
  fwdBtn.addEventListener('click', () => {
    if (!Number.isFinite(audioEl.duration)) return;
    audioEl.currentTime = Math.min(audioEl.duration, audioEl.currentTime + 5);
    updatePlayhead();
  });

  loopBtn.addEventListener('click', () => {
    isLooping = !isLooping;
    audioEl.loop = isLooping;
    loopBtn.classList.toggle('active', isLooping);
    loopBtn.setAttribute('aria-pressed', String(isLooping));
  });

  abBtn.addEventListener('click', () => {
    if (!Number.isFinite(audioEl.duration)) return;
    if (loopA === null) {
      loopA = audioEl.currentTime;
    } else if (loopB === null) {
      if (audioEl.currentTime > loopA + 0.2) {
        loopB = audioEl.currentTime;
        audioEl.currentTime = loopA;
      } else {
        loopA = audioEl.currentTime;
      }
    } else {
      loopA = audioEl.currentTime;
      loopB = null;
    }
    updateLoopRegionUI();
  });

  abClearBtn.addEventListener('click', clearABLoop);

  volumeSlider.addEventListener('input', applyVolume);

  // Waveform seeking & trim handle dragging
  let isScrubbing = false;
  let draggingTrim = null; // 'start' | 'end' | null

  function timeFromPointer(e) {
    const dur = getTrackDuration();
    if (!Number.isFinite(dur) || dur <= 0) return 0;
    const rect = waveformWrap.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    return ratio * dur;
  }

  function seekFromPointer(e) {
    const dur = audioEl.duration;
    if (!Number.isFinite(dur) || dur <= 0) return;
    audioEl.currentTime = timeFromPointer(e);
    updatePlayhead();
  }

  trimHandleStartEl.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    draggingTrim = 'start';
    trimHandleStartEl.classList.add('dragging');
    trimHandleStartEl.setPointerCapture(e.pointerId);
  });

  trimHandleEndEl.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    draggingTrim = 'end';
    trimHandleEndEl.classList.add('dragging');
    trimHandleEndEl.setPointerCapture(e.pointerId);
  });

  [trimHandleStartEl, trimHandleEndEl].forEach((handle) => {
    handle.addEventListener('pointermove', (e) => {
      if (!draggingTrim) return;
      e.stopPropagation();
      const t = timeFromPointer(e);
      if (draggingTrim === 'start') {
        setTrimRange(Math.min(t, trimEnd - 0.2), trimEnd);
      } else {
        setTrimRange(trimStart, Math.max(t, trimStart + 0.2));
      }
    });

    handle.addEventListener('pointerup', (e) => {
      if (!draggingTrim) return;
      e.stopPropagation();
      handle.classList.remove('dragging');
      handle.releasePointerCapture(e.pointerId);
      draggingTrim = null;
    });
  });

  waveformWrap.addEventListener('pointerdown', (e) => {
    if (draggingTrim) return;
    isScrubbing = true;
    waveformWrap.setPointerCapture(e.pointerId);
    seekFromPointer(e);
  });

  waveformWrap.addEventListener('pointermove', (e) => {
    if (isScrubbing) seekFromPointer(e);
  });

  waveformWrap.addEventListener('pointerup', (e) => {
    if (!isScrubbing) return;
    isScrubbing = false;
    waveformWrap.releasePointerCapture(e.pointerId);
  });

  // Trim control bar inputs & buttons
  setStartBtn.addEventListener('click', () => {
    const dur = getTrackDuration();
    if (dur <= 0) return;
    const t = Math.min(audioEl.currentTime, trimEnd - 0.2);
    setTrimRange(Math.max(0, t), trimEnd);
  });

  setEndBtn.addEventListener('click', () => {
    const dur = getTrackDuration();
    if (dur <= 0) return;
    const t = Math.max(audioEl.currentTime, trimStart + 0.2);
    setTrimRange(trimStart, Math.min(dur, t));
  });

  trimStartInput.addEventListener('change', () => {
    const val = parseTimeString(trimStartInput.value);
    if (!Number.isNaN(val)) {
      setTrimRange(Math.min(val, trimEnd - 0.2), trimEnd);
    } else {
      updateTrimUI();
    }
  });

  trimEndInput.addEventListener('change', () => {
    const val = parseTimeString(trimEndInput.value);
    if (!Number.isNaN(val)) {
      setTrimRange(trimStart, Math.max(val, trimStart + 0.2));
    } else {
      updateTrimUI();
    }
  });

  resetTrimBtn.addEventListener('click', () => {
    const dur = getTrackDuration();
    if (dur <= 0) return;
    setTrimRange(0, dur);
  });

  // Audio element events
  audioEl.addEventListener('play', () => {
    syncPlayButton();
    cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(updatePlayhead);
  });

  audioEl.addEventListener('pause', () => {
    syncPlayButton();
    cancelAnimationFrame(rafId);
    updatePlayhead();
  });

  audioEl.addEventListener('ended', () => {
    syncPlayButton();
    cancelAnimationFrame(rafId);
    updatePlayhead();
  });

  audioEl.addEventListener('loadedmetadata', () => {
    totalTimeEl.textContent = formatTime(audioEl.duration);
    if (trimEnd === 0 && Number.isFinite(audioEl.duration)) {
      trimStart = 0;
      trimEnd = audioEl.duration;
      updateTrimUI();
    }
    applyPlaybackRate();
    updateEffectiveDuration();
  });

  // Speed & Pitch controls
  speedSlider.addEventListener('input', (e) => {
    setSpeed(parseFloat(e.target.value));
  });

  presetBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      setSpeed(parseFloat(btn.dataset.speed));
    });
  });

  preservePitchCheckbox.addEventListener('change', (e) => {
    preservePitch = e.target.checked;
    applyPlaybackRate();
  });

  reverbSlider.addEventListener('input', (e) => {
    reverbWet = parseFloat(e.target.value);
    ensureAudioGraph();
    applyReverbLevel();
  });

  // Export WAV
  exportBtn.addEventListener('click', async () => {
    if (!decodedBuffer || isExporting) return;
    isExporting = true;
    exportBtn.disabled = true;
    exportBtnLabel.textContent = 'Processing…';
    exportProgressWrap.classList.remove('hidden');
    exportProgressFill.style.width = '5%';
    exportStatusEl.textContent = 'Rendering audio…';

    try {
      const trimmed = isTrimmed();
      const fadeSec = trimmed && trimFadeCheckbox.checked ? 0.35 : 0;
      const sourceBuffer = trimmed
        ? window.TempoDSP.sliceAudioBuffer(decodedBuffer, trimStart, trimEnd, fadeSec)
        : decodedBuffer;

      let processedBuffer;
      if (Math.abs(speed - 1.0) < 0.005) {
        processedBuffer = await window.TempoDSP.applyReverbOffline(sourceBuffer, reverbWet);
        exportProgressFill.style.width = '85%';
      } else if (preservePitch) {
        processedBuffer = await window.TempoDSP.timeStretchWSOLA(sourceBuffer, speed, (p) => {
          const pct = Math.round(p * 85);
          exportProgressFill.style.width = `${pct}%`;
          exportStatusEl.textContent = `Time-stretching (preserving pitch)… ${pct}%`;
        });
        if (reverbWet > 0.001) {
          exportStatusEl.textContent = 'Applying room reverb…';
          processedBuffer = await window.TempoDSP.applyReverbOffline(processedBuffer, reverbWet);
        }
      } else {
        exportStatusEl.textContent = 'Rendering tape speed & pitch…';
        exportProgressFill.style.width = '45%';
        processedBuffer = await window.TempoDSP.renderTapeSpeedOffline(sourceBuffer, speed, reverbWet);
        exportProgressFill.style.width = '85%';
      }

      exportStatusEl.textContent = 'Encoding WAV file…';
      exportProgressFill.style.width = '95%';
      await new Promise((r) => setTimeout(r, 20));

      const wavBlob = window.TempoDSP.encodeWav(processedBuffer);
      const baseName = currentFile.name.replace(/\.[^/.]+$/, '');
      const speedTag = `${speed.toFixed(2)}x`;
      const modeTag = preservePitch ? '' : '_pitched';
      const trimTag = trimmed ? '_trimmed' : '';
      const downloadName = `${baseName}_${speedTag}${modeTag}${trimTag}.wav`;

      const url = URL.createObjectURL(wavBlob);
      const a = document.createElement('a');
      a.href = url;
      a.download = downloadName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 5000);

      exportProgressFill.style.width = '100%';
      exportStatusEl.textContent = `Saved ${downloadName}`;
    } catch (err) {
      console.error('Export failed:', err);
      exportStatusEl.textContent = 'Export failed — try a shorter clip or different speed.';
    } finally {
      isExporting = false;
      exportBtn.disabled = false;
      exportBtnLabel.textContent = 'Download Processed WAV';
    }
  });

  // Keyboard shortcuts
  window.addEventListener('keydown', (e) => {
    if (!currentFile) return;
    const tag = document.activeElement && document.activeElement.tagName;
    if (tag === 'INPUT' && document.activeElement.type !== 'range' && document.activeElement.type !== 'checkbox') {
      return;
    }

    if (e.code === 'Space') {
      e.preventDefault();
      togglePlay();
    } else if (e.code === 'ArrowLeft') {
      e.preventDefault();
      audioEl.currentTime = Math.max(0, audioEl.currentTime - 5);
      updatePlayhead();
    } else if (e.code === 'ArrowRight') {
      e.preventDefault();
      if (Number.isFinite(audioEl.duration)) {
        audioEl.currentTime = Math.min(audioEl.duration, audioEl.currentTime + 5);
        updatePlayhead();
      }
    } else if (e.code === 'ArrowUp') {
      e.preventDefault();
      setSpeed(speed + 0.05);
    } else if (e.code === 'ArrowDown') {
      e.preventDefault();
      setSpeed(speed - 0.05);
    } else if (e.key === '[') {
      setStartBtn.click();
    } else if (e.key === ']') {
      setEndBtn.click();
    } else if (e.key === 'l' || e.key === 'L') {
      loopBtn.click();
    }
  });

  window.addEventListener('resize', drawWaveform);
})();
