const test = require('node:test');
const assert = require('node:assert/strict');
const notes = require('../frontline-note-tools.js');

test('accepts empty or ordinary operational context as unverified text', () => {
  assert.deepEqual(notes.validate('   '), { ok: true, empty: true, value: '' });
  const result = notes.validate('The PHC register was updated after the morning verification round.');
  assert.equal(result.ok, true);
  assert.equal(result.value, 'The PHC register was updated after the morning verification round.');
});

test('blocks email, mobile, Aadhaar-like and PAN-like identifiers', () => {
  for (const value of [
    'Contact patient at worker@example.in',
    'Call 9876543210 for details',
    'Identity number 123456789012 was written on the paper',
    'PAN ABCDE1234F was mentioned'
  ]) {
    const result = notes.validate(value);
    assert.equal(result.ok, false, value);
    assert.match(result.reason, /Remove/);
  }
});

test('blocks labeled patient and beneficiary names plus UHID, MRN and ABHA references', () => {
  for (const value of [
    'Patient name: Ramesh Kumar',
    'Beneficiary ID: BEN-908172',
    'UHID: BUSHO-REC-12345',
    'MRN #HOSP-123456',
    'ABHA: ABHA-123456789'
  ]) {
    const result = notes.validate(value);
    assert.equal(result.ok, false, value);
    assert.match(result.reason, /Remove/);
  }
});

test('enforces the short-note length limit', () => {
  const result = notes.validate('x'.repeat(notes.MAX_NOTE_LENGTH + 1));
  assert.equal(result.ok, false);
  assert.match(result.reason, /500 characters/);
});

test('normalises supported Indian language tags', () => {
  assert.equal(notes.languageFor('hi'), 'hi-IN');
  assert.equal(notes.languageFor('ta'), 'ta-IN');
  assert.equal(notes.languageFor('en-IN'), 'en-IN');
  assert.equal(notes.languageFor('unknown'), 'en-IN');
});

test('uses a configured Bhashini-ready adapter before Web Speech', () => {
  let started = null, stopped = false, transcript = '';
  const adapter = notes.createVoiceAdapter({
    bhashini: {
      startListening(options) {
        started = options;
        options.onTranscript('PHC register reconciled');
        return { stop() { stopped = true; } };
      }
    },
    SpeechRecognition: class {
      start() { throw new Error('Web Speech should not be used when Bhashini works'); }
    }
  });
  const session = adapter.start({ language: 'hi', onTranscript(value) { transcript = value; } });
  assert.equal(session.provider, 'bhashini');
  assert.equal(started.language, 'hi-IN');
  assert.equal(transcript, 'PHC register reconciled');
  session.stop();
  assert.equal(stopped, true);
});

test('falls back to Web Speech if the Bhashini adapter fails', () => {
  let recognition;
  class FakeRecognition {
    constructor() { recognition = this; }
    start() {}
    stop() { this.stopped = true; }
  }
  const adapter = notes.createVoiceAdapter({
    bhashini: { startListening() { throw new Error('service unavailable'); } },
    SpeechRecognition: FakeRecognition
  });
  let spoken = '';
  const session = adapter.start({ language: 'en', onTranscript(value) { spoken = value; } });
  assert.equal(session.provider, 'web-speech');
  assert.equal(recognition.lang, 'en-IN');
  recognition.onresult({ results: [[{ transcript: 'Road access was blocked after rain' }]] });
  assert.equal(spoken, 'Road access was blocked after rain');
  session.stop();
  assert.equal(recognition.stopped, true);
});

test('reports unsupported voice input without inventing a transcript', () => {
  const adapter = notes.createVoiceAdapter({});
  assert.throws(() => adapter.start({}), /Voice input is unavailable/);
});
