(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) {
    root.BUSHO_FRONTLINE_NOTE_TOOLS = api;
    api.bindVoiceButtons(root);
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const MAX_NOTE_LENGTH = 500;

  function validate(note) {
    const value = String(note ?? '').trim();
    if (!value) return { ok: true, empty: true, value: '' };
    if (value.length > MAX_NOTE_LENGTH) {
      return { ok: false, empty: false, value, reason: 'Keep the operational note to 500 characters or fewer.' };
    }
    const patterns = [
      { pattern: /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i, reason: 'Remove email addresses; frontline notes must not contain personal identifiers.' },
      { pattern: /\b\d{12}\b/, reason: 'Remove 12-digit identity numbers; frontline notes must not contain identity numbers.' },
      { pattern: /\b[A-Z]{5}\d{4}[A-Z]\b/i, reason: 'Remove PAN-like identifiers; frontline notes must not contain identity numbers.' },
      { pattern: /(?:\+?91[\s-]?)?[6-9]\d{9}\b/, reason: 'Remove phone numbers; frontline notes must not contain contact details.' },
      { pattern: /\b(?:patient|beneficiary)\s*(?:name|id|identifier|number)\s*(?::|#|=|-|\bis\b)\s*\S+/i, reason: 'Remove patient or beneficiary names and identifiers; frontline notes must not contain patient-identifiable data.' },
      { pattern: /\b(?:uhid|mrn|abha)\s*(?::|#|=|-)?\s*[A-Z0-9-]{5,}\b/i, reason: 'Remove patient-record identifiers such as UHID, MRN or ABHA references.' }
    ];
    for (const item of patterns) {
      if (item.pattern.test(value)) return { ok: false, empty: false, value, reason: item.reason };
    }
    return { ok: true, empty: false, value };
  }

  function languageFor(value) {
    const raw = String(value || 'en-IN').trim();
    if (/^[a-z]{2}-[A-Z]{2}$/.test(raw)) return raw;
    const map = { en: 'en-IN', hi: 'hi-IN', ta: 'ta-IN', te: 'te-IN', bn: 'bn-IN', mr: 'mr-IN', gu: 'gu-IN', kn: 'kn-IN', ml: 'ml-IN', pa: 'pa-IN', or: 'or-IN' };
    return map[raw.toLowerCase()] || 'en-IN';
  }

  function createVoiceAdapter(environment) {
    const env = environment || {};
    function start(options) {
      const settings = options || {};
      const callbacks = {
        language: languageFor(settings.language),
        onTranscript: typeof settings.onTranscript === 'function' ? settings.onTranscript : function () {},
        onStatus: typeof settings.onStatus === 'function' ? settings.onStatus : function () {},
        onError: typeof settings.onError === 'function' ? settings.onError : function () {}
      };
      const bhashini = env.bhashini || env.BHASHINI || null;
      if (bhashini && typeof bhashini.startListening === 'function') {
        try {
          const session = bhashini.startListening(callbacks) || {};
          callbacks.onStatus('listening', 'bhashini');
          return { provider: 'bhashini', stop: function () { if (typeof session.stop === 'function') session.stop(); } };
        } catch (error) {
          callbacks.onStatus('fallback', 'web-speech');
          // A configured Bhashini bridge that is unavailable falls through to the browser adapter.
        }
      }
      const SpeechRecognition = env.SpeechRecognition ||
        env.window?.SpeechRecognition || env.window?.webkitSpeechRecognition;
      if (!SpeechRecognition) throw new Error('Voice input is unavailable in this browser. You can type the note instead.');
      const recognition = new SpeechRecognition();
      recognition.lang = callbacks.language;
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;
      recognition.onstart = function () { callbacks.onStatus('listening', 'web-speech'); };
      recognition.onresult = function (event) {
        const transcript = event?.results?.[0]?.[0]?.transcript;
        if (transcript) callbacks.onTranscript(String(transcript).trim());
      };
      recognition.onerror = function (event) { callbacks.onError(event?.error || 'voice-error'); };
      recognition.onend = function () { callbacks.onStatus('idle', 'web-speech'); };
      recognition.start();
      return { provider: 'web-speech', stop: function () { try { recognition.stop(); } catch (_) {} } };
    }
    return Object.freeze({ start });
  }

  function bindVoiceButtons(root) {
    if (!root || !root.document || !root.document.querySelectorAll) return;
    const sessions = new WeakMap();
    root.document.querySelectorAll('[data-frontline-voice-target]').forEach(function (button) {
      if (button.dataset.frontlineVoiceBound === 'true') return;
      button.dataset.frontlineVoiceBound = 'true';
      button.addEventListener('click', function () {
        const active = sessions.get(button);
        const status = button.dataset.frontlineVoiceStatus
          ? root.document.getElementById(button.dataset.frontlineVoiceStatus)
          : null;
        if (active) {
          active.stop();
          sessions.delete(button);
          button.setAttribute('aria-pressed', 'false');
          if (status) status.textContent = 'Voice input stopped.';
          return;
        }
        const target = root.document.querySelector(button.dataset.frontlineVoiceTarget);
        if (!target) {
          if (status) status.textContent = 'The note field could not be found. Type your note instead.';
          return;
        }
        const adapter = createVoiceAdapter({
          window: root,
          bhashini: root.BUSHO_BHASHINI_VOICE_ADAPTER
        });
        try {
          const session = adapter.start({
            language: button.dataset.frontlineVoiceLanguage || root.document.documentElement?.lang || 'en-IN',
            onTranscript: function (transcript) {
              const current = String(target.value || '').trim();
              target.value = current ? current + ' ' + transcript : transcript;
              target.dispatchEvent(new root.Event('input', { bubbles: true }));
              if (status) status.textContent = 'Voice note captured. Review it before saving; the note remains an unverified signal.';
            },
            onStatus: function (state, provider) {
              if (state === 'idle') {
                sessions.delete(button);
                button.setAttribute('aria-pressed', 'false');
              }
              if (status) status.textContent = state === 'fallback'
                ? 'Bhashini voice service unavailable; trying browser speech recognition.'
                : state === 'listening'
                  ? 'Listening (' + provider + '). Speak a short operational note.'
                  : state === 'idle'
                    ? 'Voice input ready. Review the captured note before submitting.'
                    : 'Voice input ready.';
            },
            onError: function (reason) {
              if (status) status.textContent = 'Voice input failed (' + reason + '). Type the note instead.';
              sessions.delete(button);
              button.setAttribute('aria-pressed', 'false');
            }
          });
          sessions.set(button, session);
          button.setAttribute('aria-pressed', 'true');
        } catch (error) {
          if (status) status.textContent = error.message || 'Voice input is unavailable. Type the note instead.';
        }
      });
    });
  }

  return Object.freeze({
    MAX_NOTE_LENGTH,
    validate,
    languageFor,
    createVoiceAdapter,
    bindVoiceButtons
  });
});
