import { useState } from 'react'
import { Search, MoreVertical } from 'lucide-react'
import { useLanguage } from '../../i18n/LanguageProvider'

type Message = { id:number; from:'buyer'|'farmer'; text:string; time:string }
const conversations = [
  { id:1, name:'Marie Uwase', image:'/images/farmers/marie-uwase.png', preview:'Your 200 kg is available.', time:'09:42', unread:false, product:'Fresh tomatoes · 200 kg', reference:'INQ-2026-0482', status:'Responded', messages:[
    {id:1,from:'buyer',text:'Muraho Marie! I’m interested in 200 kg of tomatoes for our restaurant. Is pickup possible on Sunday morning?',time:'09:28'},
    {id:2,from:'farmer',text:'Muraho Jean! Your 200 kg is available. You are welcome to collect tomorrow morning. The total is 160,000 RWF. Let’s confirm the pickup time.',time:'09:42'},
  ] as Message[] },
  { id:2, name:'Kigali Growers Cooperative', image:'/images/farmers/eric.jpg', preview:'Thank you for reaching out.', time:'Yesterday', unread:false, product:'Hass avocados · 100 kg', reference:'INQ-2026-0479', status:'Pending', messages:[{id:1,from:'buyer',text:'Hello, are 100 kg of avocados available?',time:'Yesterday'}] as Message[] },
  { id:3, name:'Musanze Harvest', image:'/images/farmers/jean.jpg', preview:'We can arrange collection.', time:'Tue', unread:false, product:'Irish potatoes · 500 kg', reference:'INQ-2026-0468', status:'Accepted', messages:[{id:1,from:'farmer',text:'We can arrange collection this week.',time:'Tue'}] as Message[] },
  { id:4, name:'Nyungwe Farmers', image:'/images/farmers/marie.jpg', preview:'The beans are ready to pack.', time:'Mon', unread:false, product:'Red kidney beans · 50 kg', reference:'INQ-2026-0451', status:'Responded', messages:[{id:1,from:'farmer',text:'The beans are ready to pack.',time:'Mon'}] as Message[] },
]

export default function Messages() {
  const { t } = useLanguage()
  const [activeId,setActiveId] = useState(1)
  const [query,setQuery] = useState('')
  const [draft,setDraft] = useState('')
  const [items,setItems] = useState(conversations)
  const [menu,setMenu] = useState(false)
  const active = items.find(item => item.id === activeId) ?? items[0]
  const send = () => { if (!draft.trim()) return; setItems(items.map(item => item.id === activeId ? {...item, preview:draft.trim(), time:'Now', messages:[...item.messages,{id:Date.now(),from:'buyer',text:draft.trim(),time:'Now'}]} : item)); setDraft('') }
  return (
    <div className="page-buyer"><div className="buyer-page-heading"><h1>{t('Messages')}</h1></div><div className="messages-layout">
      <aside className="conversation-list"><h2>{t('Conversations')}</h2><label className="conversation-search"><Search size={12}/><input value={query} onChange={event=>setQuery(event.target.value)} placeholder={t('Search conversations')}/></label>{items.filter(item=>item.name.toLowerCase().includes(query.toLowerCase())).map(item=><button className={`conversation-item ${item.id===activeId?'active':''}`} onClick={()=>setActiveId(item.id)} key={item.id}><img src={item.image} alt="" /><div><strong>{item.name}</strong><p>{t(item.preview)}</p><span>{t(item.time)}</span></div></button>)}</aside>
      <section className="chat-panel"><div className="chat-header"><img src={active.image} alt="" /><div><strong>{active.name}</strong><span>✓ {t('Verified farmer')} · {t('Usually replies within 1 hour')}</span></div><button onClick={()=>setMenu(!menu)} aria-label={t('More options')}><MoreVertical size={17}/></button>{menu && <div className="chat-menu"><button>{t('Mute conversation')}</button><button>{t('Report farmer')}</button></div>}</div>
        <div className="chat-inquiry"><img src="/images/products/tomatoes.png" alt="" /><div><strong>{active.product}</strong><span>{active.reference}</span></div><b className="status responded">{t(active.status)}</b></div>
        <div className="chat-history"><div className="chat-date">{t('Today')} · 12 June 2026</div>{active.messages.map(message=><div className={`message-row ${message.from}`} key={message.id}><div className="message-bubble">{t(message.text)}<time>{t(message.time)}</time></div></div>)}</div>
        <div className="safety-banner"><strong>{t('Keep your connection safe')}</strong><p>{t('Agree on collection and payment details before travelling.')}</p></div>
        <div className="message-composer"><textarea value={draft} onChange={event=>setDraft(event.target.value)} onKeyDown={event=>{if(event.key==='Enter'&&!event.shiftKey){event.preventDefault();send()}}} placeholder={t('Type your message...')} /><button onClick={send}>{t('Send')} <span>→</span></button></div>
        <p className="chat-privacy">{t('Share only the details needed to arrange your purchase.')}</p>
      </section>
    </div></div>
  )
}
