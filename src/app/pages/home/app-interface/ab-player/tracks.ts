import { Track } from '../../../../models/interfaces';

/**
 * The recordings of the A/B player, in the order of their keys; the first one is selected at the start.
 * To swap one, put the new file into `public/assets/audio/` and change its line here.
 * Both are CC0, so no credit is required:
 * - Speech: third stanza of "The Raven", read by Chris Goringe for LibriVox (archive.org/details/raven).
 *   It is full of hissing sounds, which are the first to go with a high-frequency hearing loss.
 * - Music: "Midnight Cruiser" by Zane Little Music (opengameart.org/content/midnight-cruiser).
 */
export const TRACKS: Track[] = [
  { name: 'Speech', file: 'assets/audio/speech.mp3' },
  { name: 'Music', file: 'assets/audio/music.mp3' },
];
