import React, { useState } from 'react';
import { ExternalLink, Mail, Send, AlertCircle, CheckCircle2 } from 'lucide-react';
import { useTranslation } from '../../i18n/useTranslation';
import { SiteFooter } from './SiteFooter';
import { SiteNavbar } from './SiteNavbar';

export const ContactPage: React.FC = () => {
  const { t } = useTranslation();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState<{ type: 'error' | 'info'; text: string } | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimName = name.trim();
    const trimEmail = email.trim();
    const trimSub = subject.trim();
    const trimMsg = message.trim();

    if (!trimName || !trimEmail || !trimSub || !trimMsg) {
      setStatus({ type: 'error', text: t.contact.validationRequired });
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimEmail)) {
      setStatus({ type: 'error', text: t.contact.validationEmail });
      return;
    }

    const body = `Name: ${trimName}\nEmail: ${trimEmail}\n\n${trimMsg}`;
    const mailtoUrl = `mailto:soobantalhatechnologies@gmail.com?subject=${encodeURIComponent(
      `[ÉCLARIVE v1.0] ${trimSub}`
    )}&body=${encodeURIComponent(body)}`;

    window.location.href = mailtoUrl;
    setStatus({ type: 'info', text: t.contact.openedMailClient });
  };

  const inputStyle: React.CSSProperties = {
    width: '100%',
    padding: '12px 14px',
    borderRadius: 11,
    background: 'rgba(8, 10, 15, 0.9)',
    border: '1px solid rgba(174,183,197,0.18)',
    color: '#F4F3EF',
    fontSize: 14.5,
    outline: 'none',
    fontFamily: 'inherit',
  };

  return (
    <div className="ec-mesh-bg" style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <SiteNavbar />

      <main style={{ flex: 1, padding: 'clamp(48px, 7vw, 92px) clamp(16px, 4vw, 48px)' }}>
        <div style={{ maxWidth: 1080, margin: '0 auto' }}>
          <div style={{ marginBottom: 40, maxWidth: 640 }}>
            <div className="font-display" style={{ fontSize: 12, letterSpacing: '0.24em', color: '#22d3ee', marginBottom: 10 }}>
              {t.contact.eyebrow}
            </div>
            <h1 className="font-display ec-gradient-text" style={{ fontSize: 'clamp(34px, 5vw, 54px)', margin: '0 0 14px' }}>
              {t.contact.headline}
            </h1>
            <p style={{ fontSize: 17, lineHeight: 1.65, color: '#cbd5e1', margin: 0 }}>{t.contact.subcopy}</p>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))',
              gap: 28,
              alignItems: 'start',
            }}
          >
            {/* Contact Form (Honest mailto fallback) */}
            <form
              onSubmit={handleSubmit}
              noValidate
              className="glass-panel-aurora"
              style={{ padding: 'clamp(22px, 4vw, 34px)', borderRadius: 20, display: 'flex', flexDirection: 'column', gap: 16 }}
            >
              <div>
                <label htmlFor="c-name" style={{ display: 'block', fontSize: 13, color: '#cbd5e1', marginBottom: 6 }}>
                  {t.contact.nameLabel}
                </label>
                <input
                  id="c-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  style={inputStyle}
                  required
                />
              </div>

              <div>
                <label htmlFor="c-email" style={{ display: 'block', fontSize: 13, color: '#cbd5e1', marginBottom: 6 }}>
                  {t.contact.emailLabel}
                </label>
                <input
                  id="c-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  style={inputStyle}
                  required
                />
              </div>

              <div>
                <label htmlFor="c-subject" style={{ display: 'block', fontSize: 13, color: '#cbd5e1', marginBottom: 6 }}>
                  {t.contact.subjectLabel}
                </label>
                <input
                  id="c-subject"
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  style={inputStyle}
                  required
                />
              </div>

              <div>
                <label htmlFor="c-msg" style={{ display: 'block', fontSize: 13, color: '#cbd5e1', marginBottom: 6 }}>
                  {t.contact.messageLabel}
                </label>
                <textarea
                  id="c-msg"
                  rows={5}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  style={{ ...inputStyle, resize: 'vertical' }}
                  required
                />
              </div>

              {status && (
                <div
                  role="status"
                  style={{
                    padding: '11px 14px',
                    borderRadius: 10,
                    background:
                      status.type === 'error' ? 'rgba(244, 63, 94, 0.14)' : 'rgba(34, 211, 238, 0.12)',
                    border: `1px solid ${status.type === 'error' ? 'rgba(244,63,94,0.45)' : 'rgba(34,211,238,0.4)'}`,
                    color: status.type === 'error' ? '#fda4af' : '#bae6fd',
                    fontSize: 13.5,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                  }}
                >
                  {status.type === 'error' ? <AlertCircle size={16} /> : <CheckCircle2 size={16} />}
                  <span>{status.text}</span>
                </div>
              )}

              <button
                type="submit"
                className="btn-primary"
                style={{
                  padding: '14px 20px',
                  borderRadius: 11,
                  fontSize: 14,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                }}
              >
                <Send size={15} />
                {t.contact.sendMailto}
              </button>

              <div style={{ fontSize: 12, color: '#94a3b8', lineHeight: 1.5 }}>{t.contact.mailtoNotice}</div>
            </form>

            {/* Official Developer Card */}
            <div className="glass-panel" style={{ padding: 'clamp(22px, 4vw, 34px)', borderRadius: 20 }}>
              <div className="font-display" style={{ fontSize: 11.5, letterSpacing: '0.2em', color: '#e8d5b7', marginBottom: 10 }}>
                {t.contact.directTitle}
              </div>
              <h2 className="font-display" style={{ fontSize: 22, margin: '0 0 20px' }}>
                SOOBAN TALHA TECHNOLOGIES
              </h2>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <a
                  href="mailto:soobantalhatechnologies@gmail.com"
                  style={{
                    padding: 16,
                    borderRadius: 12,
                    background: 'rgba(255,255,255,0.04)',
                    border: '1px solid rgba(255,255,255,0.09)',
                    textDecoration: 'none',
                    color: '#f8fafc',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                  }}
                >
                  <Mail size={20} color="#22d3ee" />
                  <div>
                    <div style={{ fontSize: 11.5, color: '#94a3b8' }}>EMAIL</div>
                    <div style={{ fontSize: 14.5, fontWeight: 600, wordBreak: 'break-all' }}>
                      soobantalhatechnologies@gmail.com
                    </div>
                  </div>
                </a>

                <a
                  href="https://soobantalhatech.xyz"
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    padding: 16,
                    borderRadius: 12,
                    background: 'rgba(255,255,255,0.04)',
                    border: '1px solid rgba(255,255,255,0.09)',
                    textDecoration: 'none',
                    color: '#f8fafc',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                  }}
                >
                  <ExternalLink size={20} color="#e8d5b7" />
                  <div>
                    <div style={{ fontSize: 11.5, color: '#94a3b8' }}>OFFICIAL WEBSITE</div>
                    <div style={{ fontSize: 14.5, fontWeight: 600 }}>https://soobantalhatech.xyz</div>
                  </div>
                </a>
              </div>
            </div>
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
};
