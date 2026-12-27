# jp-rail-data

Offline Japanese railway geometry encoded as delta polylines. MLIT N02-25, as of 2025-12-31. [日本語](README.md)

Use `stations()` from [jp-station-data](https://github.com/takumi-dev/jp-station-data/blob/main/README.en.md#usage) to get station locations and the lines serving each station.

## What you can build

- **Build a route overlay.** Select sections by operator and line, then plot their coordinates on a map.
- **Build a line selector.** Collect distinct operator and line pairs for a map layer menu.
- **Prepare regional data.** Extract the sections needed for a particular region and save them for offline display.

## Usage

### Installation

```sh
npm install @takumi_dev/jp-rail-data
```

### Example · Get sections of the Yamanote Line

Different operators can use the same line name. Filter by both operator and line to select the JR East sections.

```ts
import { railSections } from '@takumi_dev/jp-rail-data'

const sections = railSections()
console.log(sections.length) // => 21933
const yamanote = sections.filter(s => s.operator === '東日本旅客鉄道' && s.line === '山手線')
console.log(yamanote[0])
```

The first call decodes the entire dataset. Subsequent calls share the cached array across consumers of the same module. Treat the array and its contents as read-only. The code is MIT licensed. Keep the separate [data attribution](NOTICE.md) with any derivative.

## Data structure

`railSections()` returns a `readonly RailSection[]`. **Each object represents one section of track.** A line can span multiple sections. The example above prints the first matching section, `yamanote[0]`.

| Property | Type | Description |
| --- | --- | --- |
| `operator` | `string` | Railway operator |
| `line` | `string` | Line name |
| `coordinates` | `readonly Position[]` | Two or more points in drawing order along the section |

A `Position` is a `readonly [longitude: number, latitude: number]` tuple in degrees. Coordinates are already decoded in GeoJSON order, **longitude then latitude**, so you can use the array directly in a GeoJSON `LineString`.

### Example result for one Yamanote Line section

```json
{
  "operator": "東日本旅客鉄道",
  "line": "山手線",
  "coordinates": [
    [139.74144, 35.73419],
    [139.74435, 35.73534],
    [139.74531, 35.73572],
    [139.74648, 35.73618],
    [139.74677, 35.73622],
    [139.74697, 35.73634]
  ]
}
```

## Rebuild the railway geometry

The package already contains the data. Follow these steps to reproduce `snapshot.js` from the original archive.

### 1. Prepare the source tree

Get the full repository and work from its root, where you can find `tool/rail.py` and `package.json`. The npm package omits the generator and tests. Use Python 3.10 or later for generation and Node.js 22 or 24 with npm for verification. No extra packages are needed. Save any local edits to `snapshot.js` before continuing because the generator overwrites it.

### 2. Download the nationwide archive

Review the terms on the [MLIT railway data page](https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-N02-2025.html). In the download table, select **N02-25_GML.zip** from the row marked 全国 (nationwide), 世界測地系 (world geodetic system), 2025年（令和7年）. Keep the original ZIP intact.

### 3. Generate the module

On macOS or Linux, adjust the path below if you saved the file outside your Downloads folder.

```sh
python3 tool/rail.py "$HOME/Downloads/N02-25_GML.zip"
```

The expected output is `596 21933`, the counts of distinct operator/line pairs and railway sections, respectively.

The generator checks the archive's SHA-256 against the [reviewed digest](NOTICE.md) and reads `N02-25_GML/UTF-8/N02-25_RailroadSection.geojson` inside it. It automatically swaps the fields only when the operator is 三国芦原線 and the line is えちぜん鉄道. In the 2025 edition, this corrects one of the 44 sections of the Mikuni Awara Line.

The generator rounds coordinates to 0.00001 degrees. Each section starts with a delta from the origin, followed by deltas from the previous point. The line table and encoded sections become the `packed` string in `snapshot.js`.

### 4. Verify the result

```sh
npm test
```

Both snapshot tests should pass. They check the file digest, 596 operator/line pairs, 21,933 sections, 404,646 points, line references and complete coordinate pairs.

- If you see `Unrecognized archive`, check the year and confirm that the download finished and the ZIP was never repacked. A matching filename alone is insufficient.

## Updating to a new annual edition

The package stays on its current edition until you rebuild it. When MLIT publishes a new edition, keep the old ZIP and `snapshot.js` and work in a separate copy.

### 1. Compare the source archives

Check the year, reference date and terms on the download page. Substitute the new ZIP path below and keep using the same terminal session.

```sh
archive="/path/to/new-edition.zip"
shasum -a 256 "$archive"
python3 -m zipfile -l "$archive" | grep RailroadSection
```

Record the ZIP digest and the path to the UTF-8 railway section GeoJSON. Check the new specification and actual records for the operator (currently `N02_004`), line (currently `N02_003`), geometry (`LineString`) and coordinate order (longitude, latitude). Correctly labeled Mikuni Awara Line sections pass through unchanged. If MLIT fixes the source, the swap condition no longer matches and you can leave the rule enabled.

### 2. Update the generator and review the changes

In `tool/rail.py`, update the edition, ZIP digest and path passed to `z.read(...)`. Adapt the field mapping and corrections as needed. Keep archive verification enabled.

```sh
python3 tool/rail.py "$archive"
shasum -a 256 snapshot.js
```

Compare the printed pair and section counts with the previous edition. Line indices follow source order and can point to different lines across editions. Compare operator/line names, check openings, closures, renamings and section changes, and plot changed sections on a map.

### 3. Update the tests and both READMEs

First update the edition, source URL, `MLIT N02-YY, as of YYYY-MM-DD.` line, ZIP filename and digest, terms and processing in `NOTICE.md`. From the repository root, preview the edition, reference date, generated `snapshot.js` digest, counts and affected files without writing anything.

```sh
npm run data:update -- --dry-run
```

Check pair, section and point counts against the source. Sum the lengths of the sections’ `coordinates` arrays to count points. After review, update the digest and counts in `test/snapshot.test.mjs` and the edition, date, counts and count comments in both READMEs. Downloading, rebuilding, editing the attribution and bumping the version are separate steps.

```sh
npm run data:update
npm test
git diff -- test/snapshot.test.mjs README.md README.en.md NOTICE.md
```

Run the example again and refresh the sample JSON if the result has changed.

### 4. Verify consumers

If the download URL or archive layout changed, adjust the links and instructions. Bump this package’s version, then update the dependency and lockfile in each repository below. Run `npm test` and `npm run demo` in each.

- [jp-rail-map](https://github.com/takumi-dev/jp-rail-map) — Check the map position of changed sections.
- [jp-rail-proximity](https://github.com/takumi-dev/jp-rail-proximity) — Check the nearest line and distance near changed sections.
- [jp-rail-matcher](https://github.com/takumi-dev/jp-rail-matcher) — Check which lines match a recorded journey.

Compare reference dates when combining railway and station data.
