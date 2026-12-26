# @takumi_dev/jp-rail-data

国土交通省の鉄道データ（N02-25、2025年12月31日基準）を加工したオフライン用の共通データです。

## 使用例　収録件数の確認

```ts
import { packed } from '@takumi_dev/jp-rail-data'
const snapshot = JSON.parse(packed)
console.log(snapshot[1].length) // => 21933
```

事業者・路線の一覧と、路線番号・圧縮線形の組を格納します。区間ごとに経度、緯度の順で差分を復元します。単位は0.00001度です。

必要なときにだけJSONを展開します。コードはMITです。データの加工・配布では[出典と利用条件](NOTICE.md)を引き継いでください。
