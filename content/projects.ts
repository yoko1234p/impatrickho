import type { Employer, School } from '../constants'

export type Language = 'en' | 'zh'
export type Device = 'phone' | 'tablet' | 'mac'
type Localized = Record<Language, string>
export const copy = (en: string, zh: string): Localized => ({ en, zh })

type Credit =
  | { collection: 'company'; company: Employer; client?: string }
  | { collection: 'personal'; github?: string }
  | { collection: 'study'; school: School }

export type Project = Credit & {
  id: string
  title: Localized
  platform: string
  tech: string[]
  overview: Localized
  detail: Localized
}
export type FilmProject = Project & {
  device: Device
  footage: 'recording' | 'screens' | 'reconstruction'
  chapters: [Localized, Localized, Localized]
  sandbox?: true
}

export function projectGroup(p: Project) {
  return p.collection === 'company' ? p.company : p.collection
}
export type ProjectGroup = ReturnType<typeof projectGroup> | 'all'

export function credit(p: Project, language: Language) {
  if (p.collection === 'company') return p.company
  if (p.collection === 'study') return p.school
  return language === 'zh' ? '個人開發' : 'Independent'
}

export function hasFilm(p: Project): p is FilmProject {
  return 'footage' in p
}

export const chapterSeconds = 4
export const reelShotSeconds = 2.5
export const frames: Record<Device, [number, number]> = {
  phone: [390, 844],
  mac: [1280, 800],
  tablet: [1024, 768],
}
const git = (repo: string) => 'https://github.com/yoko1234p/' + repo

// Only public descriptions and editorial assets are consumed by the website and the film studio.
export const films: FilmProject[] = [
  {
    id: 'store',
    title: copy('Collectibles e-commerce', '收藏玩具電商平台'),
    footage: 'reconstruction',
    sandbox: true,
    company: 'TOYZEROPLUS',
    platform: 'Web',
    device: 'mac',
    collection: 'company',
    overview: copy(
      'From a new release to the shopping bag, with a quick look at the figure in between.',
      '由發售消息出發，快速預覽公仔細節，再加入購物袋。',
    ),
    detail: copy(
      'I used the same Liquid templates for the design preview and Shopify theme, so the team could review the actual product and bag interactions. The rabbit figure here was made for this portfolio.',
      '我將 Shopify 主題同設計預覽共用一套 Liquid 範本，團隊可以直接試商品同購物袋嘅互動。片中嘅兔仔係為呢個網站製作。',
    ),
    tech: ['Shopify', 'Liquid', 'JavaScript'],
    chapters: [
      copy('Browse a drop', '瀏覽新品'),
      copy('Quick view', '快速預覽'),
      copy('Add to bag', '加入購物袋'),
    ],
  },
  {
    id: 'goals',
    title: copy('AI goal planner', 'AI 目標管理系統'),
    footage: 'reconstruction',
    sandbox: true,
    company: 'TOYZEROPLUS',
    platform: 'Web',
    device: 'mac',
    collection: 'company',
    overview: copy(
      'Describe a team goal in one sentence. The assistant drafts an objective and measurable results for review.',
      '主管用一句說話描述目標，AI 助手會整理成一份有具體衡量指標嘅 OKR 草稿，交畀團隊審閱。',
    ),
    detail: copy(
      'I built the assistant and the shared planning grid at TOYZEROPLUS. Drafting fell from about ten minutes in Excel to under one. Version checks keep one reviewer from overwriting another.',
      '我喺 TOYZEROPLUS 開發咗 AI 助手同協作表格。以往用 Excel 起稿要約十分鐘，而家唔使一分鐘。版本檢查可以避免同事互相覆蓋評分。',
    ),
    tech: ['Next.js', 'Vercel AI SDK', 'Supabase'],
    chapters: [
      copy('Describe a goal', '描述目標'),
      copy('Review the draft', '審閱草稿'),
      copy('Track results', '追蹤進度'),
    ],
  },
  {
    id: 'cards',
    title: copy('Print finish simulator', '卡牌印刷工藝預覽系統'),
    footage: 'reconstruction',
    sandbox: true,
    company: 'TOYZEROPLUS',
    platform: 'Web',
    device: 'mac',
    collection: 'company',
    overview: copy(
      'Tilt a digital sample under a moving light to compare foil finishes before going to print.',
      '喺光源下轉動數碼樣辦，送印之前比較唔同燙箔效果。',
    ),
    detail: copy(
      'Part of my work on a card production workspace. I’ve recreated the finish comparison with a fictional collection, keeping the studio’s card art and print files private.',
      '呢個係我參與開發嘅卡牌製作平台其中一部分。示範用虛構系列重現工藝比較，保留原有卡圖同印刷檔案私隱。',
    ),
    tech: ['TypeScript', 'React', 'PostgreSQL'],
    chapters: [
      copy('View artwork', '查看卡圖'),
      copy('Move the light', '移動光源'),
      copy('Compare finishes', '比較工藝'),
    ],
  },
  {
    id: 'booking',
    title: copy('Chat reservations', '對話式訂座系統'),
    footage: 'reconstruction',
    sandbox: true,
    company: 'TOYZEROPLUS',
    platform: 'Messaging',
    device: 'phone',
    collection: 'company',
    overview: copy(
      'Choose a table in a direct message and get a booking reference in the same conversation.',
      '喺私訊入面揀位，同一個對話就收到訂座編號。',
    ),
    detail: copy(
      'I built a flow that checks the table again at confirmation and detects overlapping requests. The demo uses fictional seats and never makes a reservation.',
      '我做咗確認前再次查位同重複訂座檢查。示範只用虛構座位，唔會實際留枱。',
    ),
    tech: ['Node.js', 'SQLite', 'Instagram Messaging'],
    chapters: [copy('Choose seats', '揀座位'), copy('Select a time', '揀時間'), copy('Confirm', '確認訂座')],
  },
  {
    id: 'nexus',
    title: copy('Expense tracker', '個人記帳 App'),
    footage: 'recording',
    sandbox: true,
    platform: 'iOS',
    device: 'phone',
    collection: 'personal',
    overview: copy(
      'Log a café bill, check the entry on the calendar and see how it changes your monthly spending.',
      '記低一筆咖啡店開支，喺月曆核對紀錄，再睇今個月嘅支出總額。',
    ),
    detail: copy(
      'I built the receipt review step so you can correct a misread total or switch between income and expenses before anything hits the ledger.',
      '我將核對步驟放喺入帳之前。就算掃描讀錯銀碼，或者分錯收入同支出，都可以即時改。',
    ),
    tech: ['SwiftUI', 'SwiftData', 'Vision'],
    chapters: [
      copy('Open the ledger', '打開月曆'),
      copy('Enter an expense', '輸入支出'),
      copy('Check the totals', '查看統計'),
    ],
  },
  {
    id: 'scriptpad',
    title: copy('Japanese handwriting', '日文手寫練習 App'),
    footage: 'recording',
    sandbox: true,
    platform: 'iPadOS',
    device: 'tablet',
    collection: 'personal',
    overview: copy(
      'Learn a character stroke by stroke, then put the guide away and write it from memory.',
      '跟住筆順寫一次，再收起提示，試吓憑記憶默寫。',
    ),
    detail: copy(
      'I paired PencilKit practice sheets with short recall sessions. The app saves each answer as you go and brings difficult characters back sooner.',
      '我用 PencilKit 做手寫練習，配合短時間嘅主動回想。每答一題即時儲存，未熟嘅字會早啲再出現。',
    ),
    tech: ['SwiftUI', 'PencilKit', 'PDFKit'],
    chapters: [
      copy('Choose a lesson', '揀選課程'),
      copy('Kana chart', '五十音表'),
      copy('Write by hand', '手寫練習'),
    ],
  },
  {
    id: 'substudio',
    title: copy('Subtitle editor', '影片字幕編輯器'),
    footage: 'recording',
    sandbox: true,
    platform: 'macOS',
    device: 'mac',
    collection: 'personal',
    overview: copy(
      'Transcribe a clip on the Mac, fix the timing and export a subtitled video.',
      '直接喺 Mac 將影片轉成字幕，調整時間，再輸出有字幕嘅影片。',
    ),
    detail: copy(
      'I connected local Whisper transcription to a timeline editor. The preview and final render share the same subtitle styling so line breaks stay consistent.',
      '我將本機 Whisper 語音辨識接入時間軸編輯器。預覽同輸出共用字幕樣式，換行位置保持一致。',
    ),
    tech: ['Tauri', 'Rust', 'Whisper', 'FFmpeg'],
    chapters: [
      copy('Preview a clip', '預覽影片'),
      copy('Edit subtitles', '修改字幕'),
      copy('Export options', '匯出選項'),
    ],
  },
  {
    id: 'fuelfit',
    title: copy('Nutrition journal', '飲食與健康記錄 App'),
    footage: 'recording',
    sandbox: true,
    platform: 'iOS',
    device: 'phone',
    collection: 'personal',
    overview: copy(
      'Choose a nutrition goal, build a profile and start a daily food journal.',
      '揀飲食目標、設定個人資料，再開始記錄每日飲食。',
    ),
    detail: copy(
      'I built the onboarding flow, food search and dashboard. You can skip body measurements and come back to them later.',
      '我開發咗目標設定、食物搜尋同每日記錄頁面。用戶可以先略過身體數據，之後再補填。',
    ),
    tech: ['SwiftUI', 'Swift', 'MVVM'],
    chapters: [
      copy('Get started', '開始設定'),
      copy('Choose a goal', '設定目標'),
      copy('Review the setup', '確認選擇'),
    ],
  },
  {
    id: 'notchhub',
    title: copy('Notch dashboard', '瀏海日程與學習工具'),
    footage: 'screens',
    sandbox: true,
    github: git('NotchHub'),
    platform: 'macOS',
    device: 'mac',
    collection: 'personal',
    overview: copy(
      'Open the calendar from the top of the Mac display, or fit in a short vocabulary review between meetings.',
      '由 Mac 螢幕頂部打開日程，兩個會議之間仲可以溫習幾個生字。',
    ),
    detail: copy(
      'I made the panel expand from the camera notch and stay open while you drag a file. On an external display the same controls live at the top edge.',
      '面板會由瀏海位置展開，拖住檔案時保持打開。用外接螢幕，都可以喺頂邊開啟。',
    ),
    tech: ['Swift', 'AppKit', 'SwiftUI'],
    chapters: [copy('Month view', '月曆'), copy('Week view', '每週日程'), copy('Study cards', '日文溫習卡')],
  },
  {
    id: 'capture',
    title: copy('Screen text capture', '螢幕文字辨識工具'),
    footage: 'screens',
    sandbox: true,
    github: git('CaptureText'),
    platform: 'macOS',
    device: 'mac',
    collection: 'personal',
    overview: copy(
      'Draw a rectangle around text on screen and paste it straight into a note.',
      '框選畫面上嘅文字，就可以直接貼去筆記。',
    ),
    detail: copy(
      'I designed the shortcut to return focus to the app you were using. You can review the recognized text, join lines or have it read aloud.',
      '用快捷鍵擷取後會自動返到原本嘅 App。亦可以預覽辨識結果、合併換行，或者朗讀文字。',
    ),
    tech: ['Swift', 'Vision', 'AppKit'],
    chapters: [
      copy('Capture options', '擷取方式'),
      copy('Recognized text', '辨識結果'),
      copy('Language settings', '語言設定'),
    ],
  },

  {
    id: 'developer-tools',
    collection: 'personal',
    platform: 'macOS',
    device: 'mac',
    footage: 'screens',
    github: git('DevWorkbench'),
    title: copy('Data formatter', '開發者資料轉換工具'),
    overview: copy(
      'Clean up JSON, compare text and convert files without uploading their contents.',
      '喺本機整理 JSON、比對文字同轉換資料格式，毋須上載檔案。',
    ),
    detail: copy(
      'I grouped the utilities around a searchable library. A developer can run several steps in order and save the sequence for the next file.',
      '我將常用工具放入可搜尋嘅工具庫。開發者可以依次處理多個步驟，再儲存成下次可用嘅流程。',
    ),
    tech: ['Swift', 'SwiftUI', 'AppKit'],
    chapters: [
      copy('Tool library', '工具庫'),
      copy('Validate JSON', '驗證 JSON'),
      copy('Formatted output', '格式化結果'),
    ],
  },
  {
    id: 'notes',
    collection: 'personal',
    platform: 'macOS',
    device: 'mac',
    footage: 'screens',
    github: git('EdgeNotes'),
    title: copy('Side-panel notes', '側邊筆記工具'),
    overview: copy(
      'Keep a note beside the window you’re working in.',
      '工作時從螢幕側邊抽出筆記，毋須切換視窗。',
    ),
    detail: copy(
      'I built an editor for small cards with folders, search and inline images. A checklist can be edited inside the card without leaving the current app.',
      '我設計咗支援資料夾、搜尋同內嵌圖片嘅筆記卡，可以直接喺卡片入面改清單。',
    ),
    tech: ['Swift', 'AppKit'],
    chapters: [copy('Folders', '資料夾'), copy('Notes', '筆記卡'), copy('Edit a checklist', '編輯清單')],
  },
  {
    id: 'menu-bar',
    collection: 'personal',
    platform: 'macOS',
    device: 'mac',
    footage: 'screens',
    github: git('BarPilot'),
    title: copy('Menu bar organizer', '選單列圖示管理工具'),
    overview: copy(
      'Choose which menu bar items stay visible and which ones wait in a second row.',
      '按使用習慣將選單列圖示分組，留低常用項目，其他收埋。',
    ),
    detail: copy(
      'I added separate layouts for each display and search for hidden items. Position changes are gated by the Mac’s accessibility permission.',
      '我為唔同顯示器提供獨立排列同搜尋功能。要先取得 Mac 輔助使用權限，先可以移動圖示。',
    ),
    tech: ['Swift', 'AppKit', 'Accessibility'],
    chapters: [
      copy('Set up', '設定'),
      copy('Organize icons', '整理圖示'),
      copy('Collapse the row', '收起圖示'),
    ],
  },
  {
    id: 'switches',
    collection: 'personal',
    platform: 'macOS',
    device: 'mac',
    footage: 'screens',
    github: git('QuickSwitch'),
    title: copy('System shortcuts', '系統快速開關'),
    overview: copy(
      'Change common Mac settings and keep the display awake for a meeting.',
      '喺選單列切換常用設定，開會期間保持螢幕喚醒。',
    ),
    detail: copy(
      'I brought the switches into one panel and added reusable profiles. A temporary change can end after a duration or at a chosen time.',
      '我將開關集中喺同一個面板，仲可以儲存常用組合。臨時設定可以喺指定時間或者一段時間後結束。',
    ),
    tech: ['Swift', 'AppKit'],
    chapters: [
      copy('Switch panel', '快速開關'),
      copy('Display controls', '顯示設定'),
      copy('Focus settings', '專注設定'),
    ],
  },
  {
    id: 'selection',
    collection: 'personal',
    platform: 'macOS',
    device: 'mac',
    footage: 'screens',
    github: git('SelectionBar'),
    title: copy('Text action palette', '文字選取工具列'),
    overview: copy(
      'Select text to open a row of actions right beside it.',
      '揀選文字後，可以就地開連結、轉換格式或者存成筆記。',
    ),
    detail: copy(
      'I made the toolbar configurable by app and by action. A selection can go directly to a chosen note, with its source attached.',
      '我加入按 App 同動作自訂工具列嘅功能，選取文字之後可以連同出處傳去指定筆記。',
    ),
    tech: ['Swift', 'AppKit', 'Accessibility'],
    chapters: [
      copy('Select text', '選取文字'),
      copy('Choose actions', '自訂動作'),
      copy('Toolbar settings', '工具列設定'),
    ],
  },
  {
    id: 'finder',
    collection: 'personal',
    platform: 'macOS',
    device: 'mac',
    footage: 'screens',
    github: git('SuperPilot'),
    title: copy('Finder automation', '檔案操作自動化工具'),
    overview: copy(
      'Put routine file operations within reach of the current Finder selection.',
      '喺 Finder 直接處理已選取嘅檔案，減少重複操作。',
    ),
    detail: copy(
      'I added a preview for batch renaming that flags conflicts before the files change. Supported operations can also be undone.',
      '我為批量改名加入預覽，修改之前先提示撞名，亦可以復原支援嘅操作。',
    ),
    tech: ['Swift', 'AppKit', 'Finder Sync'],
    chapters: [
      copy('Preferences', '偏好設定'),
      copy('Finder actions', '檔案操作'),
      copy('Shortcut library', '快捷功能'),
    ],
  },
  {
    id: 'browser-media',
    collection: 'personal',
    platform: 'Browser',
    device: 'mac',
    footage: 'screens',
    github: git('TGLocal'),
    title: copy('Media download manager', '瀏覽器媒體下載管理'),
    overview: copy(
      'Manage media downloads inside Telegram Web using the current browser session.',
      '直接喺 Telegram Web 管理媒體下載，沿用現有登入狀態。',
    ),
    detail: copy(
      'I added inline controls, readable file names and local progress records for resumable transfers. The interface here uses a sample conversation.',
      '我加入訊息旁嘅下載按鈕、易讀嘅檔名同本機進度記錄，方便繼續未完成嘅下載。畫面使用示例對話。',
    ),
    tech: ['JavaScript', 'WebExtension'],
    chapters: [
      copy('Inline controls', '訊息內操作'),
      copy('Media list', '媒體清單'),
      copy('Queue', '下載佇列'),
    ],
  },
  {
    id: 'life-guide',
    collection: 'personal',
    platform: 'iOS',
    device: 'phone',
    footage: 'screens',
    title: copy('Hong Kong life guide', '香港生活指南 App'),
    overview: copy(
      'Find a practical guide to a first job or a first flat, then save it for later.',
      '由第一次返工到第一次租樓，按生活情境搵資料，再將有用嘅篇章收藏。',
    ),
    detail: copy(
      'I built a Flutter guide with search, saved articles and a home screen that can put a reader’s interests first. A question sheet keeps the chosen topic alongside the question.',
      '我用 Flutter 開發分類、搜尋同收藏功能，首頁會按讀者嘅興趣排列主題。提問時可以帶埋文章背景。',
    ),
    tech: ['Flutter', 'Dart'],
    chapters: [
      copy('Browse topics', '瀏覽主題'),
      copy('Search the guide', '搜尋文章'),
      copy('Read and save', '閱讀同收藏'),
    ],
  },
  {
    id: 'message-hub',
    collection: 'personal',
    platform: 'Web',
    device: 'mac',
    footage: 'screens',
    title: copy('Multi-account inbox', '多帳戶訊息收件匣'),
    overview: copy(
      'Search across workspaces and choose which conversations a connected assistant can read.',
      '喺幾個帳戶搜尋訊息，逐個對話決定可唔可以俾連接嘅助手讀取。',
    ),
    detail: copy(
      'I built an account dashboard, conversation permissions and a local message search. The interface shown here runs on fictional accounts and messages.',
      '我整合咗帳戶狀態、逐個對話嘅授權管理同本機搜尋。示範畫面入面嘅帳戶同訊息全部都係虛構。',
    ),
    tech: ['TypeScript', 'Node.js', 'MCP'],
    chapters: [
      copy('Account overview', '帳戶總覽'),
      copy('Chat permissions', '對話權限'),
      copy('Find messages', '搜尋訊息'),
    ],
  },
  {
    id: 'market-alerts',
    collection: 'personal',
    platform: 'Web',
    device: 'mac',
    footage: 'screens',
    title: copy('Market alert dashboard', '市場監察及提醒系統'),
    overview: copy(
      'Follow a watchlist and review changes that triggered a notification. All symbols and prices in the demo are fictional.',
      '將觀察名單同觸發通知嘅變化集中顯示。示範內所有代號同價格均屬虛構。',
    ),
    detail: copy(
      'I connected a monitoring service to a web dashboard and Telegram alerts. The dashboard shows recent changes and lets me manage symbols without editing a configuration file.',
      '我將監察服務連接到網頁儀表板同 Telegram 提醒，方便睇最近變化，亦可以直接更新觀察名單。',
    ),
    tech: ['Python', 'Next.js', 'TypeScript'],
    chapters: [copy('Dashboard', '儀表板'), copy('Watchlist', '觀察名單'), copy('Screening', '篩選結果')],
  },
  {
    id: 'page-archive',
    collection: 'personal',
    platform: 'Browser',
    device: 'mac',
    footage: 'screens',
    title: copy('Document OCR archive', '文件影像及文字辨識工具'),
    overview: copy(
      'Organize pages from a document and extract Traditional Chinese text on the Mac.',
      '整理文件嘅頁面影像，再喺 Mac 本機辨識繁體中文。',
    ),
    detail: copy(
      'I separated capture in a browser extension from recognition on macOS. A page limit and a check for duplicate frames stop a run from repeating the same page.',
      '我將瀏覽器擴充功能嘅擷取流程，同 macOS 本機嘅文字辨識分開。設定頁數上限同重複檢查，就可以避免一直擷取同一頁。',
    ),
    tech: ['JavaScript', 'Swift', 'Vision'],
    chapters: [
      copy('Capture options', '擷取設定'),
      copy('Page limit', '頁數上限'),
      copy('Batch status', '處理狀態'),
    ],
  },
]

// Roles and client work without a public recording use the same navigation and search as the films.
// An entry deliberately has no device or movie unless a matching demonstration is available.
const cases: Project[] = [
  {
    id: 'operations',
    collection: 'company',
    company: 'TOYZEROPLUS',
    platform: 'Web',
    title: copy('Product & sales platform', '產品及銷售管理平台'),
    overview: copy(
      'Sales and product teams work from the same product and sales records.',
      '產品同銷售團隊共用一套產品資料同銷售記錄。',
    ),
    detail: copy(
      'I built the product and sales modules and parallelized dashboard requests, bringing load time from 1.6 to 0.8 seconds.',
      '我開發咗產品同銷售模組，將儀表板嘅請求改為並行處理，載入時間由 1.6 秒減到 0.8 秒。',
    ),
    tech: ['Next.js', 'TypeScript', 'AG Grid', 'MySQL'],
  },
  {
    id: 'publishing',
    collection: 'company',
    company: 'TOYZEROPLUS',
    platform: 'Web',
    title: copy('Marketing asset library', '宣傳素材及消息管理系統'),
    overview: copy(
      'An internal library for marketing materials and company news.',
      '集中管理市場推廣素材同公司消息嘅內部系統。',
    ),
    detail: copy(
      'I developed the asset and news modules alongside the product catalogue so teams could maintain campaign material in the same workspace.',
      '我喺產品資料平台加入宣傳素材同消息模組，方便團隊喺同一個地方更新內容。',
    ),
    tech: ['Next.js', 'React', 'Supabase'],
  },
  {
    id: 'campaigns',
    collection: 'company',
    company: 'TOYZEROPLUS',
    platform: 'Web',
    title: copy('Campaign reporting', '社交媒體推廣報表系統'),
    overview: copy(
      'Bring campaign posts from Xiaohongshu and Instagram into a report for the marketing team.',
      '將小紅書同 Instagram 推廣帖文整理成市場報表。',
    ),
    detail: copy(
      'The reporting workflow combines spreadsheet imports and Instagram data, groups posts by campaign and exports the results.',
      '系統整合試算表匯入同 Instagram 資料，按活動整理帖文，再匯出成效報表。',
    ),
    tech: ['TypeScript', 'PostgreSQL', 'Instagram API'],
  },
  {
    id: 'social-analytics',
    collection: 'company',
    company: 'TOYZEROPLUS',
    platform: 'Web',
    title: copy('Social analytics dashboard', '社交帳戶分析儀表板'),
    overview: copy(
      'Review Facebook and Instagram activity across accounts.',
      '集中查看 Facebook 同 Instagram 帳戶嘅活動。',
    ),
    detail: copy(
      'The dashboard separates accounts, posts and reports, so the team can move from a summary to the posts behind it.',
      '儀表板將帳戶、帖文同報表分開整理，團隊可以由整體表現追查到個別內容。',
    ),
    tech: ['Next.js', 'TypeScript', 'Drizzle'],
  },
  {
    id: 'production-forecast',
    collection: 'company',
    company: 'TOYZEROPLUS',
    platform: 'API',
    title: copy('Production forecasting', '產品生產週期預測系統'),
    overview: copy(
      'Estimate how long a new product may take to manufacture.',
      '用過往記錄估算新產品嘅生產時間。',
    ),
    detail: copy(
      'The forecasting service uses historical production runs to estimate lead time and a likely finish date for planning.',
      '預測服務根據過往產品嘅生產週期，估算所需日數同預計完成日期，供團隊排期。',
    ),
    tech: ['Python', 'Random forest', 'Flask'],
  },
  {
    id: 'camera',
    collection: 'company',
    company: 'TOYZEROPLUS',
    platform: 'Mobile web',
    title: copy('Augmented reality camera', '流動網頁 AR 相機'),
    overview: copy(
      'A mobile camera experience that places a 3D figure in the viewer’s surroundings.',
      '用手機瀏覽器將立體角色放入眼前嘅環境。',
    ),
    detail: copy(
      'The camera and 3D scene run together in a mobile browser. Visitors can open the experience from a link without installing a separate app.',
      '相機畫面同 3D 場景喺流動網頁結合，訪客打開連結就可以體驗，毋須另外安裝 App。',
    ),
    tech: ['Three.js', '8th Wall', 'Vite'],
  },
  {
    id: 'editorial',
    collection: 'company',
    company: 'TOYZEROPLUS',
    platform: 'Web',
    title: copy('Brand storytelling site', '品牌故事及內容網站'),
    overview: copy(
      'An editorial website for character stories and brand news.',
      '展示角色故事同最新消息嘅品牌網站。',
    ),
    detail: copy(
      'A content management system lets the team publish news and update story pages using a shared set of layouts.',
      '團隊可以透過內容管理系統發佈消息，重用版面更新角色故事。',
    ),
    tech: ['Next.js', 'Payload CMS', 'TypeScript'],
  },
  {
    id: 'keepsake',
    collection: 'company',
    company: 'TOYZEROPLUS',
    platform: 'Web',
    title: copy('Digital keepsake site', '產品留言體驗網站'),
    overview: copy(
      'A product code connects a physical keepsake with a digital message.',
      '透過產品編碼，將實物收藏品連結到數碼留言。',
    ),
    detail: copy(
      'The experience brings together the product page, a code entry step and a page for the message.',
      '網站將產品介紹、輸入編碼同留言頁串連成一個流程。',
    ),
    tech: ['Next.js', 'TypeScript'],
  },
  {
    id: 'pickup-shop',
    collection: 'company',
    company: 'TOYZEROPLUS',
    platform: 'Web',
    title: copy('Retail pickup storefront', '門市取貨電商網站'),
    overview: copy(
      'A Shopify storefront for shoppers who need product and pickup information together.',
      '將商品資料同門市取貨指引放喺同一個購物網站。',
    ),
    detail: copy(
      'The theme covers the catalogue, shopping bag, company introduction and pickup instructions.',
      '主題涵蓋商品、購物袋、品牌介紹同取貨指引，方便顧客落單前查閱。',
    ),
    tech: ['Shopify', 'Liquid', 'Tailwind CSS'],
  },
  {
    id: 'retail-mobile',
    collection: 'company',
    company: 'Omniwe',
    client: 'Chow Tai Fook',
    platform: 'iOS',
    title: copy('Retail store app', '零售流動應用程式'),
    overview: copy(
      'Give store teams access to retail media even when the network is unreliable.',
      '令門市人員喺網絡不穩時仍可使用零售 App 嘅媒體內容。',
    ),
    detail: copy(
      'I led iOS maintenance, moved media downloads into the background and migrated data access to GraphQL. I also worked on offline access and notifications.',
      '我主要負責 iOS 維護，將媒體下載移到背景，改用 GraphQL 讀取資料，亦參與離線功能同推送通知。',
    ),
    tech: ['React Native', 'TypeScript', 'GraphQL', 'WebView'],
  },
  {
    id: 'enterprise-cms',
    collection: 'company',
    company: 'Omniwe',
    client: 'Chow Tai Fook Jewellery Group',
    platform: 'Web',
    title: copy('Enterprise content management', '企業內容管理系統'),
    overview: copy(
      'A multilingual corporate website with market data and interactive 3D content.',
      '整合股價資訊同 3D 互動內容嘅多語言企業網站。',
    ),
    detail: copy(
      'I took the AEM site from requirements to release with more than twenty stakeholders, built reusable components and trained the team that would maintain it.',
      '我由需求分析跟到正式上線，協調超過二十位持份者、開發可重用組件，並培訓接手維護嘅團隊。',
    ),
    tech: ['Adobe AEM', 'Java', 'React', 'SEO'],
  },
  {
    id: 'pos',
    collection: 'company',
    company: 'Omniwe',
    platform: 'Web',
    title: copy('Point of sale (POS)', 'POS 銷售系統'),
    overview: copy(
      'Connect the checkout, inventory and loyalty records during a sale.',
      '收銀時同步處理庫存、付款同會員積分。',
    ),
    detail: copy(
      'I integrated multiple payment methods and live inventory updates, and worked on automated sales reports and the loyalty points workflow.',
      '我整合多種付款方式同即時庫存更新，亦負責銷售報表自動化同會員積分流程。',
    ),
    tech: ['React', 'Node.js', 'MySQL'],
  },
  {
    id: 'crm',
    collection: 'company',
    company: 'Omniwe',
    platform: 'Web',
    title: copy('Customer relationship management (CRM)', 'CRM 客戶關係系統'),
    overview: copy(
      'Help marketing teams understand customer groups and plan campaigns.',
      '幫市場團隊了解唔同客群，安排推廣活動。',
    ),
    detail: copy(
      'I worked on customer segmentation, behaviour tracking, automated marketing tools and reports that make the differences between groups visible.',
      '我參與客戶分層、行為追蹤、推廣自動化同數據報表，方便團隊比較各組客戶嘅反應。',
    ),
    tech: ['React', 'Node.js', 'PostgreSQL'],
  },

  {
    id: 'beauty-commerce',
    collection: 'company',
    company: 'Datawords',
    client: 'Valentino Beauty',
    platform: 'Web',
    title: copy('Beauty e-commerce platform', '美容品牌電商平台'),
    overview: copy(
      'A retail site designed around image-heavy collections and product pages.',
      '以產品相片同系列頁面為主嘅品牌網店。',
    ),
    detail: copy(
      'I developed reusable interfaces and worked on server rendering, data refreshes and lazy image loading to bring shopping pages on screen sooner.',
      '我開發可重用介面，配合伺服器端渲染、資料更新同圖片延遲載入，加快購物頁面顯示。',
    ),
    tech: ['Next.js', 'React', 'SWR', 'TypeScript'],
  },
  {
    id: 'corporate-site',
    collection: 'company',
    company: 'Datawords',
    client: 'Johnson Electric',
    platform: 'Web',
    title: copy('Corporate website', '企業資訊網站'),
    overview: copy(
      'Modernize an existing enterprise website and the components behind it.',
      '更新現有企業網站介面同背後嘅組件。',
    ),
    detail: copy(
      'I worked with project managers and designers to translate business requirements into reusable page components.',
      '我同項目經理及設計師合作，將業務需求整理成唔同頁面都可以重用嘅組件。',
    ),
    tech: ['React', 'JavaScript', 'CSS'],
  },
  {
    id: 'o2o',
    collection: 'company',
    company: 'Datawords',
    platform: 'Web',
    title: copy('Online-to-offline platform', 'O2O 線上線下整合平台'),
    overview: copy(
      'Maintain the web platform and follow how visitors find and use it.',
      '維護連接線上同線下服務嘅網站，了解訪客點樣搵到同使用平台。',
    ),
    detail: copy(
      'I maintained the application and reported on search performance and visitor behaviour so the team could review what changed.',
      '我維護平台、改善搜尋表現，並整理訪客行為報告，俾團隊追蹤成效。',
    ),
    tech: ['JavaScript', 'SEO', 'Web analytics'],
  },
  {
    id: 'delivery',
    collection: 'company',
    company: 'Datawords',
    platform: 'DevOps',
    title: copy('Test & deployment pipeline', '測試及部署自動化'),
    overview: copy(
      'Move repeatable checks and web releases into a shared delivery process.',
      '將重複測試同網站發佈步驟整合成團隊共用流程。',
    ),
    detail: copy(
      'I put applications in containers and set up automated testing and deployment jobs for the development team.',
      '我將應用程式容器化，並為開發團隊設定自動化測試同部署工作。',
    ),
    tech: ['Docker', 'Jenkins'],
  },
  {
    id: 'global-commerce',
    collection: 'company',
    company: 'KICKS CREW',
    platform: 'Web',
    title: copy('International e-commerce', '跨境電商平台'),
    overview: copy(
      'A footwear marketplace with sales across multiple countries.',
      '支援多個國家銷售嘅球鞋電商平台。',
    ),
    detail: copy(
      'I worked on the web application and back-office tools for international sales, including deployment automation on Alibaba Cloud.',
      '我參與銷售平台同內部管理工具開發，並喺阿里雲上自動部署網頁應用。',
    ),
    tech: ['PHP', 'MySQL', 'Alibaba Cloud'],
  },
  {
    id: 'erp',
    collection: 'company',
    company: 'KICKS CREW',
    platform: 'Web',
    title: copy('Inventory & ERP integration', 'ERP 整合及 SKU 庫存管理'),
    overview: copy('Track stock by SKU across warehouses and branches.', '按 SKU 追蹤唔同倉庫同分店嘅庫存。'),
    detail: copy(
      'I added saved sort orders and database version updates to the internal system. The team could repeat an update without setting up the view again, saving several minutes each time.',
      '我為內部系統加入排序記錄同資料庫版本更新。團隊下次更新可以沿用舊設定，每次節省幾分鐘。',
    ),
    tech: ['Express.js', 'MySQL', 'PHP', 'JWT'],
  },
  {
    id: 'notifications',
    collection: 'company',
    company: 'KICKS CREW',
    platform: 'Messaging',
    title: copy('Order messaging system', '訂單通知及推廣系統'),
    overview: copy(
      'Send order updates and promotions through the channels customers use.',
      '透過顧客常用嘅渠道發送訂單消息同優惠。',
    ),
    detail: copy(
      'I connected third-party messaging APIs to order and promotional workflows for WhatsApp and email.',
      '我串連第三方通訊 API，將訂單資訊同推廣消息整合到 WhatsApp 同電郵流程。',
    ),
    tech: ['Twilio', 'WhatsApp', 'Email'],
  },
  {
    id: 'decisions',
    collection: 'study',
    school: 'University of Greenwich',
    platform: '2026',
    title: copy('AI decision support', 'AI 企業決策支援系統'),
    overview: copy(
      'A final-year computing project exploring how AI could support enterprise decisions.',
      '計算學畢業專題，研究點樣用 AI 協助企業決策。',
    ),
    detail: copy(
      'I focused on enterprise management, exploring where an AI assistant could help a team interpret information before making a decision.',
      '我以企業管理為題，探討團隊做決定之前，可以點樣透過 AI 整理同理解資料。',
    ),
    tech: ['AI', 'Decision support'],
  },
  {
    id: 'book-kiosk',
    collection: 'study',
    school: 'Hong Kong Institute of Vocational Education',
    platform: '2020',
    title: copy('Automated book kiosk', '自動化圖書機'),
    overview: copy(
      'A working mechanical model with a web application and cloud database.',
      '結合網頁應用同雲端資料庫嘅圖書機模型。',
    ),
    detail: copy(
      'For my higher diploma project I wrote the web application and the Python controls for the physical model, then set up the database and deployment on Google Cloud.',
      '我負責高級文憑專題嘅網頁、實體模型 Python 控制程式，同 Google Cloud 資料庫及部署。',
    ),
    tech: ['Python', 'Java', 'JSP', 'Google Cloud'],
  },
  {
    id: 'theme-migration',
    collection: 'personal',
    platform: 'Developer tools',
    github: git('react-vue-to-shopify-liquid-skill'),
    title: copy('Storefront migration tool', '網店主題遷移工具'),
    overview: copy(
      'A workflow for translating a React or Vue storefront into a Shopify theme.',
      '將 React 或 Vue 網店介面逐部分轉成 Shopify 主題。',
    ),
    detail: copy(
      'I wrote a coding assistant skill that maps the original layout to Liquid templates, sections and snippets. Each stage includes a check in the theme preview.',
      '我將遷移流程寫成開發助手技能，先整理頁面結構，再拆成 Liquid 範本、區段同共用元件，每步都會喺主題預覽核對。',
    ),
    tech: ['Shopify Liquid', 'React', 'Vue'],
  },
  {
    id: 'transit-board',
    collection: 'personal',
    platform: 'Embedded',
    title: copy('E-paper transit display', '電子墨水交通資訊屏'),
    overview: copy(
      'A glance at the next bus, light rail arrivals and the chance of rain before leaving home.',
      '出門前望一眼，就知巴士同輕鐵幾時到，以及今日會唔會落雨。',
    ),
    detail: copy(
      'I designed a low-power e-paper dashboard around Hong Kong open data. It wakes up to refresh arrival and weather information, then returns to sleep.',
      '我用香港開放數據設計低耗電電子墨水屏，定時喚醒裝置，更新交通同天氣資訊後再休眠。',
    ),
    tech: ['C++', 'ESP32', 'PlatformIO'],
  },
  {
    id: 'gallery-site',
    collection: 'personal',
    platform: 'Web',
    title: copy('Interactive gallery site', '互動畫廊網站'),
    overview: copy(
      'An image gallery and a project archive with animated navigation.',
      '以相片瀏覽同項目目錄兩個角度展示創作，加入動態導覽。',
    ),
    detail: copy(
      'I built the gallery interactions and the project layout, and integrated a content management system for the site.',
      '我開發畫廊互動、項目排版同導覽動畫，亦整合咗網站內容管理系統。',
    ),
    tech: ['Next.js', 'GSAP', 'Payload CMS'],
  },
]

// The front of the index pairs storefronts with the systems behind them.
// All other work keeps its relative order within each collection.
const featured = [
  'store',
  'goals',
  'operations',
  'retail-mobile',
  'production-forecast',
  'pickup-shop',
  'cards',
  'beauty-commerce',
  'pos',
  'crm',
  'erp',
  'global-commerce',
  'campaigns',
  'social-analytics',
  'booking',
  'enterprise-cms',
]
const rank = (p: Project) => {
  const index = featured.indexOf(p.id)
  return index === -1 ? featured.length : index
}
export const projects: Project[] = [
  ...[...films, ...cases].filter((p) => p.collection === 'company').sort((a, b) => rank(a) - rank(b)),
  ...films.filter((p) => p.collection === 'personal'),
  ...cases.filter((p) => p.collection === 'personal'),
  ...cases.filter((p) => p.collection === 'study'),
]
// Keep each employer's case links identical on the timeline and printed résumé.
const featuredByEmployer: Record<Employer, string[]> = {
  TOYZEROPLUS: ['store', 'goals', 'operations'],
  Omniwe: ['retail-mobile', 'pos', 'crm'],
  Datawords: ['beauty-commerce', 'corporate-site'],
  'KICKS CREW': ['global-commerce', 'erp'],
}
export function employerExamples(company: Employer) {
  return projects.filter((p) => projectGroup(p) === company && featuredByEmployer[company].includes(p.id))
}
export const reelProjects = films.filter(
  (p) => p.footage !== 'screens' || p.id === 'capture' || p.id === 'notchhub',
)

export function normalizeQuery(search: string) {
  return search
    .trim()
    .toLowerCase()
    .replace(/\bomewe\b/g, 'omniwe')
}

// A POS search shouldn't include PostgreSQL and iOS shouldn't match "kiosk".
const acronyms = new Set(['pos', 'crm', 'ios', 'cms', 'ocr', 'api', 'erp', 'ai', 'java'])
export function matchesProject(p: Project, search: string) {
  const terms = [
    p.id,
    p.title.en,
    p.title.zh,
    credit(p, 'en'),
    credit(p, 'zh'),
    p.platform,
    ...p.tech,
    p.collection === 'company' ? p.client : '',
    p.collection === 'personal' ? p.github?.split('/').pop() : '',
  ]
    .join(' ')
    .toLowerCase()
  return normalizeQuery(search)
    .split(/\s+/)
    .every((token) =>
      acronyms.has(token) ? terms.split(/[^a-z0-9]+/).includes(token) : terms.includes(token),
    )
}
