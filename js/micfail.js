// Microphone failure guidance (pure, unit-tested). Every message names the likely cause, one fix,
// and the no-microphone fallback, so a denied or missing mic never leaves a dead end (e.g. on stage).
const FALLBACK = ' Or press Try example: everything works without a mic.';
const KINDS = {
  denied: ['NotAllowedError', 'PermissionDeniedError'],
  policy: ['SecurityError'],
  nodevice: ['NotFoundError', 'DevicesNotFoundError', 'OverconstrainedError', 'ConstraintNotSatisfiedError'],
  busy: ['NotReadableError', 'TrackStartError', 'AbortError'],
};
const TEXT = {
  insecure: 'Microphone unavailable: this page is not on a secure (https) address, so the browser hides the microphone. Open the https link.',
  unsupported: 'Microphone unavailable: this browser does not offer microphone access here. Try a current Chrome, Edge, Firefox or Safari.',
  denied: 'Microphone unavailable: access is blocked. Allow the microphone in the address-bar site settings, then press Use my voice again.',
  policy: 'Microphone unavailable: the browser or the page embedding SwaraLens blocks microphone access (a security policy). Open SwaraLens directly in its own tab, or check the site settings.',
  nodevice: 'Microphone unavailable: no microphone was found. Connect or enable one in your system sound settings, then try again.',
  busy: 'Microphone unavailable: it seems to be in use by another app (for example a video call) or the system blocked it. Close the other app or pick another input, then try again.',
};

/** env: {hasApi: navigator.mediaDevices.getUserMedia exists, secure: window.isSecureContext !== false}. Returns {kind, message}. */
export function micFailure(err, env = { hasApi: true, secure: true }) {
  if (!env.hasApi) {
    const kind = env.secure ? 'unsupported' : 'insecure';
    return { kind, message: TEXT[kind] + FALLBACK };
  }
  const name = (err && err.name) || 'error';
  const kind = Object.keys(KINDS).find((k) => KINDS[k].includes(name)) || 'other';
  const text = TEXT[kind] || `Microphone unavailable (${name}). Allow mic access in the browser and try again.`;
  return { kind, message: text + FALLBACK };
}

export const SILENCE_S = 6;      // seconds of mic time without any detected pitch before a hint
export const SILENT_LEVEL = 0.001; // RMS below this throughout = no signal at all (muted / wrong input device)

/**
 * After SILENCE_S seconds of microphone input with no detected pitch, say why:
 * 'silent' = essentially no signal, 'unpitched' = sound but no clear pitch (or below the mic gate). Otherwise null.
 * frames: [{t, cents|null, level}], tNow: seconds on the same clock.
 */
export function micSilence(frames, tNow, windowS = SILENCE_S) {
  if (!frames.length || tNow < windowS) return null;
  let maxLevel = 0, seen = 0;
  for (let i = frames.length - 1; i >= 0 && frames[i].t > tNow - windowS; i--) {
    const f = frames[i];
    if (f.cents != null) return null;
    seen++; maxLevel = Math.max(maxLevel, f.level || 0);
  }
  if (!seen) return null;
  return maxLevel < SILENT_LEVEL ? 'silent' : 'unpitched';
}

export const SILENCE_TEXT = {
  silent: 'No sound is reaching SwaraLens from the microphone. Check the mute switch and the input device in your system settings, or press Try example.',
  unpitched: 'Hearing sound but no clear pitch yet. Sing or hum one steady note, 15-30 cm from the mic. If you are singing, lower Mic gate under More controls.',
};
