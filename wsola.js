/**
 * Audio DSP utilities for InThePocketWilliams:
 * - WSOLA (Waveform Similarity Overlap-Add) pitch-preserving time stretching
 * - Procedural stereo reverb impulse response generator
 * - 16-bit PCM WAV encoder
 */

(function (global) {
  'use strict';

  /**
   * Create a smooth synthetic stereo room reverb impulse response.
   */
  function createReverbImpulse(audioCtx, durationSec = 2.2, decay = 2.6) {
    const sampleRate = audioCtx.sampleRate;
    const length = Math.floor(sampleRate * durationSec);
    const impulse = audioCtx.createBuffer(2, length, sampleRate);

    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      let last = 0;
      for (let i = 0; i < length; i++) {
        const env = Math.pow(1 - i / length, decay);
        // Gentle low-pass filtered noise for warm room tail
        const white = Math.random() * 2 - 1;
        last = last * 0.65 + white * 0.35;
        data[i] = last * env;
      }
    }
    return impulse;
  }

  /**
   * Pitch-preserving time-stretch using WSOLA (Waveform Similarity Overlap-Add).
   * speed < 1.0 slows down (longer output); speed > 1.0 speeds up (shorter output).
   * Yields periodically so the browser UI stays responsive and can show progress.
   */
  async function timeStretchWSOLA(audioBuffer, speed, onProgress) {
    const sampleRate = audioBuffer.sampleRate;
    const numChannels = audioBuffer.numberOfChannels;
    const inLength = audioBuffer.length;
    const outLength = Math.max(1, Math.round(inLength / speed));

    const channelsIn = [];
    const channelsOut = [];
    for (let ch = 0; ch < numChannels; ch++) {
      channelsIn.push(audioBuffer.getChannelData(ch));
      channelsOut.push(new Float32Array(outLength));
    }

    // Window ~60ms, 50% overlap (30ms synthesis hop), +/-12ms similarity search
    const winSize = Math.max(512, Math.round(sampleRate * 0.060) & ~1);
    const halfWin = winSize >> 1;
    const searchRadius = Math.round(sampleRate * 0.012);

    // Hann window
    const hann = new Float32Array(winSize);
    for (let i = 0; i < winSize; i++) {
      hann[i] = 0.5 * (1 - Math.cos((2 * Math.PI * i) / (winSize - 1)));
    }

    // Mono mixdown for fast cross-correlation alignment
    const mono = new Float32Array(inLength);
    if (numChannels === 1) {
      mono.set(channelsIn[0]);
    } else {
      const inv = 1 / numChannels;
      for (let i = 0; i < inLength; i++) {
        let sum = 0;
        for (let ch = 0; ch < numChannels; ch++) {
          sum += channelsIn[ch][i];
        }
        mono[i] = sum * inv;
      }
    }

    const norm = new Float32Array(outLength);

    // Copy first half-window cleanly
    const firstLen = Math.min(winSize, inLength, outLength);
    for (let ch = 0; ch < numChannels; ch++) {
      const inp = channelsIn[ch];
      const out = channelsOut[ch];
      for (let i = 0; i < firstLen; i++) {
        out[i] += inp[i] * hann[i];
      }
    }
    for (let i = 0; i < firstLen; i++) {
      norm[i] += hann[i];
    }

    let outPos = halfWin;
    let prevInPos = 0;
    let frameCount = 0;
    const stepCorr = 4; // Decimate correlation by 4 for 4x speedup with identical alignment

    while (outPos < outLength) {
      const targetInPos = Math.round(outPos * speed);
      const naturalInPos = prevInPos + halfWin;

      // Search around targetInPos for the best match to naturalInPos's overlap tail
      let bestOffset = 0;
      if (naturalInPos + halfWin < inLength && targetInPos + winSize < inLength) {
        let bestScore = -Infinity;
        const minOff = -Math.min(searchRadius, targetInPos);
        const maxOff = Math.min(searchRadius, inLength - winSize - targetInPos);

        for (let off = minOff; off <= maxOff; off += 4) {
          let corr = 0;
          let energy = 1e-9;
          const candStart = targetInPos + off;
          for (let i = 0; i < halfWin; i += stepCorr) {
            const a = mono[naturalInPos + i];
            const b = mono[candStart + i];
            corr += a * b;
            energy += b * b;
          }
          const score = corr / Math.sqrt(energy);
          if (score > bestScore) {
            bestScore = score;
            bestOffset = off;
          }
        }
      }

      const chosenInPos = Math.max(0, Math.min(inLength - 1, targetInPos + bestOffset));
      const copyLen = Math.min(winSize, inLength - chosenInPos, outLength - outPos);

      for (let ch = 0; ch < numChannels; ch++) {
        const inp = channelsIn[ch];
        const out = channelsOut[ch];
        for (let i = 0; i < copyLen; i++) {
          out[outPos + i] += inp[chosenInPos + i] * hann[i];
        }
      }
      for (let i = 0; i < copyLen; i++) {
        norm[outPos + i] += hann[i];
      }

      prevInPos = chosenInPos;
      outPos += halfWin;
      frameCount++;

      // Yield every 80 frames to keep UI responsive
      if (frameCount % 80 === 0) {
        if (onProgress) onProgress(Math.min(0.95, outPos / outLength));
        await new Promise((r) => setTimeout(r, 0));
      }
    }

    // Normalize overlap weights
    for (let ch = 0; ch < numChannels; ch++) {
      const out = channelsOut[ch];
      for (let i = 0; i < outLength; i++) {
        if (norm[i] > 1e-4) {
          out[i] /= norm[i];
        }
      }
    }

    const offline = new OfflineAudioContext(numChannels, outLength, sampleRate);
    const result = offline.createBuffer(numChannels, outLength, sampleRate);
    for (let ch = 0; ch < numChannels; ch++) {
      result.getChannelData(ch).set(channelsOut[ch]);
    }

    if (onProgress) onProgress(1);
    return result;
  }

  /**
   * Apply optional room reverb to an AudioBuffer via OfflineAudioContext.
   */
  async function applyReverbOffline(audioBuffer, reverbWet) {
    if (!reverbWet || reverbWet <= 0.001) return audioBuffer;

    const tailSamples = Math.round(audioBuffer.sampleRate * 2.2);
    const totalLength = audioBuffer.length + tailSamples;
    const offline = new OfflineAudioContext(
      Math.max(2, audioBuffer.numberOfChannels),
      totalLength,
      audioBuffer.sampleRate
    );

    const src = offline.createBufferSource();
    src.buffer = audioBuffer;

    const dryGain = offline.createGain();
    dryGain.gain.value = 1 - reverbWet * 0.45;

    const wetGain = offline.createGain();
    wetGain.gain.value = reverbWet;

    const convolver = offline.createConvolver();
    convolver.buffer = createReverbImpulse(offline, 2.2, 2.6);

    src.connect(dryGain);
    dryGain.connect(offline.destination);

    src.connect(convolver);
    convolver.connect(wetGain);
    wetGain.connect(offline.destination);

    src.start(0);
    return await offline.startRendering();
  }

  /**
   * Render pitch-linked (tape/vinyl) speed change via OfflineAudioContext.
   */
  async function renderTapeSpeedOffline(audioBuffer, speed, reverbWet) {
    const sampleRate = audioBuffer.sampleRate;
    const outLength = Math.max(1, Math.round(audioBuffer.length / speed));
    const tailSamples = reverbWet > 0.001 ? Math.round(sampleRate * 2.2) : 0;
    const numChannels = reverbWet > 0.001 ? Math.max(2, audioBuffer.numberOfChannels) : audioBuffer.numberOfChannels;

    const offline = new OfflineAudioContext(numChannels, outLength + tailSamples, sampleRate);
    const src = offline.createBufferSource();
    src.buffer = audioBuffer;
    src.playbackRate.value = speed;

    if (reverbWet > 0.001) {
      const dryGain = offline.createGain();
      dryGain.gain.value = 1 - reverbWet * 0.45;
      const wetGain = offline.createGain();
      wetGain.gain.value = reverbWet;
      const convolver = offline.createConvolver();
      convolver.buffer = createReverbImpulse(offline, 2.2, 2.6);

      src.connect(dryGain);
      dryGain.connect(offline.destination);
      src.connect(convolver);
      convolver.connect(wetGain);
      wetGain.connect(offline.destination);
    } else {
      src.connect(offline.destination);
    }

    src.start(0);
    return await offline.startRendering();
  }

  /**
   * Encode an AudioBuffer to a 16-bit or 24-bit PCM WAV Blob.
   */
  function encodeWav(audioBuffer, bitDepth = 16) {
    const numChannels = audioBuffer.numberOfChannels;
    const sampleRate = audioBuffer.sampleRate;
    const numFrames = audioBuffer.length;
    const bytesPerSample = bitDepth === 24 ? 3 : 2;
    const blockAlign = numChannels * bytesPerSample;
    const dataSize = numFrames * blockAlign;
    const buffer = new ArrayBuffer(44 + dataSize);
    const view = new DataView(buffer);

    function writeStr(offset, str) {
      for (let i = 0; i < str.length; i++) {
        view.setUint8(offset + i, str.charCodeAt(i));
      }
    }

    writeStr(0, 'RIFF');
    view.setUint32(4, 36 + dataSize, true);
    writeStr(8, 'WAVE');
    writeStr(12, 'fmt ');
    view.setUint32(16, 16, true); // PCM chunk size
    view.setUint16(20, 1, true); // PCM format
    view.setUint16(22, numChannels, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * blockAlign, true);
    view.setUint16(32, blockAlign, true);
    view.setUint16(34, bitDepth === 24 ? 24 : 16, true);
    writeStr(36, 'data');
    view.setUint32(40, dataSize, true);

    const channels = [];
    for (let ch = 0; ch < numChannels; ch++) {
      channels.push(audioBuffer.getChannelData(ch));
    }

    let offset = 44;
    if (bitDepth === 24) {
      for (let i = 0; i < numFrames; i++) {
        for (let ch = 0; ch < numChannels; ch++) {
          let s = channels[ch][i];
          if (s > 1) s = 1;
          else if (s < -1) s = -1;
          const val = Math.round(s < 0 ? s * 0x800000 : s * 0x7fffff);
          view.setUint8(offset, val & 0xff);
          view.setUint8(offset + 1, (val >> 8) & 0xff);
          view.setUint8(offset + 2, (val >> 16) & 0xff);
          offset += 3;
        }
      }
    } else {
      for (let i = 0; i < numFrames; i++) {
        for (let ch = 0; ch < numChannels; ch++) {
          let s = channels[ch][i];
          if (s > 1) s = 1;
          else if (s < -1) s = -1;
          view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
          offset += 2;
        }
      }
    }

    return new Blob([buffer], { type: 'audio/wav' });
  }

  /**
   * Encode an AudioBuffer to an MP3 Blob using lamejs (async chunked for smooth progress).
   */
  async function encodeMp3(audioBuffer, kbps = 192, onProgress) {
    if (!global.lamejs || !global.lamejs.Mp3Encoder) {
      throw new Error('MP3 encoder library not loaded.');
    }

    const numChannels = Math.min(2, audioBuffer.numberOfChannels);
    const sampleRate = audioBuffer.sampleRate;
    const numFrames = audioBuffer.length;
    const encoder = new global.lamejs.Mp3Encoder(numChannels, sampleRate, kbps);

    const leftF = audioBuffer.getChannelData(0);
    const rightF = numChannels > 1 ? audioBuffer.getChannelData(1) : null;

    const chunkFrames = 1152 * 40; // ~1s of audio per UI yield
    const leftI16 = new Int16Array(chunkFrames);
    const rightI16 = numChannels > 1 ? new Int16Array(chunkFrames) : null;
    const mp3Chunks = [];

    for (let pos = 0; pos < numFrames; pos += chunkFrames) {
      const len = Math.min(chunkFrames, numFrames - pos);
      const lSlice = len === chunkFrames ? leftI16 : new Int16Array(len);
      for (let i = 0; i < len; i++) {
        let s = leftF[pos + i];
        if (s > 1) s = 1;
        else if (s < -1) s = -1;
        lSlice[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
      }

      let buf;
      if (numChannels > 1) {
        const rSlice = len === chunkFrames ? rightI16 : new Int16Array(len);
        for (let i = 0; i < len; i++) {
          let s = rightF[pos + i];
          if (s > 1) s = 1;
          else if (s < -1) s = -1;
          rSlice[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
        }
        buf = encoder.encodeBuffer(lSlice, rSlice);
      } else {
        buf = encoder.encodeBuffer(lSlice);
      }

      if (buf.length > 0) mp3Chunks.push(buf);
      if (onProgress) onProgress(Math.min(0.98, (pos + len) / numFrames));
      await new Promise((r) => setTimeout(r, 0));
    }

    const tail = encoder.flush();
    if (tail.length > 0) mp3Chunks.push(tail);
    if (onProgress) onProgress(1);

    return new Blob(mp3Chunks, { type: 'audio/mpeg' });
  }

  /**
   * Slice an AudioBuffer to [startSec, endSec] with optional smooth fade-in/out.
   */
  function sliceAudioBuffer(audioBuffer, startSec, endSec, fadeSec = 0) {
    const sampleRate = audioBuffer.sampleRate;
    const numChannels = audioBuffer.numberOfChannels;
    const startSample = Math.max(0, Math.min(audioBuffer.length - 1, Math.round(startSec * sampleRate)));
    const endSample = Math.max(startSample + 1, Math.min(audioBuffer.length, Math.round(endSec * sampleRate)));
    const length = endSample - startSample;

    const offline = new OfflineAudioContext(numChannels, length, sampleRate);
    const sliced = offline.createBuffer(numChannels, length, sampleRate);

    const fadeSamples = Math.min(Math.floor(length / 2), Math.round(fadeSec * sampleRate));

    for (let ch = 0; ch < numChannels; ch++) {
      const src = audioBuffer.getChannelData(ch);
      const dst = sliced.getChannelData(ch);
      dst.set(src.subarray(startSample, endSample));

      if (fadeSamples > 0) {
        for (let i = 0; i < fadeSamples; i++) {
          const gain = i / fadeSamples;
          dst[i] *= gain;
          dst[length - 1 - i] *= gain;
        }
      }
    }

    return sliced;
  }

  global.TempoDSP = {
    createReverbImpulse,
    sliceAudioBuffer,
    timeStretchWSOLA,
    applyReverbOffline,
    renderTapeSpeedOffline,
    encodeWav,
    encodeMp3,
  };
})(window);
