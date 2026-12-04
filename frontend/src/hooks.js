import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useLang } from './i18n'
import { submitInquiry } from './services/api'
import { cdn } from './img'

const DEFAULT_DESC =
  'Vietlook Travel – local Vietnam tour operator & DMC since 2009. Tours across all of Vietnam, private car hire with English & Chinese-speaking drivers, visa and airport fast-track.'
const DEFAULT_IMG = cdn('/img/tour/bai-tranh-beach-1.webp')

function setMeta(attr, key, value) {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`)
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(attr, key)
    document.head.appendChild(el)
  }
  el.setAttribute('content', value)
}

// Title, description và OG riêng cho từng trang (docs mục 3 – SEO).
export function usePageTitle(title, { desc = DEFAULT_DESC, image = DEFAULT_IMG } = {}) {
  useEffect(() => {
    if (!title) return
    const url = window.location.origin + window.location.pathname
    const resolved = cdn(image)
    const img = resolved.startsWith('http') ? resolved : window.location.origin + resolved
    document.title = title
    setMeta('name', 'description', desc)
    setMeta('property', 'og:title', title)
    setMeta('property', 'og:description', desc)
    setMeta('property', 'og:image', img)
    setMeta('property', 'og:url', url)
    setMeta('property', 'og:type', 'website')
    setMeta('name', 'twitter:card', 'summary_large_image')
  }, [title, desc, image])
}

// Kết nối tất cả biểu mẫu tới Backend API thật, xử lý loading/error và chuyển sang /thank-you khi thành công.
export function useThankYouSubmit(formName = 'lead') {
  const navigate = useNavigate()
  const { lang, t } = useLang()
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const inflight = useRef(false)

  const submit = useCallback(
    async (e) => {
      e.preventDefault()
      if (inflight.current) return

      const formEl = e.currentTarget
      const form = formEl?.getAttribute?.('data-form') || formName
      const fd = new FormData(formEl)
      const payload = { uiLang: lang, sourcePath: window.location.pathname }

      for (const [key, value] of fd.entries()) {
        payload[key] = value
      }
      // FormData only includes checked checkboxes; normalize boolean for agency
      if (formEl.querySelector('input[name="agency"]')) {
        payload.agency = fd.has('agency')
      }

      inflight.current = true
      setSubmitting(true)
      setError('')

      try {
        const receipt = await submitInquiry(form, payload)
        window.dataLayer = window.dataLayer || []
        window.dataLayer.push({
          event: 'form_submit',
          form_name: form,
          reference_code: receipt?.referenceCode,
          page_path: window.location.pathname,
        })
        navigate('/thank-you', {
          state: {
            form,
            referenceCode: receipt?.referenceCode,
            estimatedPriceUsd: receipt?.estimatedPriceUsd,
            tourTitle: receipt?.tourTitle,
          },
        })
      } catch (err) {
        const firstDetail = err?.details?.[0]?.message
        setError(firstDetail || err?.message || t.api.errorDefault)
      } finally {
        inflight.current = false
        setSubmitting(false)
      }
    },
    [formName, lang, navigate, t.api.errorDefault],
  )

  submit.submitting = submitting
  submit.error = error
  submit.clearError = () => setError('')
  return submit
}
