import React from 'react'
import {
  Body,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Preview,
  Section,
  Text,
} from '@react-email/components'
import type { TemplateEntry } from './registry'

interface Props {
  category?: string
  rating?: number
  message?: string
  email?: string | null
  userEmail?: string | null
  pageUrl?: string | null
  submittedAt?: string
}

const FeedbackEmail = ({
  category = 'General Feedback',
  rating = 0,
  message = '',
  email,
  userEmail,
  pageUrl,
  submittedAt,
}: Props) => {
  const stars = '★'.repeat(rating) + '☆'.repeat(Math.max(0, 5 - rating))
  const submittedDisplay = submittedAt
    ? new Date(submittedAt).toLocaleString()
    : new Date().toLocaleString()
  const replyTo = email || userEmail

  return (
    <Html lang="en" dir="ltr">
      <Head />
      <Preview>{`New ${category} feedback (${rating}/5) on InternIQ`}</Preview>
      <Body style={main}>
        <Container style={container}>
          <Heading style={h1}>New feedback received</Heading>
          <Text style={muted}>From your InternIQ users</Text>

          <Section style={card}>
            <Row label="Category" value={category} />
            <Row label="Rating" value={`${stars}  (${rating}/5)`} />
            <Row label="Submitted" value={submittedDisplay} />
            {replyTo ? <Row label="Reply to" value={replyTo} /> : null}
            {pageUrl ? <Row label="Page" value={pageUrl} /> : null}
          </Section>

          <Heading as="h2" style={h2}>Message</Heading>
          <Section style={messageBox}>
            <Text style={messageText}>{message}</Text>
          </Section>

          <Hr style={hr} />
          <Text style={footer}>
            You're receiving this because you're the InternIQ feedback recipient.
          </Text>
        </Container>
      </Body>
    </Html>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <Text style={row}>
      <span style={rowLabel}>{label}:</span> <span style={rowValue}>{value}</span>
    </Text>
  )
}

export const template = {
  component: FeedbackEmail,
  subject: (d: Record<string, any>) =>
    `[InternIQ Feedback] ${d.category ?? 'General'} — ${d.rating ?? 0}/5`,
  displayName: 'Feedback notification',
  to: 'luvela.creations@gmail.com',
  previewData: {
    category: 'Feature Request',
    rating: 5,
    message: 'Loving the resume analyzer — it would be great to also export results as PDF.',
    email: 'user@example.com',
    pageUrl: 'https://interniq.tech/resume',
    submittedAt: new Date().toISOString(),
  },
} satisfies TemplateEntry

const main = { backgroundColor: '#ffffff', fontFamily: 'Arial, sans-serif', padding: '24px 0' }
const container = { padding: '24px', maxWidth: '560px', margin: '0 auto' }
const h1 = { fontSize: '22px', color: '#0f172a', margin: '0 0 4px' }
const h2 = { fontSize: '15px', color: '#0f172a', margin: '20px 0 8px' }
const muted = { fontSize: '13px', color: '#64748b', margin: '0 0 20px' }
const card = {
  backgroundColor: '#f8fafc',
  border: '1px solid #e2e8f0',
  borderRadius: '8px',
  padding: '16px 18px',
}
const row = { fontSize: '14px', color: '#0f172a', margin: '4px 0' }
const rowLabel = { color: '#64748b', fontWeight: 600 }
const rowValue = { color: '#0f172a' }
const messageBox = {
  backgroundColor: '#ffffff',
  border: '1px solid #e2e8f0',
  borderRadius: '8px',
  padding: '14px 16px',
}
const messageText = { fontSize: '14px', lineHeight: '1.6', color: '#0f172a', whiteSpace: 'pre-wrap' as const, margin: 0 }
const hr = { borderColor: '#e2e8f0', margin: '24px 0 12px' }
const footer = { fontSize: '12px', color: '#94a3b8' }
