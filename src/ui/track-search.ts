import { trackCircuits } from '../domain/track-circuits.ts';
import { tracks } from '../domain/tracks.ts';
import { filterOptions } from './option-search.ts';

export function searchTrackLayouts(query: string) {
  // Include circuit names, even where official layout names use a different alias.
  const searchable = trackCircuits.flatMap(circuit => circuit.layoutIds.map(id => {
    const layout = tracks.find(track => track.id === id)!;
    return { id, label: `${circuit.label} ${layout.label}` };
  }));
  const matching = new Set(filterOptions(searchable, query).map(layout => layout.id));
  return tracks.filter(track => matching.has(track.id));
}
