# 旅遊紀錄（GitHub PWA 版）

個人旅遊檔案庫的純靜態 PWA 版，與 Muse 版 App（Space `lv-you-ji-lu`）功能對齊。
首次開啟為空狀態，**不含任何個人資料、收據或花費**；所有資料只存在使用者裝置的 IndexedDB。

## 功能

- 五項導覽：足跡／行程／待整理／統計／主題
- 真 3D 地球（three.js 球面網格＋透視相機）：國家填色（去越多次顏色越深）＋城市亮點、拖曳旋轉、雙指／滾輪縮放、閒置自轉、區域快捷、年份篩選；主題頁速度滑桿 1.0 倍（最慢與預設）到 10.0 倍
- 四主題：清爽淺色／深色地圖／護照票根風／極簡黑白（預設），切換提示 0.8 秒，頂部霧面玻璃透底色
- 行程新增／編輯、四種列表檢視（記住上次選擇）、詳情四分頁（行程／花費／照片／備註）
- 編輯封面：從行程已有媒體選圖或上傳新照片，拖曳移動焦點＋雙指捏合縮放（桌面滾輪）裁切，無縮放滑桿
- 待整理佇列逐張確認；照片讀 EXIF 拍攝日期與 GPS，依行程日期範圍與距造訪城市遠近建議歸入行程與城市，確認前不進統計
- 花費分析（原幣別分開＋固定歷史匯率換算台幣，Frankfurter 每日參考匯率）／年度回顧
- CSV 匯出（行程清單／花費明細／國家城市統計）
- ZIP 完整備份與還原：`data.json`＋`media/` 原圖＋`manifest.json`（格式版本、建立時間、檔案 SHA-256 校驗碼），還原前預覽確認
- PWA：可安裝、service worker 離線快取（首次載入需連網抓 CDN 元件與國家邊界資料，之後離線可用）

不含訪客模式（已移除，不要加回）。

## 部署（GitHub Pages）

1. 把本目錄內容推到公開 repo `a0930030260/travel-record-pwa` 的 `main` 分支根目錄。
2. GitHub repo → Settings → Pages → Source 選 `Deploy from a branch`，Branch 選 `main` / `(root)`。
3. 部署網址為 `https://a0930030260.github.io/travel-record-pwa/`，手機瀏覽器開啟後可「加入主畫面」安裝為 PWA。

純靜態站、無建置步驟；`.nojekyll` 已附，避免 Jekyll 處理。

## 資料儲存與備份搬移

- 資料存裝置本機 IndexedDB（資料庫 `travel-record`），不會上傳到 GitHub 或任何伺服器；repo 只放程式碼。
- 換裝置或與 Muse 版互通：在主題頁「匯出 ZIP 備份」，到另一邊「還原 ZIP 備份」。備份格式與 Muse 版盡量相容（`data.json`＋`media/`＋`manifest.json`）。
- 清除瀏覽器網站資料會刪掉本機紀錄，請定期備份。

## 與 Muse 版同步更新規則

LEO 要求：**之後每次修改，Muse 版與 GitHub PWA 版同時更新。**

- 任一版新增或修正功能時，另一版在同一次工作中同步實作相同行為（介面文案、預設值、操作規則一致，例如主題提示 0.8 秒、速度滑桿 1–10 倍、封面裁切拖曳＋手勢縮放無滑桿、逐張確認不繞過）。
- 已移除的功能（訪客模式）兩版都不得加回。
- 資料格式變更時，兩版的 ZIP 備份格式一起調整並保持可互相還原。
- 更新 GitHub 版後，把 `sw.js` 的 `CACHE` 版本號加一，讓使用者拿到新版快取。

## 檔案

- `index.html`、`styles.css`、`app.js`：App 本體（UTF-8 文字）
- `manifest.webmanifest`、`sw.js`：PWA 設定與離線快取
- `icons/icon.svg`、`icons/icon.svg`：SVG 圖示
- `.nojekyll`：GitHub Pages 設定
