export const profile = {
  name: 'Patrick Ho',
  role: { en: 'Full-stack developer', zh: '全端開發工程師' },
  location: { en: 'Hong Kong', zh: '香港' },
  email: 'pathoworkmail@gmail.com',
  portfolio: 'https://impatrickho.vercel.app/',
  linkedin: 'https://www.linkedin.com/in/patrick-ho-256b581b6/',
  summary: {
    en: 'I build web platforms and native apps for iOS and macOS. At TOYZEROPLUS, I work on tools that help teams plan, publish and sell designer toys.',
    zh: '我開發網站、iOS 同 macOS 應用程式。而家喺 TOYZEROPLUS，我為團隊製作訂立目標、發佈內容同銷售設計師玩具嘅工具。',
  },
}

export const employers = ['TOYZEROPLUS', 'Omniwe', 'Datawords', 'KICKS CREW'] as const
export type Employer = (typeof employers)[number]

export const experience = [
  {
    company: employers[0],
    role: profile.role,
    period: { en: 'Oct 2025 – Present', zh: '2025 年 10 月至今' },
    highlights: [
      {
        en: 'Built an internal platform for goals, marketing materials, sales and products.',
        zh: '開發內部平台，整合目標管理、宣傳素材、銷售及產品資料。',
      },
      {
        en: 'An AI assistant cut the time to draft a team goal from about 10 minutes in Excel to under a minute. Parallel requests cut dashboard load time from 1.6 to 0.8 seconds.',
        zh: '引入 AI 助手，將原本用 Excel 起草目標所需的約 10 分鐘縮短至 1 分鐘內。並行處理 API 請求，令儀表板載入時間由 1.6 秒減至 0.8 秒。',
      },
      {
        en: 'Reduced token use costs by about 25% and added version checks to protect concurrent edits.',
        zh: '將 AI 模型的詞元成本降低約 25%，並加入版本檢查，避免多人編輯時互相覆寫資料。',
      },
    ],
    tech: ['Next.js', 'React', 'TypeScript', 'Vercel AI SDK', 'Supabase', 'MySQL'],
    links: [],
  },
  {
    company: employers[1],
    role: { en: 'Front-end developer', zh: '前端開發工程師' },
    period: { en: 'Sep 2024 – Jul 2025', zh: '2024 年 9 月至 2025 年 7 月' },
    highlights: [
      {
        en: 'Led iOS development for Chow Tai Fook’s retail app, adding background downloads and GraphQL. Also developed point-of-sale and CRM systems.',
        zh: '主力負責周大福零售應用程式的 iOS 開發，將媒體下載移至背景，並引入 GraphQL。亦參與開發 POS 銷售及 CRM 客戶關係系統。',
      },
      {
        en: 'Took the Chow Tai Fook Jewellery Group website from requirements to launch in Adobe Experience Manager. Worked with over 20 stakeholders and trained the team to maintain it.',
        zh: '由需求到上線，全程負責以 Adobe Experience Manager 開發周大福珠寶集團網站，協調超過 20 位持份者，並培訓接手團隊。',
      },
    ],
    tech: ['React Native', 'iOS', 'GraphQL', 'Adobe AEM', 'Java'],
    links: [{ title: 'Chow Tai Fook Jewellery Group', href: 'https://www.ctfjewellerygroup.com/en/' }],
  },
  {
    company: employers[2],
    role: { en: 'Web developer', zh: '網站開發工程師' },
    period: { en: 'Sep 2021 – Jul 2024', zh: '2021 年 9 月至 2024 年 7 月' },
    highlights: [
      {
        en: 'Rebuilt client interfaces with reusable React components and improved e-commerce page delivery with server rendering and lazy-loaded images.',
        zh: '採用可重用的 React 元件重建客戶網站，透過伺服器端渲染及圖片延遲載入加快網店載入速度。',
      },
      {
        en: 'Automated testing and delivery with Docker and Jenkins, and reported on search visibility and visitor behaviour.',
        zh: '透過 Docker 同 Jenkins 自動化測試及部署，並分析搜尋表現及訪客行為。',
      },
    ],
    tech: ['React', 'Next.js', 'Docker', 'Jenkins', 'SEO'],
    links: [
      { title: 'Valentino Beauty', href: 'https://www.valentino-beauty.hk/' },
      { title: 'Johnson Electric', href: 'https://www.johnsonelectric.com/en' },
    ],
  },
  {
    company: employers[3],
    role: { en: 'Programmer', zh: '程式設計員' },
    period: { en: 'Sep 2020 – Aug 2021', zh: '2020 年 9 月至 2021 年 8 月' },
    highlights: [
      {
        en: 'Added saved sorting and database updates to the retail ERP, saving the team several minutes per update.',
        zh: '改良零售 ERP 的排序記錄及資料庫更新方式，每次更新為團隊節省數分鐘。',
      },
      {
        en: 'Integrated order notifications across Twilio, WhatsApp and email, and automated deployments to Alibaba Cloud.',
        zh: '串連 Twilio、WhatsApp 及電郵訂單通知，並在阿里雲上自動部署應用程式。',
      },
    ],
    tech: ['PHP', 'MySQL', 'Twilio', 'Alibaba Cloud'],
    links: [{ title: 'KICKS CREW', href: 'https://www.kickscrew.com/' }],
  },
]

export const schools = ['University of Greenwich', 'Hong Kong Institute of Vocational Education'] as const
export type School = (typeof schools)[number]
export const education = [
  {
    school: schools[0],
    qualification: { en: 'Degree in Computing, First Class Honours', zh: '計算學，一級榮譽學位' },
    year: '2026',
  },
  {
    school: schools[1],
    qualification: { en: 'Higher Diploma in Software Engineering', zh: '軟件工程高級文憑' },
    year: '2020',
  },
]

export const dartExperience = {
  en: 'I use Dart and Flutter to build mobile interfaces for iOS and Android. I implemented on-device search and local favourites, so people can find a saved item again even after closing the app.',
  zh: '我用 Dart 同 Flutter 開發 iOS 同 Android 介面，做過本機搜尋同收藏功能。關咗 App 再打開，之前儲低嘅內容仲搵得返。',
}

export const skills = [
  {
    group: { en: 'Web & mobile', zh: '網頁及流動應用' },
    tools: 'TypeScript, React, Next.js, React Native, SwiftUI, AppKit, Dart, Flutter',
  },
  {
    group: { en: 'Backend & data', zh: '後端及數據' },
    tools: 'Node.js, Java, PHP, PostgreSQL, MySQL, Supabase',
  },
  {
    group: { en: 'AI & platforms', zh: 'AI 及平台' },
    tools: 'Vercel AI SDK, RAG, Ollama, Shopify, Adobe AEM',
  },
  { group: { en: 'Infrastructure', zh: '基建及部署' }, tools: 'Docker, Jenkins, AWS, Google Cloud, Linux' },
]
