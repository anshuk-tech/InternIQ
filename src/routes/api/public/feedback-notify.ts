import * as React from 'react'
import { render } from '@react-email/components'
import { createClient } from '@supabase/supabase-js'
import { createFileRoute } from '@tanstack/react-router'
import { TEMPLATES } from '@/lib/email-templates/registry'

const SITE_NAME = 'InternIQ'
const SENDER_DOMAIN = 'notify.interniq.tech'
const FROM_DOMAIN = 'notify.interniq.tech'
const TEMPLATE_NAME = 'feedback-notification'

const ALLOWED_CATEGORIES = new Set([
  'General Feedback',
  'Feature Request',
  'Bug Report',
  'UI/UX Suggestion',
  'Interview Simulator',
  'Resume Analysis',
  'Resources & Roadmap',
  'Other',
])

function bad(msg: string, status = 400) {
  return Response.json({ error: msg }, { status })
}

export const Route = createFileRoute('/api/public/feedback-notify')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
        const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
        if (!supabaseUrl || !serviceKey) {
          return bad('Server configuration error', 500)
        }

        let body: any
        try {
          body = await request.json()
        } catch {
          return bad('Invalid JSON')
        }

        const category = String(body.category ?? '')
        const rating = Number(body.rating)
        const message = String(body.message ?? '').trim()
        const email = body.email ? String(body.email).trim() : null
        const userEmail = body.userEmail ? String(body.userEmail).trim() : null
        const pageUrl = body.pageUrl ? String(body.pageUrl).slice(0, 1000) : null
        const feedbackId = body.feedbackId ? String(body.feedbackId) : null

        if (!ALLOWED_CATEGORIES.has(category)) return bad('Invalid category')
        if (!Number.isInteger(rating) || rating < 1 || rating > 5) return bad('Invalid rating')
        if (message.length < 10 || message.length > 2000) return bad('Invalid message length')

        const template = TEMPLATES[TEMPLATE_NAME]
        if (!template || !template.to) return bad('Template not configured', 500)

        const supabase = createClient(supabaseUrl, serviceKey)
        const messageId = `feedback-${feedbackId ?? crypto.randomUUID()}`
        const submittedAt = new Date().toISOString()

        const templateData = { category, rating, message, email, userEmail, pageUrl, submittedAt }

        let html: string
        let text: string
        try {
          const element = React.createElement(template.component, templateData)
          html = await render(element)
          text = await render(element, { plainText: true })
        } catch (err) {
          console.error('Failed to render feedback template', err)
          return bad('Failed to render email', 500)
        }

        const subject =
          typeof template.subject === 'function'
            ? template.subject(templateData)
            : template.subject

        await supabase.from('email_send_log').insert({
          message_id: messageId,
          template_name: TEMPLATE_NAME,
          recipient_email: template.to,
          status: 'pending',
        })

        const { error: enqueueError } = await supabase.rpc('enqueue_email', {
          queue_name: 'transactional_emails',
          payload: {
            message_id: messageId,
            to: template.to,
            from: `${SITE_NAME} <noreply@${FROM_DOMAIN}>`,
            sender_domain: SENDER_DOMAIN,
            subject,
            html,
            text,
            purpose: 'transactional',
            label: TEMPLATE_NAME,
            idempotency_key: messageId,
            queued_at: submittedAt,
          },
        })

        if (enqueueError) {
          console.error('Failed to enqueue feedback email', enqueueError)
          await supabase.from('email_send_log').insert({
            message_id: messageId,
            template_name: TEMPLATE_NAME,
            recipient_email: template.to,
            status: 'failed',
            error_message: 'Failed to enqueue feedback email',
          })
          return bad('Failed to enqueue email', 500)
        }

        return Response.json({ success: true, queued: true })
      },
    },
  },
})
