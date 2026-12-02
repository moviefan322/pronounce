// Microphone capture. Recording starts on a tap and stops by itself once the
// speaker has finished (see SpeechGate in dsp.js), so nobody has to time anything.
import { SpeechGate } from './dsp.js';
import { audioCtx } from './audio.js';

const WORKLET = `
class PlTap extends AudioWorkletProcessor {
  process(inputs) {
    const ch = inputs[0] && inputs[0][0];
    if (ch) this.port.postMessage(ch.slice(0));
    return true;
  }
}
registerProcessor('pl-tap', PlTap);
`;
let workletReady = null;

export const GATE = {
  word: { endSilence: 0.7, maxSpeech: 3.5, maxWait: 10 },
  sentence: { endSilence: 1.1, maxSpeech: 9, maxWait: 10 },
  teacher: { endSilence: 1.4, maxSpeech: 12, maxWait: 15 },
};

export class Mic {
  async open() {
    if (this.stream) return;
    if (!navigator.mediaDevices?.getUserMedia) throw new Error('no-mic-api');
    const ctx = audioCtx();
    this.stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: false, noiseSuppression: true, autoGainControl: true, channelCount: 1 },
    });
    this.src = ctx.createMediaStreamSource(this.stream);
    this.sink = ctx.createGain();
    this.sink.gain.value = 0;
    this.sink.connect(ctx.destination);
    if (ctx.audioWorklet && window.AudioWorkletNode) {
      if (!workletReady) workletReady = ctx.audioWorklet.addModule(URL.createObjectURL(new Blob([WORKLET], { type: 'application/javascript' })));
      await workletReady;
      this.node = new AudioWorkletNode(ctx, 'pl-tap');
      this.node.port.onmessage = (e) => this.onChunk && this.onChunk(e.data);
    } else {
      this.node = ctx.createScriptProcessor(2048, 1, 1);
      this.node.onaudioprocess = (e) => this.onChunk && this.onChunk(new Float32Array(e.inputBuffer.getChannelData(0)));
    }
    this.src.connect(this.node);
    this.node.connect(this.sink);
  }

  // Resolves with { samples, rate, reason } where reason is 'done' (speaker
  // finished), 'manual' (stop pressed), 'timeout' (nothing heard) or 'too-long'.
  record(gateOptions, onUpdate) {
    const rate = audioCtx().sampleRate;
    const gate = new SpeechGate(rate, gateOptions);
    const chunks = [];
    let total = 0;
    return new Promise((resolve) => {
      const finish = (reason) => {
        this.onChunk = null;
        this._stop = null;
        const out = new Float32Array(total);
        let o = 0;
        for (const c of chunks) { out.set(c, o); o += c.length; }
        resolve({ samples: out, rate, reason, heard: gate.state !== 'waiting' && gate.state !== 'timeout' });
      };
      this._stop = () => finish('manual');
      this.onChunk = (c) => {
        chunks.push(c);
        total += c.length;
        const st = gate.push(c);
        if (onUpdate) onUpdate(st, gate.level);
        if (st === 'done' || st === 'timeout') finish(st);
        else if (total > rate * 20) finish('too-long');
      };
    });
  }

  stop() { if (this._stop) this._stop(); }

  close() {
    this.stop();
    if (this.stream) this.stream.getTracks().forEach((t) => t.stop());
    try { this.src && this.src.disconnect(); this.node && this.node.disconnect(); this.sink && this.sink.disconnect(); } catch { /* ignore */ }
    this.stream = this.src = this.node = this.sink = null;
  }
}
