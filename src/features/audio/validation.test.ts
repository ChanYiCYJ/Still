import assert from 'node:assert/strict';
import test from 'node:test';
import {
  MAX_AUDIO_BYTES,
  mediaKindForFile,
  mimeTypeForFile,
  validateAudioFile,
} from './validation';

test('supported MP3 and MP4 files are accepted by extension or MIME type', () => {
  assert.equal(validateAudioFile('quiet.MP3', '', 1024), null);
  assert.equal(validateAudioFile('session.mp4', 'video/mp4', 1024), null);
  assert.equal(validateAudioFile('session.mp4', '', 1024), null);
  assert.equal(validateAudioFile('recording', 'audio/wav', 1024), null);
  assert.equal(validateAudioFile('voice.m4a', 'audio/mp4', 1024), null);
});

test('empty, oversized and unsupported files are rejected', () => {
  assert.match(validateAudioFile('notes.txt', 'text/plain', 20) ?? '', /choose an MP3/);
  assert.match(validateAudioFile('empty.mp3', 'audio/mpeg', 0) ?? '', /empty/);
  assert.match(validateAudioFile('large.mp4', 'video/mp4', MAX_AUDIO_BYTES + 1) ?? '', /50 MB/);
});

test('file kind and fallback MIME type are derived from the file name', () => {
  assert.equal(mediaKindForFile('session.mp4'), 'video');
  assert.equal(mediaKindForFile('voice.m4a'), 'audio');
  assert.equal(mediaKindForFile('track', 'video/mp4'), 'video');
  assert.equal(mimeTypeForFile('track.MP3'), 'audio/mpeg');
  assert.equal(mimeTypeForFile('session.mp4'), 'video/mp4');
  assert.equal(mimeTypeForFile('track', 'audio/ogg'), 'audio/ogg');
});
