import { packed } from './snapshot.js';
export { packed };

let cached;

// 区間ごとに原点から差分を累積し、GeoJSONと同じ経度・緯度順で返す。
function decodeSection(path) {
  let offset = 0, lng = 0, lat = 0;
  function delta() {
    let value = 0, shift = 0, chunk;
    do {
      chunk = path.charCodeAt(offset++) - 63;
      value |= (chunk & 31) << shift;
      shift += 5;
    } while (chunk >= 32);
    return (value >>> 1) ^ -(value & 1);
  }

  const coordinates = [];
  while (offset < path.length) {
    lng += delta();
    lat += delta();
    coordinates.push([lng / 100000, lat / 100000]);
  }
  return coordinates;
}

// 検索用の索引は利用側で作り、展開済みの区間だけを共有する。
export function railSections() {
  if (!cached) {
    const [lines, sections] = JSON.parse(packed);
    cached = sections.map(([index, path]) => {
      const [operator, line] = lines[index];
      return { operator, line, coordinates: decodeSection(path) };
    });
  }
  return cached;
}
