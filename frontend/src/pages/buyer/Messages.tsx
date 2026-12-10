import { useEffect, useMemo, useState } from 'react'
import { Search } from 'lucide-react'
import { getApiErrorMessage } from '../../api/client'
import {
  listBuyerInquiryMessages,
  listBuyerInquiries,
  sendBuyerInquiryMessage,
  type InquiryMessage,
} from '../../api/marketplace'
import {
  listFarmerInquiryMessages,
  listFarmerInquiries,
  sendFarmerInquiryMessage,
} from '../../api/farmer'
import { useAuth } from '../../auth/useAuth'
import { useFarmerWorkspace } from '../../hooks/useFarmerWorkspace'
import { useLanguage } from '../../i18n/LanguageProvider'
import type { BuyerPurchaseInquiry } from '../../types/inquiry.types'
import type { FarmerInquiry } from '../../types/farmer.types'

interface Conversation {
  id: string
  name: string
  image: string
  product: string
  reference: string
  status: string
  preview: string
}

function buyerConversation(inquiry: BuyerPurchaseInquiry): Conversation {
  return {
    id: inquiry.id,
    name: inquiry.farmerName,
    image: inquiry.image,
    product: `${inquiry.productName} · ${inquiry.quantity} ${inquiry.unit}`,
    reference: inquiry.reference,
    status: inquiry.status,
    preview: inquiry.response || inquiry.message,
  }
}

function farmerConversation(inquiry: FarmerInquiry, image: string): Conversation {
  return {
    id: inquiry.id,
    name: inquiry.buyer,
    image,
    product: `${inquiry.productName} · ${inquiry.quantity} ${inquiry.unit}`,
    reference: inquiry.reference,
    status: inquiry.status,
    preview: inquiry.response || inquiry.message,
  }
}

export default function Messages() {
  const { t } = useLanguage()
  const { user } = useAuth()
  const { products } = useFarmerWorkspace()
  const role = user?.role
  const [items, setItems] = useState<Conversation[]>([])
  const [activeId, setActiveId] = useState('')
  const [messages, setMessages] = useState<InquiryMessage[]>([])
  const [messagesForId, setMessagesForId] = useState('')
  const [query, setQuery] = useState('')
  const [draft, setDraft] = useState('')
  const [loadedRole, setLoadedRole] = useState<string | null>(null)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const normalizedRole = role ?? null
  const loading = loadedRole !== normalizedRole

  useEffect(() => {
    const controller = new AbortController()
    const load = role === 'BUYER'
      ? listBuyerInquiries(controller.signal).then(inquiries => inquiries.map(buyerConversation))
      : role === 'FARMER'
        ? listFarmerInquiries(controller.signal).then(inquiries => inquiries.map(inquiry => farmerConversation(
          inquiry,
          products.find(product => product.id === inquiry.productId)?.image ?? '/images/products/tomatoes.png',
        )))
        : Promise.resolve([])
    load.then(conversations => {
      if (controller.signal.aborted) return
      setError('')
      setItems(conversations)
      setActiveId(current => conversations.some(item => item.id === current) ? current : conversations[0]?.id ?? '')
      setLoadedRole(role ?? null)
    }).catch(requestError => {
      if (!controller.signal.aborted) {
        setError(getApiErrorMessage(requestError, 'Could not load your conversations.'))
        setLoadedRole(role ?? null)
      }
    })
    return () => controller.abort()
  }, [role, products])

  const active = items.find(item => item.id === activeId)
  const selectedInquiryId = active?.id ?? ''
  const visibleMessages = messagesForId === selectedInquiryId ? messages : []
  const visibleItems = useMemo(
    () => items.filter(item => `${item.name} ${item.product}`.toLowerCase().includes(query.toLowerCase())),
    [items, query],
  )

  useEffect(() => {
    if (!selectedInquiryId || (role !== 'BUYER' && role !== 'FARMER')) return
    const controller = new AbortController()
    const loadMessages = role === 'BUYER'
      ? listBuyerInquiryMessages(selectedInquiryId, controller.signal)
      : listFarmerInquiryMessages(selectedInquiryId, controller.signal)
    loadMessages.then(nextMessages => {
      if (controller.signal.aborted) return
      setMessages(nextMessages)
      setMessagesForId(selectedInquiryId)
      setError('')
    }).catch(requestError => {
      if (!controller.signal.aborted) setError(getApiErrorMessage(requestError, 'Could not load this conversation.'))
    })
    return () => controller.abort()
  }, [selectedInquiryId, role])

  const send = async () => {
    const message = draft.trim()
    if (!active || !message || sending || active.status === 'Closed') return
    if (role !== 'BUYER' && role !== 'FARMER') return
    setSending(true)
    setError('')
    try {
      const nextMessages = role === 'BUYER'
        ? await sendBuyerInquiryMessage(active.id, message)
        : await sendFarmerInquiryMessage(active.id, message)
      setMessages(nextMessages)
      setItems(current => current.map(item => item.id === active.id ? { ...item, preview: message } : item))
      setDraft('')
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Could not send this message.'))
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="page-buyer">
      <div className="buyer-page-heading"><h1>{t('Messages')}</h1></div>
      <div className="messages-layout">
        <aside className="conversation-list">
          <h2>{t('Conversations')}</h2>
          <label className="conversation-search"><Search size={12}/><input value={query} onChange={event => setQuery(event.target.value)} placeholder={t('Search conversations')}/></label>
          {loading && <p>{t('Loading conversations…')}</p>}
          {!loading && !visibleItems.length && <p>{t('No conversations yet. Send or receive an inquiry to start one.')}</p>}
          {visibleItems.map(item => (
            <button className={`conversation-item ${item.id === activeId ? 'active' : ''}`} onClick={() => setActiveId(item.id)} key={item.id}>
              <img src={item.image} alt="" />
              <div><strong>{item.name}</strong><p>{item.preview}</p><span>{item.reference}</span></div>
            </button>
          ))}
        </aside>
        {active ? (
          <section className="chat-panel">
            <div className="chat-header">
              <img src={active.image} alt="" />
              <div><strong>{active.name}</strong><span>{role === 'BUYER' ? t('AgriConnect farmer') : t('Buyer')}</span></div>
            </div>
            <div className="chat-inquiry">
              <img src={active.image} alt="" />
              <div><strong>{active.product}</strong><span>{active.reference}</span></div>
              <b className={`status ${active.status.toLowerCase()}`}>{t(active.status)}</b>
            </div>
            <div className="chat-history">
              {visibleMessages.map(message => (
                <div className={`message-row ${message.senderRole === role ? 'buyer' : 'farmer'}`} key={message.id}>
                  <div className="message-bubble">{message.message}<time>{new Date(message.sentAt).toLocaleString()}</time></div>
                </div>
              ))}
              {!visibleMessages.length && <p>{t('No messages yet.')}</p>}
            </div>
            <div className="safety-banner"><strong>{t('Keep your connection safe')}</strong><p>{t('Agree on collection and payment details before travelling.')}</p></div>
            {error && <p className="auth-error" role="alert">{t(error)}</p>}
            {active.status === 'Closed'
              ? <p>{t('This inquiry is closed. Messages can no longer be sent.')}</p>
              : <div className="message-composer">
                <textarea value={draft} onChange={event => setDraft(event.target.value)} onKeyDown={event => {
                  if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); void send() }
                }} placeholder={t('Type your message...')} />
                <button onClick={() => void send()} disabled={sending || !draft.trim()}>{sending ? t('Sending…') : t('Send')} <span>→</span></button>
              </div>}
            <p className="chat-privacy">{t('Share only the details needed to arrange your purchase.')}</p>
          </section>
        ) : !loading && <section className="chat-panel"><p>{t('Select an inquiry to view its conversation.')}</p></section>}
      </div>
    </div>
  )
}
