# @takumi_dev/jp-rail-data

Offline Japanese railway geometry encoded as delta polylines. MLIT N02-25, as of 2025-12-31. [Japanese](README.ja.md)

## Example · Count the records

```ts
import { packed } from '@takumi_dev/jp-rail-data'
const snapshot = JSON.parse(packed)
console.log(snapshot[1].length) // => 21933
```

The two arrays contain operator/line pairs and [line index, polyline] records. Decode signed longitude then latitude deltas in units of 0.00001 degrees. Coordinates reset at each section.

One immutable JSON string is shared by ESM consumers of this version. Parse only if needed. The code is MIT licensed. Keep the separate [data attribution](NOTICE.md) with any derivative.
