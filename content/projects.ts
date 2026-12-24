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
type Chapter = Localized & { caption: Localized }
function step(en: string, zh: string, line: string, subtitle: string): Chapter {
  return { en, zh, caption: copy(line, subtitle) }
}

export type FilmProject = Project & {
  device: Device
  footage: 'recording' | 'screens' | 'reconstruction'
  chapters: [Chapter, Chapter, Chapter]
  sandbox?: true
}

export const footageLabels = {
  reconstruction: copy('Recreated demo', '重建示範'),
  recording: copy('App recording · Guided demo', '實際錄屏 · 操作示意'),
  screens: copy('App screens · Guided demo', '真實介面 · 操作示意'),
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
      'Preview a figure and add it to the bag without losing your place in the release list.',
      '喺發售清單即場放大睇公仔，揀好就加入購物袋，繼續睇下一款。',
    ),
    detail: copy(
      'I used the same Liquid templates for the design preview and Shopify theme, so the team could review the actual product and bag interactions. The rabbit figure here was made for this portfolio.',
      '我將 Shopify 主題同設計預覽共用一套 Liquid 範本，團隊可以直接試商品同購物袋嘅互動。片中嘅兔仔係為呢個網站製作。',
    ),
    tech: ['Shopify', 'Liquid', 'JavaScript'],
    chapters: [
      step(
        'Quick view',
        '快速預覽',
        'Open Quick view straight from the release list.',
        '喺發售清單撳「Quick view」睇新款。',
      ),
      step(
        'Inspect the figure',
        '睇清細節',
        'Check the close-up and price without opening another page.',
        '留喺同一頁，睇清楚造型同價錢。',
      ),
      step(
        'Add to bag',
        '加入購物袋',
        'Add the figure and check the subtotal in the side panel.',
        '加入購物袋，側欄即時顯示小計。',
      ),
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
      'Turn a sentence into measurable goals in under a minute. The same first draft took about ten minutes in Excel.',
      '打一句目標，唔使一分鐘就有附帶衡量指標嘅 OKR 初稿。以前用 Excel 要約十分鐘。',
    ),
    detail: copy(
      'I built the assistant and the shared planning grid at TOYZEROPLUS. Drafting fell from about ten minutes in Excel to under one. Version checks keep one reviewer from overwriting another.',
      '我喺 TOYZEROPLUS 開發咗 AI 助手同協作表格。以往用 Excel 起稿要約十分鐘，而家唔使一分鐘。版本檢查可以避免同事互相覆蓋評分。',
    ),
    tech: ['Next.js', 'Vercel AI SDK', 'Supabase'],
    chapters: [
      step(
        'Describe a goal',
        '描述目標',
        'Describe a goal in one line and choose Draft OKR.',
        '用一句話講目標，再撳「Draft OKR」。',
      ),
      step(
        'Review the draft',
        '審閱草稿',
        'Review the three measurable targets suggested by AI.',
        'AI 拆出三個量度指標，逐項核對目標值。',
      ),
      step(
        'Track results',
        '追蹤進度',
        'Accept the draft to track the team’s progress each week.',
        '採用草稿後，逐星期睇團隊進度。',
      ),
    ],
  },
  {
    id: 'operations',
    title: copy('Product & content platform', '產品與內容管理平台'),
    footage: 'reconstruction',
    sandbox: true,
    company: 'TOYZEROPLUS',
    platform: 'Web',
    device: 'mac',
    collection: 'company',
    overview: copy(
      'Find a product, its campaign artwork and its brand story together. Collectors can use the product code to read a message.',
      '由同一款產品搵到銷售記錄、宣傳素材同品牌故事。收藏者輸入產品編碼，就睇到對應留言。',
    ),
    detail: copy(
      'I connected product and sales records with marketing assets, brand publishing and product-code messages in one platform. Loading dashboard requests in parallel cut the wait from 1.6 to 0.8 seconds.',
      '我喺同一個平台整合產品、銷售、宣傳素材、品牌消息同產品留言。儀表板改成並行查詢，載入時間由 1.6 秒減到 0.8 秒。',
    ),
    tech: ['Next.js', 'TypeScript', 'AG Grid', 'MySQL', 'Supabase', 'Payload CMS', 'React'],
    chapters: [
      step(
        'Find a product',
        '揀產品',
        'Open one product to check sales and find its campaign assets.',
        '揀一款產品，即時睇銷售記錄同宣傳素材。',
      ),
      step(
        'Brand materials',
        '揀素材',
        'Choose an approved image and preview it in the brand story.',
        '揀已核准嘅相，預覽品牌故事嘅版面。',
      ),
      step(
        'Open the message',
        '讀留言',
        'Enter the code on the product to reveal its message.',
        '輸入產品上嘅編碼，打開專屬留言。',
      ),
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
      'Move the light over one design and compare foil finishes before sending a card to print.',
      '同一張卡試唔同燙箔效果，移動光源睇反光位置，送印前就可以揀工藝。',
    ),
    detail: copy(
      'Part of my work on a card production workspace. I’ve recreated the finish comparison with a fictional collection, keeping the studio’s card art and print files private.',
      '呢個係我參與開發嘅卡牌製作平台其中一部分。示範用虛構系列重現工藝比較，保留原有卡圖同印刷檔案私隱。',
    ),
    tech: ['TypeScript', 'React', 'PostgreSQL'],
    chapters: [
      step(
        'Matte sample',
        '啞面樣辦',
        'Start with a matte sample of the artwork.',
        '先睇啞面版本，作為比較。',
      ),
      step(
        'Move the light',
        '移動光源',
        'Choose gold foil and tilt the card to see the reflection move.',
        '揀燙金，再轉動卡面睇反光。',
      ),
      step(
        'Compare finishes',
        '比較工藝',
        'Compare both finishes on the same design before printing.',
        '同一張卡並排試兩種工藝，印之前先決定。',
      ),
    ],
  },
  {
    id: 'campaigns',
    title: copy('Social media analytics', '社交媒體分析及報表系統'),
    footage: 'reconstruction',
    sandbox: true,
    company: 'TOYZEROPLUS',
    platform: 'Web',
    device: 'mac',
    collection: 'company',
    overview: copy(
      'Compare Instagram, Facebook and Xiaohongshu campaigns, trace a result to the original post and export a report.',
      '集中比較 Instagram、Facebook 同小紅書嘅推廣成效，由總數追到原帖，再匯出報表。',
    ),
    detail: copy(
      'I combined account analytics and campaign reporting. The team can import posts from spreadsheets, compare them with connected accounts, drill down to individual posts and export the results.',
      '我將社交帳戶儀表板同推廣報表整合。市場團隊可以匯入試算表，對照已連接帳戶嘅數據，由活動成效追到個別帖文，再匯出結果。',
    ),
    tech: ['Next.js', 'TypeScript', 'PostgreSQL', 'Drizzle', 'Instagram API'],
    chapters: [
      step(
        'Import posts',
        '匯入帖文',
        'Combine a spreadsheet with connected social accounts.',
        '匯入試算表，同已連接嘅社交帳戶一齊分析。',
      ),
      step(
        'Inspect a post',
        '追查帖文',
        'Select a campaign to see which post drove the most engagement.',
        '揀推廣活動，追查邊篇帖文帶嚟最多互動。',
      ),
      step(
        'Export',
        '匯出報表',
        'Check the channel breakdown and export the campaign report.',
        '核對各個平台嘅數字，再匯出活動報表。',
      ),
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
      'Choose a table without leaving the conversation. A final availability check catches overlapping requests.',
      '喺私訊入面揀位同收確認編號，系統落實訂座前會再查一次，避免重複留位。',
    ),
    detail: copy(
      'I built a flow that checks the table again at confirmation and detects overlapping requests. The demo uses fictional seats and never makes a reservation.',
      '我做咗確認前再次查位同重複訂座檢查。示範只用虛構座位，唔會實際留枱。',
    ),
    tech: ['Node.js', 'SQLite', 'Instagram Messaging'],
    chapters: [
      step(
        'Choose seats',
        '揀座位',
        'Ask for a table for two and select a window seat in chat.',
        '私訊訂兩位，直接喺對話揀窗邊座位。',
      ),
      step(
        'Select a time',
        '揀時間',
        'Pick a time from the available slots.',
        '喺可訂時段入面揀晚上七點半。',
      ),
      step(
        'Confirm',
        '確認訂座',
        'Confirm the details and get a booking code in the same chat.',
        '確認後再查一次空位，訂座編號即時傳返嚟。',
      ),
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
      'Local Whisper turns speech into timed captions on your Mac. Edit a line, then export an SRT file or a subtitled video.',
      '本機 Whisper 將影片人聲轉成有時間碼嘅字幕。校對後可以匯出 SRT，或者將字幕直接燒入影片。',
    ),
    detail: copy(
      'I connected Whisper to the timeline so a recording becomes editable cues on the Mac. Each line can be checked against its audio. Preview and export share subtitle styles and line breaks.',
      '我將本機 Whisper 語音辨識接入時間軸，每句字幕都可以對住原聲校正。預覽同輸出共用樣式，換行位置保持一致。',
    ),
    tech: ['Tauri', 'Rust', 'Whisper', 'FFmpeg'],
    chapters: [
      step(
        'Local AI',
        '本機辨識',
        'Open the clip and start Whisper on the Mac. Audio stays local.',
        '打開影片，揀本機 Whisper，唔使上載聲音。',
      ),
      step(
        'Speech to text',
        '人聲變字幕',
        'Speech becomes timed text. Correct a line in the preview.',
        '人聲變成有時間碼嘅字幕，撳一句就可以校對。',
      ),
      step(
        'Export SRT',
        '匯出字幕',
        'Export an SRT file, or burn the captions into the video.',
        '匯出 SRT，或者直接將字幕燒入影片。',
      ),
    ],
  },
  {
    id: 'capture',
    title: copy('Screen text capture', '螢幕文字辨識工具'),
    footage: 'screens',
    sandbox: true,
    platform: 'macOS',
    device: 'mac',
    collection: 'personal',
    github: git('CaptureText'),
    overview: copy(
      'Press Control + Shift + 2 and drag over text in an image. The words go straight to the clipboard, ready to paste.',
      '按 Control + Shift + 2，框住圖片上嘅字，OCR 結果即刻複製到剪貼簿，返原本視窗就貼得。',
    ),
    detail: copy(
      'I built a region selector around on-device Vision OCR. It sends recognised words straight to the clipboard and returns focus to the original app. Control + Shift + 3 repeats the last region.',
      '我用 Vision 喺本機辨識框選範圍，複製文字後將焦點交返原本嘅 App。要擷取同一個位置，按 Control + Shift + 3 就得。',
    ),
    tech: ['Swift', 'Vision', 'AppKit'],
    chapters: [
      step(
        'Shortcut',
        '啟動快捷鍵',
        'Press Control + Shift + 2 over any image with text.',
        '畫面有字但揀唔到？按 Control + Shift + 2。',
      ),
      step(
        'Select an area',
        '框選範圍',
        'Drag around the words. Releasing the mouse copies the OCR result.',
        '框住想要嘅字，放手就會辨識兼複製。',
      ),
      step(
        'Paste text',
        '貼上文字',
        'Press ⌘V to paste editable text back in your document.',
        '返原本視窗按 ⌘V，就可以直接改啲字。',
      ),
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
      'Trace a character, hide the guide and try again from memory. Difficult characters return sooner.',
      '先跟筆順寫，再收起提示默寫。未熟嘅字會早啲再出現，練習時間留俾最需要重溫嘅字。',
    ),
    detail: copy(
      'I paired PencilKit practice sheets with short recall sessions. The app saves each answer as you go and brings difficult characters back sooner.',
      '我用 PencilKit 做手寫練習，配合短時間嘅主動回想。每答一題即時儲存，未熟嘅字會早啲再出現。',
    ),
    tech: ['SwiftUI', 'PencilKit', 'PDFKit'],
    chapters: [
      step(
        'Choose a lesson',
        '揀課程',
        'Open the kana lesson to practise one character at a time.',
        '揀五十音課程，每次專心練一個字。',
      ),
      step(
        'Pick a character',
        '揀假名',
        'Pick あ on the chart to open its handwriting sheet.',
        '喺五十音表揀「あ」，打開手寫練習紙。',
      ),
      step(
        'Write from memory',
        '默寫',
        'Trace あ once, then try the next square without a guide.',
        '先描一次「あ」，再喺空格試吓默寫。',
      ),
    ],
  },
  {
    id: 'notchhub',
    title: copy('Notch dashboard', '瀏海日程與學習工具'),
    footage: 'screens',
    sandbox: true,
    platform: 'macOS',
    device: 'mac',
    collection: 'personal',
    github: git('NotchHub'),
    overview: copy(
      'Peek at the week and review a vocabulary card from the Mac notch without switching apps.',
      '由 Mac 瀏海拉開每週日程，等開會嗰幾分鐘仲可以揭卡溫生字，毋須切換 App。',
    ),
    detail: copy(
      'I made the panel expand from the camera notch and stay open while you drag a file. On an external display the same controls live at the top edge.',
      '面板會由瀏海位置展開，拖住檔案時保持打開。用外接螢幕，都可以喺頂邊開啟。',
    ),
    tech: ['Swift', 'AppKit', 'SwiftUI'],
    chapters: [
      step(
        'Open calendar',
        '打開月曆',
        'Open the calendar from the notch without leaving your window.',
        '移到 Mac 瀏海，唔使切換 App 就睇到月曆。',
      ),
      step(
        'Plan the week',
        '每週日程',
        'Switch to the week view to spot a gap between meetings.',
        '轉去每週日程，搵出會議之間嘅空檔。',
      ),
      step(
        'Study a word',
        '溫習生字',
        'Use that gap for a quick Japanese vocabulary card.',
        '用幾分鐘空檔，喺同一個面板溫習日文。',
      ),
    ],
  },
  {
    id: 'developer-tools',
    title: copy('Data formatter', '開發者資料轉換工具'),
    footage: 'screens',
    platform: 'macOS',
    device: 'mac',
    collection: 'personal',
    github: git('DevWorkbench'),
    overview: copy(
      'Validate and format JSON locally. Save a sequence of conversions to reuse on the next file.',
      '喺本機驗證同排好 JSON，常用嘅幾個轉換步驟可以儲低，下次成套重用。',
    ),
    detail: copy(
      'I grouped the utilities around a searchable library. A developer can run several steps in order and save the sequence for the next file.',
      '我將常用工具放入可搜尋嘅工具庫。開發者可以依次處理多個步驟，再儲存成下次可用嘅流程。',
    ),
    tech: ['Swift', 'SwiftUI', 'AppKit'],
    chapters: [
      step(
        'Find a tool',
        '搵工具',
        'Choose JSON from the local tool library.',
        '喺本機工具庫揀 JSON 格式化工具。',
      ),
      step(
        'Paste JSON',
        '貼上 JSON',
        'Paste a single line of JSON into Input.',
        '將一行 JSON 貼入左邊嘅輸入欄。',
      ),
      step(
        'Read the result',
        '睇結果',
        'Check the indented result and copy it without uploading data.',
        '右邊即時排好縮排，資料全程留喺本機。',
      ),
    ],
  },
  {
    id: 'notes',
    title: copy('Side-panel notes', '側邊筆記工具'),
    footage: 'screens',
    platform: 'macOS',
    device: 'mac',
    collection: 'personal',
    github: git('EdgeNotes'),
    overview: copy(
      'Pull a note in from the edge of the screen and edit a checklist beside the window you’re working in.',
      '由螢幕邊拉出筆記，對住原本個視窗就可以改清單，唔使來回切 App。',
    ),
    detail: copy(
      'I built an editor for small cards with folders, search and inline images. A checklist can be edited inside the card without leaving the current app.',
      '我設計咗支援資料夾、搜尋同內嵌圖片嘅筆記卡，可以直接喺卡片入面改清單。',
    ),
    tech: ['Swift', 'AppKit'],
    chapters: [
      step(
        'Open the edge',
        '拉出側欄',
        'Pull out the side panel and choose a folder.',
        '由螢幕邊拉出筆記欄，打開收件匣。',
      ),
      step(
        'Pick a note',
        '揀筆記',
        'Open the checklist beside the window you’re using.',
        '喺原本視窗旁邊打開工作清單。',
      ),
      step(
        'Edit in place',
        '即場修改',
        'Edit the list in place, then tuck the panel away.',
        '直接喺卡片改清單，寫完就收返側欄。',
      ),
    ],
  },
  {
    id: 'menu-bar',
    title: copy('Menu bar organizer', '選單列圖示管理工具'),
    footage: 'screens',
    platform: 'macOS',
    device: 'mac',
    collection: 'personal',
    github: git('BarPilot'),
    overview: copy(
      'Keep frequently used icons visible and tuck the rest away. Each display remembers its own arrangement.',
      '常用圖示留喺選單列，其他收埋。每個螢幕都可以有自己一套排列。',
    ),
    detail: copy(
      'I added separate layouts for each display and search for hidden items. Position changes are gated by the Mac’s accessibility permission.',
      '我為唔同顯示器提供獨立排列同搜尋功能。要先取得 Mac 輔助使用權限，先可以移動圖示。',
    ),
    tech: ['Swift', 'AppKit', 'Accessibility'],
    chapters: [
      step(
        'Set visibility',
        '顯示設定',
        'Choose which menu bar items should stay in view.',
        '揀邊啲選單列圖示要長期顯示。',
      ),
      step(
        'Organise icons',
        '整理圖示',
        'Move less-used items out of the main row.',
        '將唔常用嘅圖示移出主列，騰返空間。',
      ),
      step(
        'Reveal the rest',
        '展開圖示',
        'Open the extra row when you need a hidden tool.',
        '有需要先展開第二行，搵返收起咗嘅工具。',
      ),
    ],
  },
  {
    id: 'switches',
    title: copy('System shortcuts', '系統快速開關'),
    footage: 'screens',
    platform: 'macOS',
    device: 'mac',
    collection: 'personal',
    github: git('QuickSwitch'),
    overview: copy(
      'Keep the Mac awake for a meeting and set a timer to restore the normal setting afterwards.',
      '開會前設定保持喚醒嘅時間，夠鐘就自動還原，散會後唔使記住改返。',
    ),
    detail: copy(
      'I brought the switches into one panel and added reusable profiles. A temporary change can end after a duration or at a chosen time.',
      '我將開關集中喺同一個面板，仲可以儲存常用組合。臨時設定可以喺指定時間或者一段時間後結束。',
    ),
    tech: ['Swift', 'AppKit'],
    chapters: [
      step(
        'Open controls',
        '快速開關',
        'Open the menu panel instead of searching System Settings.',
        '由選單列打開常用開關，唔使逐頁搵設定。',
      ),
      step(
        'Group shortcuts',
        '整理捷徑',
        'Find display and power controls together.',
        '喺同一個面板搵到顯示器同電源控制。',
      ),
      step(
        'Set a timer',
        '計時還原',
        'Set a time limit to keep the display awake for a meeting.',
        '設定會議期間保持喚醒，時間一到自動還原。',
      ),
    ],
  },
  {
    id: 'selection',
    title: copy('Text action palette', '文字選取工具列'),
    footage: 'screens',
    platform: 'macOS',
    device: 'mac',
    collection: 'personal',
    github: git('SelectionBar'),
    overview: copy(
      'Select a passage and save it with its source, without copying the two separately.',
      '揀一段文字，連同出處一齊存入筆記，唔使分兩次複製。',
    ),
    detail: copy(
      'I made the toolbar configurable by app and by action. A selection can go directly to a chosen note, with its source attached.',
      '我加入按 App 同動作自訂工具列嘅功能，選取文字之後可以連同出處傳去指定筆記。',
    ),
    tech: ['Swift', 'AppKit', 'Accessibility'],
    chapters: [
      step(
        'Select text',
        '選取文字',
        'Select a passage to bring up actions beside the cursor.',
        '揀一段文字，工具列即刻喺旁邊出現。',
      ),
      step(
        'Choose actions',
        '揀動作',
        'Choose the actions you need, such as search or copy.',
        '揀常用動作，例如搜尋或者複製。',
      ),
      step(
        'Keep the source',
        '保存出處',
        'Send the passage and its source together. Confirm the note.',
        '將內容連出處送去筆記，確認後儲存。',
      ),
    ],
  },
  {
    id: 'finder',
    title: copy('Finder automation', '檔案操作自動化工具'),
    footage: 'screens',
    platform: 'macOS',
    device: 'mac',
    collection: 'personal',
    github: git('SuperPilot'),
    overview: copy(
      'Preview a whole batch of filenames and catch naming conflicts before changing anything in Finder.',
      '喺 Finder 批量改名前先睇新舊檔名，有撞名就先處理，再一次過改。',
    ),
    detail: copy(
      'I added a preview for batch renaming that flags conflicts before the files change. Supported operations can also be undone.',
      '我為批量改名加入預覽，修改之前先提示撞名，亦可以復原支援嘅操作。',
    ),
    tech: ['Swift', 'AppKit', 'Finder Sync'],
    chapters: [
      step(
        'Pick files',
        '揀檔案',
        'Open Batch Rename and select several files.',
        '打開批量改名，一次過揀幾個檔案。',
      ),
      step(
        'Preview names',
        '預覽改名',
        'Check the proposed filenames for conflicts before renaming.',
        '先對照新舊檔名，改名之前檢查有冇撞名。',
      ),
      step(
        'Rename together',
        '批量套用',
        'Resolve any conflicts, then apply the change to the whole batch.',
        '確認冇撞名，先一次過套用到全部檔案。',
      ),
    ],
  },
  {
    id: 'browser-media',
    title: copy('Media download manager', '瀏覽器媒體下載管理'),
    footage: 'screens',
    platform: 'Browser',
    device: 'mac',
    collection: 'personal',
    github: git('TGLocal'),
    overview: copy(
      'Queue downloads beside Telegram Web messages and resume unfinished work from local history.',
      '喺 Telegram Web 訊息旁邊排隊下載，本機會記住進度，下次可以繼續。',
    ),
    detail: copy(
      'I added inline controls, readable file names and local progress records for resumable transfers. The interface here uses a sample conversation.',
      '我加入訊息旁嘅下載按鈕、易讀嘅檔名同本機進度記錄，方便繼續未完成嘅下載。畫面使用示例對話。',
    ),
    tech: ['JavaScript', 'WebExtension'],
    chapters: [
      step(
        'From a message',
        '訊息內操作',
        'Queue an attachment from its message in Telegram Web.',
        '喺 Telegram Web 訊息旁邊撳下載。',
      ),
      step(
        'Choose media',
        '揀媒體',
        'Select the items you want from the media list.',
        '打開媒體清單，一次過揀要下載嘅檔案。',
      ),
      step(
        'Check progress',
        '查看佇列',
        'Check the local queue to see what still needs downloading.',
        '睇本機記錄，就知仲有邊幾個檔案未下載。',
      ),
    ],
  },
  {
    id: 'page-archive',
    title: copy('Document OCR archive', '文件影像及文字辨識工具'),
    footage: 'screens',
    platform: 'Browser',
    device: 'mac',
    collection: 'personal',
    overview: copy(
      'Capture document pages once, skip repeated frames and extract Traditional Chinese text locally on the Mac.',
      '批量擷取文件頁面，遇到重複畫面就停，再喺 Mac 本機辨識繁體中文。',
    ),
    detail: copy(
      'I separated capture in a browser extension from recognition on macOS. A page limit and a check for duplicate frames stop a run from repeating the same page.',
      '我將瀏覽器擴充功能嘅擷取流程，同 macOS 本機嘅文字辨識分開。設定頁數上限同重複檢查，就可以避免一直擷取同一頁。',
    ),
    tech: ['JavaScript', 'Swift', 'Vision'],
    chapters: [
      step(
        'Page controls',
        '翻頁設定',
        'Set how to advance to the next page in a document.',
        '設定文件嘅翻頁方式，例如用右方向鍵。',
      ),
      step(
        'Limit the run',
        '設定上限',
        'Set a page limit and stop on a repeated page.',
        '設定頁數上限，遇到重複畫面就停。',
      ),
      step(
        'Extract text',
        '辨識文字',
        'Check the captured pages before local text recognition.',
        '核對已擷取頁數，再喺 Mac 本機辨識文字。',
      ),
    ],
  },
]

// Work without shareable footage stays in the same index, with a written case study.
const cases: Project[] = [
  {
    id: 'retail-mobile',
    title: copy('Retail store app', '零售流動應用程式'),
    company: 'Omniwe',
    client: 'Chow Tai Fook',
    platform: 'iOS',
    collection: 'company',
    overview: copy(
      'Staff can serve customers while product media downloads in the background, then use the saved content offline.',
      '產品相片同影片喺背景下載，店員可以繼續招呼客人，斷網時亦可以開返已下載嘅內容。',
    ),
    detail: copy(
      'I led iOS maintenance, moved media downloads into the background and migrated data access to GraphQL. I also worked on offline access and notifications.',
      '我主要負責 iOS 維護，將媒體下載移到背景，改用 GraphQL 讀取資料，亦參與離線功能同推送通知。',
    ),
    tech: ['React Native', 'TypeScript', 'GraphQL', 'WebView'],
  },
  {
    id: 'production-forecast',
    title: copy('Production forecasting', '產品生產週期預測系統'),
    company: 'TOYZEROPLUS',
    platform: 'API',
    collection: 'company',
    overview: copy(
      'Get a likely completion date for a new product from the lead times of earlier production runs.',
      '用過往生產記錄估算新產品要做幾多日，排期時就有預計完成日期。',
    ),
    detail: copy(
      'The forecasting service uses historical production runs to estimate lead time and a likely finish date for planning.',
      '預測服務根據過往產品嘅生產週期，估算所需日數同預計完成日期，供團隊排期。',
    ),
    tech: ['Python', 'Random forest', 'Flask'],
  },
  {
    id: 'pickup-shop',
    title: copy('Retail pickup storefront', '門市取貨電商網站'),
    company: 'TOYZEROPLUS',
    platform: 'Web',
    collection: 'company',
    overview: copy(
      'Check store pickup instructions while choosing an item, before committing to an order.',
      '揀貨時已經可以睇埋門市取貨安排，確認方便先落單。',
    ),
    detail: copy(
      'The theme covers the catalogue, shopping bag, company introduction and pickup instructions.',
      '主題涵蓋商品、購物袋、品牌介紹同取貨指引，方便顧客落單前查閱。',
    ),
    tech: ['Shopify', 'Liquid', 'Tailwind CSS'],
  },
  {
    id: 'beauty-commerce',
    title: copy('Beauty e-commerce platform', '美容品牌電商平台'),
    company: 'Datawords',
    client: 'Valentino Beauty',
    platform: 'Web',
    collection: 'company',
    overview: copy(
      'Shoppers can browse a collection while the store loads product photos as they scroll.',
      '先顯示系列同商品資料，碌到邊先載入嗰度嘅相，顧客可以一路睇一路揀。',
    ),
    detail: copy(
      'I developed reusable interfaces and worked on server rendering, data refreshes and lazy image loading to bring shopping pages on screen sooner.',
      '我開發可重用介面，配合伺服器端渲染、資料更新同圖片延遲載入，加快購物頁面顯示。',
    ),
    tech: ['Next.js', 'React', 'SWR', 'TypeScript'],
  },
  {
    id: 'pos',
    title: copy('Point of sale (POS)', 'POS 銷售系統'),
    company: 'Omniwe',
    platform: 'Web',
    collection: 'company',
    overview: copy(
      'One checkout takes payment, updates stock and credits the member’s points.',
      '收銀員收款嘅同時，系統即時扣庫存同更新會員積分。',
    ),
    detail: copy(
      'I integrated multiple payment methods and live inventory updates, and worked on automated sales reports and the loyalty points workflow.',
      '我整合多種付款方式同即時庫存更新，亦負責銷售報表自動化同會員積分流程。',
    ),
    tech: ['React', 'Node.js', 'MySQL'],
  },
  {
    id: 'crm',
    title: copy('Customer relationship management (CRM)', 'CRM 客戶關係系統'),
    company: 'Omniwe',
    platform: 'Web',
    collection: 'company',
    overview: copy(
      'Group customers by behaviour, run a campaign and compare how each group responds.',
      '按購買行為分組，安排自動推廣，再比較邊一組客人反應最好。',
    ),
    detail: copy(
      'I worked on customer segmentation, behaviour tracking, automated marketing tools and reports that make the differences between groups visible.',
      '我參與客戶分層、行為追蹤、推廣自動化同數據報表，方便團隊比較各組客戶嘅反應。',
    ),
    tech: ['React', 'Node.js', 'PostgreSQL'],
  },
  {
    id: 'erp',
    title: copy('Inventory & ERP integration', 'ERP 整合及 SKU 庫存管理'),
    company: 'KICKS CREW',
    platform: 'Web',
    collection: 'company',
    overview: copy(
      'Find stock by SKU across shops and warehouses. Saved sorting rules cut minutes off each repeat update.',
      '用 SKU 查分店同倉庫存量，下次更新沿用之前嘅排序，每次慳返幾分鐘。',
    ),
    detail: copy(
      'I added saved sort orders and database version updates to the internal system. The team could repeat an update without setting up the view again, saving several minutes each time.',
      '我為內部系統加入排序記錄同資料庫版本更新。團隊下次更新可以沿用舊設定，每次節省幾分鐘。',
    ),
    tech: ['Express.js', 'MySQL', 'PHP', 'JWT'],
  },
  {
    id: 'global-commerce',
    title: copy('International e-commerce', '跨境電商平台'),
    company: 'KICKS CREW',
    platform: 'Web',
    collection: 'company',
    overview: copy(
      'A shared storefront handles sneaker orders across markets. Automated releases save the team a manual deployment step.',
      '同一個平台處理唔同市場嘅球鞋訂單。系統自動部署更新，團隊可以省卻手動發佈步驟。',
    ),
    detail: copy(
      'I worked on the web application and back-office tools for international sales, including deployment automation on Alibaba Cloud.',
      '我參與銷售平台同內部管理工具開發，並喺阿里雲上自動部署網頁應用。',
    ),
    tech: ['PHP', 'MySQL', 'Alibaba Cloud'],
  },
  {
    id: 'enterprise-cms',
    title: copy('Enterprise content management', '企業內容管理系統'),
    company: 'Omniwe',
    client: 'Chow Tai Fook Jewellery Group',
    platform: 'Web',
    collection: 'company',
    overview: copy(
      'Editors publish multilingual pages with reusable components. A Java service keeps share prices current without manual updates.',
      '編輯用同一組元件發佈多語言頁面。Java 服務自動更新股價，唔使人手改數字。',
    ),
    detail: copy(
      'I built Java OSGi services for data retrieval and caching, and reusable AEM components for live prices and interactive 3D content. I worked with over 20 stakeholders through launch and trained the team who took over.',
      '我用 Java 寫 OSGi 服務處理資料同快取，再開發 AEM 元件顯示即時股價同互動 3D 內容。由需求到上線，我同超過 20 位持份者協作，亦負責培訓接手嘅團隊。',
    ),
    tech: ['Adobe AEM', 'Java', 'React', 'SEO'],
  },
  {
    id: 'camera',
    title: copy('Augmented reality camera', '流動網頁 AR 相機'),
    company: 'TOYZEROPLUS',
    platform: 'Mobile web',
    collection: 'company',
    overview: copy(
      'Open a link, point a phone at the room and place a 3D character in the camera view without installing an app.',
      '打開連結、用手機鏡頭對住房間，就可以放入立體角色，毋須安裝 App。',
    ),
    detail: copy(
      'The camera and 3D scene run together in a mobile browser. Visitors can open the experience from a link without installing a separate app.',
      '相機畫面同 3D 場景喺流動網頁結合，訪客打開連結就可以體驗，毋須另外安裝 App。',
    ),
    tech: ['Three.js', '8th Wall', 'Vite'],
  },
  {
    id: 'corporate-site',
    title: copy('Corporate website', '企業資訊網站'),
    company: 'Datawords',
    client: 'Johnson Electric',
    platform: 'Web',
    collection: 'company',
    overview: copy(
      'A shared component lets the team update a recurring page element once across the site.',
      '常用版面改成共用元件，同一個元素喺多頁出現都只需要改一次。',
    ),
    detail: copy(
      'I worked with project managers and designers to translate business requirements into reusable page components.',
      '我同項目經理及設計師合作，將業務需求整理成唔同頁面都可以重用嘅組件。',
    ),
    tech: ['React', 'JavaScript', 'CSS'],
  },
  {
    id: 'o2o',
    title: copy('Online-to-offline platform', 'O2O 線上線下整合平台'),
    company: 'Datawords',
    platform: 'Web',
    collection: 'company',
    overview: copy(
      'Trace the steps visitors take from a search result to an offline service, then use that evidence to improve the site.',
      '由搜尋結果追蹤訪客點樣搵到線下服務，團隊可以據此改善網站導覽同搜尋表現。',
    ),
    detail: copy(
      'I maintained the application and reported on search performance and visitor behaviour so the team could review what changed.',
      '我維護平台、改善搜尋表現，並整理訪客行為報告，俾團隊追蹤成效。',
    ),
    tech: ['JavaScript', 'SEO', 'Web analytics'],
  },
  {
    id: 'delivery',
    title: copy('Test & deployment pipeline', '測試及部署自動化'),
    company: 'Datawords',
    platform: 'DevOps',
    collection: 'company',
    overview: copy(
      'Package the site in Docker and let Jenkins repeat the same checks for every release.',
      '將網站封裝到 Docker，每次發佈由 Jenkins 自動跑同一套測試，減少人手重複檢查。',
    ),
    detail: copy(
      'I put applications in containers and set up automated testing and deployment jobs for the development team.',
      '我將應用程式容器化，並為開發團隊設定自動化測試同部署工作。',
    ),
    tech: ['Docker', 'Jenkins'],
  },
  {
    id: 'notifications',
    title: copy('Order messaging system', '訂單通知及推廣系統'),
    company: 'KICKS CREW',
    platform: 'Messaging',
    collection: 'company',
    overview: copy(
      'An order update can reach the customer by WhatsApp or email from the same workflow.',
      '訂單一有更新，同一套流程就可以經 WhatsApp 或電郵通知顧客。',
    ),
    detail: copy(
      'I connected third-party messaging APIs to order and promotional workflows for WhatsApp and email.',
      '我串連第三方通訊 API，將訂單資訊同推廣消息整合到 WhatsApp 同電郵流程。',
    ),
    tech: ['Twilio', 'WhatsApp', 'Email'],
  },
  {
    id: 'transit-board',
    title: copy('E-paper transit display', '電子墨水交通資訊屏'),
    platform: 'Embedded',
    collection: 'personal',
    overview: copy(
      'Glance at bus and light rail arrivals together with the weather before heading out. The display sleeps between updates.',
      '出門前一眼睇齊巴士、輕鐵到站時間同天氣。電子墨水屏兩次更新之間會休眠慳電。',
    ),
    detail: copy(
      'I designed a low-power e-paper dashboard around Hong Kong open data. It wakes up to refresh arrival and weather information, then returns to sleep.',
      '我用香港開放數據設計低耗電電子墨水屏，定時喚醒裝置，更新交通同天氣資訊後再休眠。',
    ),
    tech: ['C++', 'ESP32', 'PlatformIO'],
  },
  {
    id: 'decisions',
    title: copy('AI decision support', 'AI 企業決策支援系統'),
    school: 'University of Greenwich',
    platform: '2026',
    collection: 'study',
    overview: copy(
      'A degree project exploring how an AI assistant could organise the information a team needs before making a decision.',
      '畢業研究探討 AI 助手點樣整理企業資料，等團隊做決定前可以一齊檢視重點。',
    ),
    detail: copy(
      'I focused on enterprise management, exploring where an AI assistant could help a team interpret information before making a decision.',
      '我以企業管理為題，探討團隊做決定之前，可以點樣透過 AI 整理同理解資料。',
    ),
    tech: ['AI', 'Decision support'],
  },
  {
    id: 'book-kiosk',
    title: copy('Automated book kiosk', '自動化圖書機'),
    school: 'Hong Kong Institute of Vocational Education',
    platform: '2020',
    collection: 'study',
    overview: copy(
      'A web request triggers a physical book kiosk. Python controls the mechanism and a cloud database holds the records.',
      '由網頁發出指令，Python 驅動實體圖書機模型，記錄就存喺雲端資料庫。',
    ),
    detail: copy(
      'For my higher diploma project I wrote the web application and the Python controls for the physical model, then set up the database and deployment on Google Cloud.',
      '我負責高級文憑專題嘅網頁、實體模型 Python 控制程式，同 Google Cloud 資料庫及部署。',
    ),
    tech: ['Python', 'Java', 'JSP', 'Google Cloud'],
  },
]

// The front of the index pairs storefronts with the systems behind them.
// All other work keeps its relative order within each collection.
const featured = [
  'store',
  'goals',
  'operations',
  'campaigns',
  'retail-mobile',
  'production-forecast',
  'pickup-shop',
  'cards',
  'beauty-commerce',
  'pos',
  'crm',
  'erp',
  'global-commerce',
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
export const resumeProjects = films.filter((p) => ['substudio', 'capture', 'scriptpad'].includes(p.id))

// Previously shared links to individual modules should reach the combined product.
const formerIds = new Map([
  ['donut', 'goals'],
  ['publishing', 'operations'],
  ['editorial', 'operations'],
  ['keepsake', 'operations'],
  ['social-analytics', 'campaigns'],
])
export function projectAt(hash: string) {
  if (!hash.startsWith('#work/')) return
  const id = hash.slice(6)
  const current = formerIds.get(id) ?? id
  return projects.find((p) => p.id === current)
}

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
    p.overview.en,
    p.overview.zh,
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
