# 追思靈堂｜Memorial Hall

以一炷清香、一封白包與一段故事，寄託對逝者的思念。

## 功能
- 捻香致意：每次捻香都寫入雲端紀錄。
- 奠儀白包：輸入姓名與金額，公開列入奠儀錄與累計。
- 生前故事：任何訪客可投稿姓名與文章。
- 主持人：可開始、暫停、切換故事，使用瀏覽器繁體中文語音依序誦讀。
- Supabase Realtime：不同訪客之間即時同步。

## 雲端資料
使用 Supabase Postgres，資料表為 `memorial_incense`、`memorial_offerings`、`memorial_stories`。本專案只使用 publishable key，並以 RLS 限制公開讀取及新增，沒有在前端放置 service-role key。

> 奠儀頁面只作公開紀錄，不處理付款或實際金流。故事與奠儀資料公開展示，請勿提交敏感個資。

## 部署
以 Vercel 連結此 GitHub 專案，根目錄為 repository root，無需 build command（純靜態頁面）。Supabase 設定已放在 `config.js`。
