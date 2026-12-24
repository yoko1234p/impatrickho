import { useState } from 'react'
import { ArrowUpRight, Download, RotateCw } from 'lucide-react'
import { profile } from '../constants'
import type { Language } from '../content/projects'
import { Modal } from './Modal'

const contactFile = [
  'BEGIN:VCARD',
  'VERSION:3.0',
  'N:Ho;Patrick;;;',
  'FN:' + profile.name,
  'TITLE:' + profile.role.en,
  'EMAIL;TYPE=WORK,INTERNET:' + profile.email,
  'URL:' + profile.portfolio,
  'END:VCARD',
  '',
].join('\r\n')

export function BusinessCardOverlay({ language, onClose }: { language: Language; onClose: () => void }) {
  const zh = language === 'zh'
  const [back, setBack] = useState(false)
  const title = zh ? '電子名片' : 'Business card'
  const flip = back ? (zh ? '返回正面' : 'Show front') : zh ? '翻轉睇二維碼' : 'Flip for QR code'
  return (
    <Modal language={language} title={title} onClose={onClose} className="card-modal">
      <h2>{title}</h2>
      <button type="button" onClick={() => setBack(!back)} className="visiting-card">
        <span className={back ? 'turned' : ''}>
          <span className="card-front" aria-hidden={back}>
            <img src="/media/signet.avif" alt="" width={68} height={68} />
            <span className="card-name">{profile.name}</span>
            <span>
              {profile.role[language]}　/　{profile.location[language]}
            </span>
            <span>{profile.email}</span>
          </span>
          <span className="card-back" aria-hidden={!back}>
            <img width={144} height={144} src="/qrcode.png" alt={zh ? '作品集連結' : 'Portfolio QR code'} />
            <span>{new URL(profile.portfolio).hostname}</span>
          </span>
        </span>
        <span className="turn-card">
          <RotateCw size={16} />
          {flip}
        </span>
      </button>
      <div className="card-actions">
        <a
          className="underlink"
          download="Patrick-Ho.vcf"
          href={'data:text/vcard;charset=UTF-8,' + encodeURIComponent(contactFile)}
        >
          {zh ? '儲存聯絡人' : 'Save contact'}
          <Download size={17} />
        </a>
        <a className="underlink" href={'mailto:' + profile.email}>
          {zh ? '發電郵' : 'Email Patrick'}
          <ArrowUpRight size={17} />
        </a>
      </div>
    </Modal>
  )
}
