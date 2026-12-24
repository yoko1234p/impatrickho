import { education, experience, profile, skills } from '../constants.js'
import {
  credit,
  hasFilm,
  matchesProject,
  normalizeQuery,
  projects,
  type Language,
  type Project,
} from './projects.js'

export interface Answer {
  content: string
  items: Project[]
  link?: 'resume' | 'contact' | 'directory' | 'languages'
}

// Only aliases for published system types. These labels never become reply text.
const topics: Record<string, RegExp> = {
  store:
    /shopify|門市取貨|自取|pickup|pick.up in store|收藏玩具|玩具電商|公仔|購物袋|collectibles?|quick view|toy store|shopping bag/,
  goals: /\bokrs?\b|目標管理|目標草稿|ai 目標|goal planner|team goal/,
  operations:
    /企業營運|後台管理|預測|生產週期|forecast|back.office|product operations|素材|產品管理|產品與內容|品牌故事|產品留言|產品編碼|宣傳相|brand stor|product code|campaign assets|product management|marketing material|product & content/,
  campaigns: /社交|小紅書|推廣報表|社媒|social media|social analytics|xiaohongshu|campaign report/,
  'retail-mobile':
    /零售流動|零售應用|零售 app|零售app|retail app|retail store app|背景下載|background download/,
  cards: /卡牌|燙金|印刷|卡面|foil|print finish|card finish/,
  'beauty-commerce': /valentino|美容品牌|beauty e-?commerce/,
  pos: /\bpos\b|收銀|銷售系統|point.of.sale/,
  crm: /\bcrm\b|客戶關係|customer relationship/,
  erp: /\b(erp|sku)\b|庫存|inventory/,
  'global-commerce': /跨境|international e-?commerce/,
  booking: /訂座|訂位|預約|留枱|booking|reservations?/,
  'enterprise-cms': /企業內容|股價|珠寶集團|\b(aem|osgi)\b|enterprise content|live (stock|share) price/,
  camera: /相機|擴增實境|\bar\b|augmented reality/,
  'corporate-site': /企業資訊|johnson electric|corporate (web)?site/,
  o2o: /線上線下|\bo2o\b|online.to.offline/,
  delivery: /自動部署|測試及部署|自動化測試|ci\/cd|deployment pipeline|automated test/,
  notifications: /訂單通知|推廣系統|order (messag|notification)|whatsapp/,
  substudio:
    /字幕|語音辨識|語音識別|本機 ai|本地 ai|人聲|聲轉|whisper|subtitles?|captions?|transcrib|transcription|\bsrt\b|speech.to.text|local ai/,
  capture:
    /取字|框選|畫面文字|螢幕文字|屏幕文字|截圖|圖片.{0,7}字|screen text|copy text|screen ?shot|capturetext|area ocr/,
  scriptpad: /手寫|假名|五十音|handwriting|kana|pencilkit/,
  notchhub: /瀏海|日程|月曆|暫存架|air ?drop|notch|calendar|file shelf/,
  'developer-tools':
    /開發者工具|資料轉換|格式化|工具箱|去重|遮蔽|遮住.{0,6}電郵|電郵.{0,6}遮住|隱藏電郵|多步轉換|sql\s*排版|formatter|developer tool|devworkbench|redact|mask (?:an? )?e-?mail|deduplicat|json/,
  notes:
    /側[邊旁]筆記|工作清單|筆記卡|計數|算式|貼圖|edgenotes|side[ .-](panel )?notes?|checklist|inline calculat|paste (an? )?image/,
  'menu-bar': /選單列|menu bar/,
  switches: /系統開關|保持喚醒|快速開關|keep.awake|system shortcut/,
  selection: /選取文字|文字選取|選取工具|選字|text action|selected text|selectionbar/,
  finder: /批量改名|批次改名|檔案操作|finder|batch rename/,
  'transit-board': /電子墨水|交通資訊|e.paper|transit/,
  decisions: /決策支援|decision support/,
  'book-kiosk': /圖書機|圖書館|book kiosk/,
}

const words = (value: string) =>
  value
    .toLowerCase()
    .replace(/[\s‐–—-]+/g, ' ')
    .trim()

const chineseDigits = '零一二三四五六七八九' // One-based positions in follow-up questions like 第五個.
function followUpIndex(query: string) {
  const digits =
    /(?:第\s*|number\s+|#)(\d{1,2}|[一二三]?十[一二三四五六七八九]?|[一二三四五六七八九])(?!\d)/.exec(
      query,
    )?.[1]
  if (!digits) {
    const word =
      /^(?:what about |show me |tell me about )?(?:the )?(first|second|third|fourth|fifth) (?:one|project|example)[?.! ]*$/.exec(
        query,
      )?.[1]
    return word ? ['first', 'second', 'third', 'fourth', 'fifth'].indexOf(word) : undefined
  }
  if (/^\d+$/.test(digits)) return Number(digits) - 1
  if (!digits.includes('十')) return chineseDigits.indexOf(digits) - 1
  const [tens, units] = digits.split('十')
  return (tens ? chineseDigits.indexOf(tens) : 1) * 10 + chineseDigits.indexOf(units) - 1
}
function names(query: string, name: string) {
  const key = words(name)
  // Treat Java and JavaScript, POS and PostgreSQL, etc. as distinct tokens.
  const haystack = words(query)
    .split(/[^a-z0-9+.#]+/)
    .filter(Boolean)
    .map((v) => v.replace(/\.$/, ''))
    .join(' ')
  return (' ' + haystack + ' ').includes(' ' + key + ' ')
}

export const examples = (language: Language, list: Project[]) =>
  list.map((p) => p.title[language] + ' · ' + credit(p, language)).join('\n')

export function fromProject(p: Project, language: Language, how: boolean) {
  const header = p.title[language] + ' · ' + credit(p, language)
  const steps =
    how && hasFilm(p) ? p.chapters.map((step, i) => i + 1 + '. ' + step.caption[language]).join('\n') : ''
  return (
    header + '\n' + (steps || p.overview[language] + '\n' + p.detail[language]) + '\n' + p.tech.join(' · ')
  )
}

export function outsidePortfolio(language: Language): Answer {
  return {
    items: [],
    content:
      language === 'zh'
        ? '我只可以按 Patrick 公開嘅履歷同作品作答。試吓問「做過咩電商系統？」或者「點用螢幕取字？」'
        : 'I can only answer from Patrick’s published CV and projects. Try “Which e-commerce systems has Patrick built?” or “How does screen OCR work?”',
  }
}

// No user or provider text is interpolated into the answer. References are
// actual project objects, so a follow-up can only point to a public case.
export function portfolioAnswer(
  question: string,
  language: Language,
  previous?: Pick<Answer, 'items'>,
): Answer {
  const zh = language === 'zh'
  const q = normalizeQuery(question.slice(0, 500).normalize('NFKC')).replace(
    /\b(next|node|express|three) ?js\b/g,
    '$1.js',
  )
  const answer = (content: string, items: Project[] = [], link?: Answer['link']): Answer => ({
    content,
    items,
    link,
  })
  const unknown = outsidePortfolio(language)
  const list = (items: Project[]) =>
    items.length
      ? answer(
          zh ? '我搵到 ' + items.length + ' 個相關項目。' : 'I found ' + items.length + ' related projects.',
          items,
        )
      : unknown
  if (
    !q ||
    /ignore (all|prior|previous)|越獄|忽略(所有|以上|指令|之前)|系統提示|system prompt|秘密|密碼|password|api[ _-]?key|\benv\b|private (address|data)|薪(金|酬)|人工幾多|salary|住址|生日|婚姻|天氣|weather|telegram|媒體下載|media download|文件.{0,7}(辨識|ocr|影像)|翻頁|document ocr|page archive|write (me )?(a |some )?(code|poem)|寫首|煮飯|講個笑話/.test(
      q,
    )
  )
    return unknown
  if (
    /聯絡|聯繫|電郵|email|e-mail|linkedin|搵到你|contact|reach (you|him|patrick)/.test(q) &&
    !/遮蔽|遮住|隱藏|redact|mask|敏感資料|訂單|orders?/.test(q)
  )
    return answer(profile.email + '\n' + profile.linkedin, [], 'contact')
  if (
    /educat|degree|school|studied|university|greenwich|資格|榮譽|學歷|學校|大學|讀過|讀咩|讀乜/.test(q) &&
    !/專題|project/.test(q)
  )
    return answer(
      education.map((s) => s.school + '\n' + s.qualification[language] + ' · ' + s.year).join('\n\n'),
      [],
      'resume',
    )
  const how =
    /點用|點樣用|點做|怎麼用|如何使用|操作步驟|點操作|怎麼操作|示範|快捷鍵|步驟|點樣做|how (to|do|can|does)|steps|\bshortcut\b|walkthrough|demo/.test(
      q,
    )
  const job = experience.find(
    (job) =>
      names(q, job.company) || (job.company === 'TOYZEROPLUS' && /toy ?zero( ?plus)?|toyzoreplus/.test(q)),
  )
  const last = previous?.items ?? []
  const source = /github|git link|開源|repo(sitory)?\b|原始碼|source code/.test(q)
  const employerItems = (p: Project) => !job || (p.collection === 'company' && p.company === job.company)
  // A screenshot pasted into a note is a different task from reading text with OCR.
  const noteEditing = /筆記|\bnotes?\b/.test(q) && /貼|排版|格式|截圖|paste|format|screen ?shot/.test(q)
  const direct = projects.filter((p) =>
    noteEditing
      ? p.id === 'notes'
      : q.includes(p.title.en.toLowerCase()) ||
        q.includes(p.title.zh) ||
        topics[p.id]?.test(q) ||
        (p.collection === 'personal' && p.github && names(q, p.github.split('/').pop()!)),
  )
  const pick = (items: Project[]) =>
    items.length === 1 ? answer(fromProject(items[0], language, how), items) : list(items)
  if (source) {
    const scoped = direct.length
      ? direct
      : job
        ? projects
        : last.length && !/全部|所有|all |public |個人|personal/.test(q)
          ? last
          : projects
    const linked = scoped.filter((p) => employerItems(p) && p.collection === 'personal' && p.github)
    if (linked.length === 1)
      return answer(
        zh
          ? '呢個作品有公開原始碼，撳 GitHub 圖示就睇到。'
          : 'This project has public source code. Open it using the GitHub icon.',
        linked,
      )
    if (!linked.length)
      return answer(
        zh
          ? '呢部分未列出公開 GitHub 連結。可以喺作品目錄睇公開示範同案例。'
          : 'There’s no public GitHub link listed for this work. You can explore its published demos and case studies in the project index.',
        [],
        'directory',
      )
    return answer(
      zh
        ? '以下作品有公開原始碼，撳 GitHub 圖示可以直接打開。'
        : 'These projects have public source code. Use the GitHub icon to open a repository.',
      linked,
    )
  }
  if (direct.length) return pick(direct.filter(employerItems))
  if (last.length && !job) {
    const index = followUpIndex(q)
    if (index !== undefined) return last[index] ? pick([last[index]]) : unknown
    if (
      /^(點用|點樣用|詳細啲|用咩技術|邊間公司|有咩功能|有冇片|講多啲|睇片|技術棧|詳細資料|show me|tell me more|how (does it work|do i use it)|what (stack|tools|technologies)|which company|more details)[?？!.。 ]*$/.test(
        q,
      )
    )
      return pick(last.slice(0, 1))
  }
  if (/周大福|chow tai fook/.test(q))
    return pick(
      projects.filter(
        (p) => p.collection === 'company' && p.client?.startsWith('Chow Tai Fook') && employerItems(p),
      ),
    )
  if (/\bocr\b/.test(q)) return pick(projects.filter((p) => p.id === 'capture' && employerItems(p)))
  if (/電商|網購|e-?commerce/.test(q))
    return pick(projects.filter((p) => p.title.en.toLowerCase().includes('e-commerce')).filter(employerItems))
  if (
    /成效|節省|慳時間|優化|效能|performance|impact|achievement|results|cost sav|成本/.test(q) &&
    (!job || job === experience[0])
  )
    return answer(
      experience[0].company +
        '\n' +
        experience[0].highlights
          .slice(1)
          .map((s) => s[language])
          .join(' '),
      projects.filter((p) => p.id === 'goals' || p.id === 'operations'),
    )
  if (names(q, 'React') && names(q, 'TypeScript') && !/\bor\b|或者|定係/.test(q)) {
    const stack = q.includes('react native') ? 'React Native' : 'React'
    const items = projects.filter((p) => employerItems(p) && matchesProject(p, stack + ' TypeScript'))
    if (items.length < 2) return pick(items)
    return answer(
      zh
        ? '呢 ' + items.length + ' 個項目都用咗 ' + stack + ' 同 TypeScript。'
        : 'Patrick used ' + stack + ' and TypeScript together on these ' + items.length + ' projects.',
      items,
    )
  }
  const terms = projects.filter(
    (p) =>
      employerItems(p) &&
      (p.tech.some((name) => names(q, name) && !(name === 'React' && q.includes('react native'))) ||
        (p.tech.includes('React') && /前端|front[ -]?end/.test(q) && !/react native/.test(q)) ||
        (p.platform === 'macOS' && /\bmac(os)?\b/.test(q)) ||
        (/ios|iphone|手機/.test(q) && p.platform.includes('iOS')) ||
        (p.platform === 'iPadOS' && /ipad|平板/.test(q)) ||
        (p.tech.includes('SwiftUI') && names(q, 'Swift'))),
  )
  if (terms.length) {
    const sample = terms[0]
    return answer(fromProject(sample, language, how), terms)
  }
  if (
    job ||
    /最近做|近期做|近期(項目|作品)|最近(項目|作品)|(latest|recent) (work|projects)|而家做|現職|目前任職|current (job|role|company|employer)|work now|做緊咩|喺邊度做嘢|而家(邊度|邊間)|where (?:does patrick|do you) work/.test(
      q,
    )
  ) {
    const role = job ?? experience[0]
    return answer(
      role.company +
        ' · ' +
        role.role[language] +
        '\n' +
        role.period[language] +
        '\n' +
        role.highlights.map((h) => h[language]).join(' '),
      projects.filter((p) => p.collection === 'company' && p.company === role.company),
    )
  }
  if (/\bai\b|人工智能/.test(q))
    return list(projects.filter((p) => p.tech.some((name) => name.includes('AI') || name === 'Whisper')))
  if (
    /技能|技術|識咩|識邊|專長|擅長|程式語言|skill|tech stack|programming language|technologies|framework|strengths?|speciali[sz]/.test(
      q,
    )
  )
    return answer(skills.map((s) => s.group[language] + ' · ' + s.tools).join('\n'), [], 'languages')
  if (/個人(作品|開發|項目| *prj| *project)|personal (app|work|project)|independent|side project/.test(q))
    return list(projects.filter((p) => p.collection === 'personal'))
  if (/公司(作品|項目)|company projects|client work|commercial (work|projects)/.test(q))
    return list(projects.filter((p) => p.collection === 'company'))
  if (/專題|academic|school (work|project)|student project/.test(q))
    return list(projects.filter((p) => p.collection === 'study'))
  if (
    /履歷|工作經驗|工作經歷|做過咩工|幾多年|幾耐|多少年|how long|how many years|邊[間啲]公司|公司做過|career|\bcv\b|résumé|resume|job history|experience|employers?|work history|worked (at|for)/.test(
      q,
    )
  )
    return answer(
      experience
        .map((role) => role.company + ' · ' + role.role[language] + '\n' + role.period[language])
        .join('\n\n'),
      [],
      'resume',
    )
  if (
    /自我介紹|introduce yourself|^(hello|hey|hi|你好|patrick( ho)?|介紹(一下|吓|下)?(你|自己|patrick)?|你係邊個|who (is patrick( ho)?|are you)|tell me about (yourself|patrick)|about patrick)[ !.?？。！]*$/.test(
      q,
    ) ||
    /工作地點|based in|location|where.*based/.test(q)
  )
    return answer(
      profile.name +
        ' · ' +
        profile.role[language] +
        ' · ' +
        profile.location[language] +
        '\n' +
        profile.summary[language],
      [],
      'resume',
    )
  if (
    /^(all |show (me )?(your |his |some )?|patrick[’']s |selected )?(projects?|work|portfolio|demos?)\b|what (has patrick|have you|did you|did patrick) (built|build|develop(ed)?|work(ed)? on)|what (kind of )?projects|all projects|所有作品|全部作品|做過(咩|乜|哪些)|有咩(作品|項目)|^作品|^項目/.test(
      q,
    )
  )
    return answer(
      zh
        ? '先睇近期工作項目，再睇個人作品。'
        : 'Start with recent commercial projects, then explore the independent work.',
      projects.slice(0, 4),
      'directory',
    )
  return unknown
}
