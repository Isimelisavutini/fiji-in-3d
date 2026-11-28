/* Suva traffic follows a named corridor through its mapped way splits. */
export function chooseSuvaTurn(road, index, direction, candidates, random) {
  const continuing = candidates.find(option => option.road === road && option.i === index && option.dir === direction);
  const exits = candidates.filter(option => option !== continuing);
  if (!exits.length && continuing) return continuing;

  // Keep the public through-route when options include a driveway or bus-only link.
  const publicExits = exits.filter(option => !['service', 'busway'].includes(option.road.type));
  const corridor = road.name
    ? publicExits.filter(option => option.road.name === road.name)
    : [];
  if (!continuing && corridor.length) return corridor[Math.floor(random() * corridor.length)];
  const options = continuing ? [continuing, ...publicExits] : publicExits.length ? publicExits : exits;
  return options.length ? options[Math.floor(random() * options.length)] : undefined;
}
