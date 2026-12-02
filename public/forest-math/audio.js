import { voiceClips } from './assets/audio/manifest.js';

const settings = { voice: true, sound: true, music: false };
const musicVolume = 0.14;
const beat = 0.58;
const melody = [
  [60, 67], [64], [67], [69], [65, 60], [69], [72], [],
  [62, 65], [65], [69], [72], [67, 59], [62], [67], [],
  [60, 64], [67], [72], [76], [69, 57], [72], [76], [],
  [65, 60], [69], [72], [69], [67, 59], [62], [67], [],
];
const effects = {
  pick: [[74, 0, 0.09, 0.25], [86, 0, 0.04, 0.055]],
  drop: [[60, 0, 0.11, 0.29], [77, 0.012, 0.045, 0.045]],
  success: [[72, 0, 0.2, 0.23], [76, 0.11, 0.23, 0.23], [79, 0.23, 0.34, 0.24]],
  gentle: [[67, 0, 0.22, 0.15], [64, 0.16, 0.3, 0.13]],
};
const berrySounds = {
  'berry-pick': 'place', 'berry-drop': 'place', 'berry-return': 'return',
  'berry-success': 'correct', 'berry-gentle': 'retry',
};
const berryScale = [0, 2, 4, 7];

let clipPlayer;
let effectPlayer;
let activeVoice;
let context;
let soundBus;
let musicBus;
let resumePending = false;
let pendingEffect;
let musicWanted = false;
let musicTimer;
let nextBeat = 0;
let beatIndex = 0;
const musicNotes = new Set();
const effectNotes = new Set();

function balanceMusic() {
  if (!musicBus) return;
  const now = context.currentTime;
  musicBus.gain.cancelScheduledValues(now);
  if (activeVoice) {
    // Apply the reduction before starting the clip, including short lines.
    musicBus.gain.setValueAtTime(musicVolume * 0.18, now);
  } else {
    musicBus.gain.setTargetAtTime(musicVolume, now, 0.12);
  }
}

function finishVoice(voice) {
  if (activeVoice !== voice) return;
  voice.detach?.();
  activeVoice = undefined;
  balanceMusic();
  voice.finish();
}

function stopVoice() {
  const voice = activeVoice;
  if (!voice) return;
  finishVoice(voice);
  voice.cancel?.();
}

function speakOnDevice(text, voice) {
  const synth = globalThis.speechSynthesis;
  const Utterance = globalThis.SpeechSynthesisUtterance;
  if (!synth || !Utterance || activeVoice !== voice) {
    finishVoice(voice);
    return;
  }

  const voices = synth.getVoices();
  const localChinese = voices.filter(option => option.localService && /^zh(?:[-_]|$)/i.test(option.lang));
  const selected = localChinese.find(option => /^zh[-_]CN$/i.test(option.lang)) ?? localChinese[0];
  if (!selected && voices.length) {
    finishVoice(voice);
    return;
  }

  const utterance = new Utterance(text);
  utterance.lang = selected?.lang ?? 'zh-CN';
  if (selected) utterance.voice = selected;
  utterance.rate = 0.88;
  utterance.onend = utterance.onerror = () => finishVoice(voice);
  voice.detach = () => { utterance.onend = utterance.onerror = null; };
  voice.cancel = () => synth.cancel();
  try {
    synth.speak(utterance);
  } catch {
    finishVoice(voice);
  }
}

function playClip(url, text, voice) {
  clipPlayer ??= new globalThis.Audio();
  const player = clipPlayer;
  let playingClip = true;
  const recover = error => {
    if (activeVoice !== voice || !playingClip) return;
    voice.detach();
    player.pause();
    if (error?.name === 'NotAllowedError') {
      // A direct call from the replay button can retry under user activation.
      finishVoice(voice);
    } else {
      speakOnDevice(text, voice);
    }
  };
  player.onended = () => {
    if (player.ended) finishVoice(voice);
  };
  player.onerror = () => {
    if (player.error) recover(player.error);
  };
  voice.detach = () => {
    playingClip = false;
    player.onended = player.onerror = null;
  };
  voice.cancel = () => player.pause();

  try {
    if (player.src === url && !player.error) player.currentTime = 0;
    else player.src = url;
    player.play()?.catch(recover);
  } catch (error) {
    recover(error);
  }
}

function speak(text) {
  if (!settings.voice || typeof text !== 'string' || !text.trim()) {
    requestMusic();
    return;
  }

  stopVoice();
  const voice = {};
  const finished = new Promise(resolve => { voice.finish = resolve; });
  activeVoice = voice;
  balanceMusic();

  const url = voiceClips.get(text);
  if (url && globalThis.Audio) playClip(url, text, voice);
  else speakOnDevice(text, voice);
  requestMusic();
  return finished;
}

function note(bus, notes, midi, time, duration, volume, type) {
  const oscillator = context.createOscillator();
  const envelope = context.createGain();
  oscillator.type = type;
  oscillator.frequency.value = 440 * 2 ** ((midi - 69) / 12);
  envelope.gain.setValueAtTime(0.0001, time);
  envelope.gain.exponentialRampToValueAtTime(volume, time + 0.012);
  envelope.gain.exponentialRampToValueAtTime(0.0001, time + duration);
  oscillator.connect(envelope);
  envelope.connect(bus);
  const release = () => {
    notes.delete(cancel);
    oscillator.disconnect();
    envelope.disconnect();
  };
  const cancel = () => {
    oscillator.onended = null;
    oscillator.stop();
    release();
  };
  oscillator.onended = release;
  notes.add(cancel);
  oscillator.start(time);
  oscillator.stop(time + duration);
}

function cancelNotes(notes) {
  for (const cancel of notes) cancel();
}

function stopMusic() {
  musicWanted = false;
  clearTimeout(musicTimer);
  musicTimer = undefined;
  cancelNotes(musicNotes);
  beatIndex = 0;
  nextBeat = 0;
}

function scheduleMusic() {
  musicTimer = undefined;
  if (!musicWanted || context.state !== 'running') return;
  const now = context.currentTime;
  if (nextBeat < now) nextBeat = now + 0.035;
  if (nextBeat < now + 0.22) {
    for (const [index, midi] of melody[beatIndex].entries()) {
      note(musicBus, musicNotes, midi, nextBeat + index * 0.035, 0.65, 0.12, 'sine');
    }
    beatIndex = (beatIndex + 1) % melody.length;
    nextBeat += beat;
  }
  musicTimer = setTimeout(scheduleMusic, (nextBeat - now - 0.12) * 1000);
}

function playPendingAudio() {
  if (context.state === 'running') {
    if (pendingEffect && performance.now() - pendingEffect.requestedAt < 180) {
      const time = context.currentTime + 0.006;
      for (const [midi, delay, duration, volume] of pendingEffect.notes) {
        note(soundBus, effectNotes, midi, time + delay, duration, volume, 'triangle');
      }
    }
    pendingEffect = undefined;
    if (musicWanted && musicTimer === undefined) scheduleMusic();
  }
}

function getContext() {
  if (context) return context;
  const AudioContext = globalThis.AudioContext ?? globalThis.webkitAudioContext;
  if (!AudioContext) return;
  try {
    context = new AudioContext();
  } catch {
    return;
  }
  soundBus = context.createGain();
  soundBus.gain.value = 0.29;
  soundBus.connect(context.destination);
  musicBus = context.createGain();
  musicBus.gain.value = activeVoice ? musicVolume * 0.18 : musicVolume;
  musicBus.connect(context.destination);
  context.onstatechange = playPendingAudio;
  return context;
}

function resumeAudio(fromGesture = false) {
  const audio = getContext();
  if (!audio) return;
  if (audio.state === 'running') {
    playPendingAudio();
  } else if ((!resumePending || fromGesture) && globalThis.navigator?.userActivation?.isActive !== false) {
    resumePending = true;
    const settled = () => { resumePending = false; };
    audio.resume().then(settled, settled);
  }
}

function requestMusic(fromGesture = false) {
  if (!settings.music) return;
  musicWanted = true;
  if (context?.state === 'running' && musicTimer !== undefined) return;
  resumeAudio(fromGesture);
}

function fx(name, count) {
  if (Object.hasOwn(berrySounds, name)) {
    if (settings.sound && globalThis.Audio) {
      effectPlayer ??= new Audio();
      const url = new URL('./assets/audio/berry-' + berrySounds[name] + '.mp3', import.meta.url).href;
      effectPlayer.volume = name === 'berry-pick' ? .22 : .40;
      if (effectPlayer.src === url) effectPlayer.currentTime = 0;
      else effectPlayer.src = url;
      const step = name === 'berry-drop' ? count - 1 : name === 'berry-return' ? count : 0;
      effectPlayer.preservesPitch = false;
      effectPlayer.playbackRate = 2 ** ((berryScale[step] ?? 0) / 12);
      effectPlayer.play()?.catch(() => {});
    }
    requestMusic();
    return;
  }
  const notes = Object.hasOwn(effects, name) ? effects[name] : undefined;
  if (settings.sound && notes && getContext()) {
    pendingEffect = { notes, requestedAt: performance.now() };
    if (settings.music) musicWanted = true;
    resumeAudio();
  } else {
    requestMusic();
  }
}

function configureAudio(options = {}) {
  for (const key of Object.keys(settings)) {
    if (typeof options[key] === 'boolean') settings[key] = options[key];
  }
  if (!settings.voice) stopVoice();
  if (!settings.sound) {
    effectPlayer?.pause();
    pendingEffect = undefined;
    cancelNotes(effectNotes);
  }
  if (settings.music) requestMusic();
  else stopMusic();
}

function stopAudio() {
  stopVoice();
  effectPlayer?.pause();
  pendingEffect = undefined;
  cancelNotes(effectNotes);
  stopMusic();
}

function unlockAudio(event) {
  if (!event.isTrusted) return;
  if (settings.music) requestMusic(true);
  else if (context) resumeAudio(true);
}

// Unlock a previously enabled soundtrack when the browser first allows audio.
globalThis.addEventListener?.('pointerup', unlockAudio, { capture: true, passive: true });
globalThis.addEventListener?.('keydown', unlockAudio, { capture: true });
globalThis.addEventListener?.('click', unlockAudio, { capture: true, passive: true });

export { speak, fx, configureAudio, stopAudio };
