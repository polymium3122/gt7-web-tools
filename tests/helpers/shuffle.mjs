// Exercise Shuffle-only domain assertions through the supported full-room transport.
import { createRoomEditorState, encodeRoomSnapshot, decodeRoomSnapshot, createRoomShareUrl } from '../../src/sharing/room-codec.ts';
import { packShuffleSnapshot } from '../../src/sharing/codec.ts';
import { encodeCompressedJson } from '../../src/sharing/compressed-json.ts';
import { compactRoomV1 } from '../../src/sharing/room-v1.ts';
import { inflateSync } from 'node:zlib';
import { expandRoomV1 } from '../../src/sharing/room-v1.ts';
export { CATALOG } from '../../src/sharing/selection-catalog.ts';
const room = state => Object.assign(createRoomEditorState(), structuredClone(state));
export const encodeActiveSnapshot = state => encodeRoomSnapshot(room(state));
export const decodeSnapshot = fragment => decodeRoomSnapshot(fragment)?.shuffle ?? null;
export const encodeSnapshot = (basic, allocation) => encodeActiveSnapshot({...createRoomEditorState(), basic, allocation});
export const createActiveShareUrl = (url, state) => createRoomShareUrl(url, room(state));
export const createShareUrl = (url, basic, allocation) => createActiveShareUrl(url, {...createRoomEditorState(), basic, allocation});
export const wire = state => packShuffleSnapshot(state);
export function fragment(shuffle) {
  const baseline = expandRoomV1(JSON.parse(inflateSync(Buffer.from(encodeRoomSnapshot(createRoomEditorState()).slice('#settings=v1.'.length), 'base64url')).toString('utf8')));
  return '#settings=v1.' + encodeCompressedJson(compactRoomV1({...baseline, shuffle}));
}
