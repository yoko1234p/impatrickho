import { useState } from 'react'
import { RotateCcw } from 'lucide-react'
import type { Language, FilmProject } from '../content/projects'
import { Modal } from './Modal'
import { Captions, Handwriting, TextSelection, type Example } from './demos/Personal'
import { Campaigns, Operations, Booking, Finish, Goals, Store } from './demos/Company'
import { NotchWorkspace, SideNotes, Workbench } from './demos/Productivity'
import '../styles/demo.css'

const examples: Record<string, React.ComponentType<Example>> = {
  notchhub: NotchWorkspace,
  'developer-tools': Workbench,
  notes: SideNotes,
  scriptpad: Handwriting,
  capture: TextSelection,
  substudio: Captions,
  goals: Goals,
  operations: Operations,
  campaigns: Campaigns,
  store: Store,
  cards: Finish,
  booking: Booking,
}

export default function Demo({
  language,
  project,
  onClose,
}: {
  language: Language
  project: FilmProject
  onClose: () => void
}) {
  const zh = language === 'zh'
  const [version, reset] = useState(0)
  const Sample = examples[project.id]
  if (!Sample) return null
  return (
    <Modal className="demo" language={language} title={project.title[language]} onClose={onClose}>
      <div className="kicker">{zh ? '互動示範 · 簡化流程' : 'Interactive demo · Sample workflow'}</div>
      <h2>{project.title[language]}</h2>
      <Sample language={language} key={version} />
      <div className="demo-bottom">
        <span>{zh ? '只用示例資料，關閉後重設。' : 'Sample data resets on close.'}</span>
        <button onClick={() => reset(version + 1)}>
          <RotateCcw size={15} />
          {zh ? '重設' : 'Reset'}
        </button>
      </div>
    </Modal>
  )
}
