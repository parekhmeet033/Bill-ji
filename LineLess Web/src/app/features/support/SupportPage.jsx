import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Globe,
  Phone,
  Mail,
  MapPin,
  ChevronRight,
  User,
  Smartphone,
  AlignLeft,
  Send,
  CheckCircle2,
  X,
} from 'lucide-react';
import { apiClient } from '../../core/apiClient';
import { PageHeader, Card } from '../../components/ui';
import { validateEmail } from '../../../utils/validation';

const WEBSITE = 'https://bill-ji.com/';
const PHONE_1 = '+919974723326';
const PHONE_2 = '+919409111116';
const EMAIL = 'billji.support@gmail.com';
const ADDRESS = 'Hindva Pride, 104, Amar Jawan Cir, nr. Sankalp School Road, Nikol, Ahmedabad, Gujarat 382350';
const MAPS_URL = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(ADDRESS)}`;
const WHATSAPP_URL = 'https://wa.me/919974723326';
const FB_URL = 'https://www.facebook.com/profile.php?id=61596494626375';
const INSTA_URL = 'https://www.instagram.com/billji.official/?hl=en';
const LINKEDIN_URL = 'https://www.linkedin.com/company/goal-scripture/';

function WhatsAppIcon({ className = 'h-5 w-5' }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor">
      <path d="M12.031 2C6.511 2 2.02 6.491 2.02 12.012c0 1.954.563 3.864 1.632 5.518L2 22l4.629-1.611A9.972 9.972 0 0 0 12.031 22C17.55 22 22.04 17.509 22.04 11.988 22.04 6.467 17.55 2 12.031 2zm0 18.232c-1.677 0-3.32-.451-4.757-1.306l-.341-.202-2.756.959.979-2.686-.222-.353a8.163 8.163 0 0 1-1.258-4.632c0-4.529 3.684-8.213 8.213-8.213 4.529 0 8.213 3.684 8.213 8.213 0 4.53-3.684 8.22-8.213 8.22zm4.512-6.173c-.247-.123-1.464-.722-1.691-.805-.227-.082-.392-.123-.556.124-.165.247-.638.805-.783.97-.144.165-.289.185-.536.062-.247-.123-1.042-.384-1.986-1.226-.735-.655-1.232-1.465-1.376-1.712-.144-.247-.015-.381.108-.504.111-.111.247-.288.371-.432.124-.144.165-.247.247-.412.082-.165.041-.309-.021-.432-.062-.124-.556-1.339-.762-1.833-.2-.482-.404-.417-.556-.425l-.474-.008c-.165 0-.433.062-.659.309s-.866.845-.866 2.06c0 1.215.886 2.39 1.01 2.555.124.165 1.745 2.664 4.227 3.736.591.255 1.052.408 1.411.522.593.188 1.133.161 1.56.097.477-.071 1.464-.598 1.67-1.175.206-.577.206-1.072.144-1.175-.062-.103-.227-.165-.474-.288z" />
    </svg>
  );
}

function FacebookIcon({ className = 'h-6 w-6' }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="#1877F2">
      <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
    </svg>
  );
}

function InstagramIcon({ className = 'h-6 w-6' }) {
  return (
    <svg className={className} viewBox="0 0 24 24">
      <radialGradient id="rg-support-app" cx="0.2" cy="1" r="1">
        <stop offset="0%" stopColor="#ffd521" />
        <stop offset="25%" stopColor="#f50000" />
        <stop offset="60%" stopColor="#c50077" />
        <stop offset="100%" stopColor="#7a0099" />
      </radialGradient>
      <path
        fill="url(#rg-support-app)"
        d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"
      />
    </svg>
  );
}

function LinkedInIcon({ className = 'h-6 w-6' }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="#0A66C2">
      <path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z" />
    </svg>
  );
}

export default function SupportPage() {
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitErr, setSubmitErr] = useState('');
  const [tickets, setTickets] = useState([]);
  const [showCallModal, setShowCallModal] = useState(false);

  const loadTickets = useCallback(async () => {
    try {
      const res = await apiClient.get('support');
      setTickets((res && res.data) || []);
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    let active = true;
    apiClient
      .get('support')
      .then((res) => {
        if (active) setTickets((res && res.data) || []);
      })
      .catch(() => {
        /* ignore */
      });
    return () => { active = false; };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitErr('');
    if (!name.trim() || !mobile.trim() || !email.trim() || !message.trim()) {
      setSubmitErr('Please fill in all required fields.');
      return;
    }
    if (!/^\d{10}$/.test(mobile.trim())) {
      setSubmitErr('Mobile number must be exactly 10 digits.');
      return;
    }
    const emailErr = validateEmail(email);
    if (emailErr) {
      setSubmitErr(emailErr);
      return;
    }
    setSubmitting(true);
    try {
      await apiClient.post('support', {
        name: name.trim(),
        mobile: mobile.trim(),
        email: email.trim(),
        subject: subject.trim(),
        message: message.trim(),
      });
      setSubmitted(true);
      setName('');
      setMobile('');
      setEmail('');
      setSubject('');
      setMessage('');
      loadTickets();
      setTimeout(() => setSubmitted(false), 5000);
    } catch (err) {
      setSubmitErr(err?.message || 'Could not submit your message. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <div className="mb-3">
        <button
          type="button"
          onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/app/settings'))}
          className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-slate-700 shadow-sm transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back</span>
        </button>
      </div>

      <PageHeader
        title="Support & Help"
        subtitle="Submit a complaint, reach our team, or track your support tickets"
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left column: Complaint / Support Form */}
        <div className="space-y-6 lg:col-span-7">
          <Card>
            <div className="mb-4">
              <h2 className="text-base font-bold text-secondary dark:text-white">Send a Complaint / Message</h2>
            </div>

            {submitted && (
              <div className="mb-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>Support ticket submitted! Our team will review it shortly.</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="relative">
                  <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your Name"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-3.5 text-sm outline-none transition-colors focus:border-primary focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
                <div className="relative">
                  <Smartphone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    pattern="\d{10}"
                    title="Enter a valid 10-digit mobile number"
                    required
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value.replace(/\D/g, '').slice(0, 10))}
                    placeholder="10-digit Mobile"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-3.5 text-sm outline-none transition-colors focus:border-primary focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
              </div>

              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email Address"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-3.5 text-sm outline-none transition-colors focus:border-primary focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>

              <div className="relative">
                <AlignLeft className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Subject (e.g. KOT printer, billing, menu)"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-3.5 text-sm outline-none transition-colors focus:border-primary focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>

              <textarea
                rows={4}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Describe your issue or complaint…"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-sm outline-none transition-colors focus:border-primary focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />

              {submitErr && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-600 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-400">
                  {submitErr}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-primary py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-primary-dark disabled:opacity-60"
              >
                <Send className="h-4 w-4" />
                <span>{submitting ? 'Submitting…' : 'Submit Ticket'}</span>
              </button>
            </form>
          </Card>

          {tickets.length > 0 && (
            <Card>
              <h2 className="mb-3 text-base font-bold text-secondary dark:text-white">My Support Tickets</h2>
              <div className="space-y-3">
                {tickets.map((t) => {
                  const st = t.status || 'open';
                  const badgeCls =
                    st === 'resolved'
                      ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                      : st === 'in_progress'
                        ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300'
                        : 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300';
                  return (
                    <div key={t.id} className="rounded-xl border border-slate-100 p-3.5 dark:border-slate-800">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-400">#TKT-{t.id}</span>
                        <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold capitalize ${badgeCls}`}>
                          {st.replace('_', ' ')}
                        </span>
                      </div>
                      <p className="mt-1 text-sm font-bold text-secondary dark:text-white">{t.subject || 'Support Request'}</p>
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{t.message}</p>
                      {t.admin_reply && (
                        <div className="mt-2 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-700 dark:bg-slate-800/70 dark:text-slate-300">
                          <span className="font-bold text-primary">Admin Reply: </span>{t.admin_reply}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </Card>
          )}
        </div>

        {/* Right column: Direct Contact Channels */}
        <div className="space-y-4 lg:col-span-5">
          <Card>
            <h2 className="mb-3 text-base font-bold text-secondary dark:text-white">Quick Contact</h2>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              <button
                type="button"
                onClick={() => setShowCallModal(true)}
                className="flex w-full items-center justify-between py-3 text-left transition-colors hover:text-primary"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <Phone className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-sm font-bold">Call Support</p>
                    <p className="text-xs text-slate-400">{PHONE_1} · {PHONE_2}</p>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 text-slate-400" />
              </button>

              <a
                href={WHATSAPP_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between py-3 transition-colors hover:text-primary"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40">
                    <WhatsAppIcon className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-sm font-bold">WhatsApp Chat</p>
                    <p className="text-xs text-slate-400">Instant support on WhatsApp</p>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 text-slate-400" />
              </a>

              <a
                href={`mailto:${EMAIL}`}
                className="flex items-center justify-between py-3 transition-colors hover:text-primary"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/40">
                    <Mail className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-sm font-bold">Email Us</p>
                    <p className="text-xs text-slate-400">{EMAIL}</p>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 text-slate-400" />
              </a>

              <a
                href={WEBSITE}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between py-3 transition-colors hover:text-primary"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    <Globe className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-sm font-bold">Official Website</p>
                    <p className="text-xs text-slate-400">bill-ji.com</p>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 text-slate-400" />
              </a>

              <a
                href={MAPS_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between pt-3 transition-colors hover:text-primary"
              >
                <div className="flex items-start gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-950/40">
                    <MapPin className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-sm font-bold">Office Address</p>
                    <p className="text-xs leading-relaxed text-slate-400">{ADDRESS}</p>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
              </a>
            </div>
          </Card>

          <Card className="flex items-center justify-between">
            <span className="text-sm font-bold text-secondary dark:text-white">Follow Us</span>
            <div className="flex items-center gap-3.5">
              <a href={FB_URL} target="_blank" rel="noopener noreferrer" title="Facebook" className="transition-transform hover:scale-110">
                <FacebookIcon className="h-6 w-6" />
              </a>
              <a href={INSTA_URL} target="_blank" rel="noopener noreferrer" title="Instagram" className="transition-transform hover:scale-110">
                <InstagramIcon className="h-6 w-6" />
              </a>
              <a href={LINKEDIN_URL} target="_blank" rel="noopener noreferrer" title="LinkedIn" className="transition-transform hover:scale-110">
                <LinkedInIcon className="h-6 w-6" />
              </a>
            </div>
          </Card>
        </div>
      </div>

      {showCallModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => setShowCallModal(false)} />
          <div className="relative z-10 w-full max-w-sm rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
              <h3 className="text-base font-bold text-secondary dark:text-white">Select Number to Call</h3>
              <button
                type="button"
                onClick={() => setShowCallModal(false)}
                className="rounded-full p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-4 space-y-2.5">
              {[PHONE_1, PHONE_2].map((num) => (
                <a
                  key={num}
                  href={`tel:${num}`}
                  onClick={() => setShowCallModal(false)}
                  className="flex items-center justify-between rounded-2xl border border-slate-100 bg-slate-50 px-4 py-3 text-sm font-bold text-secondary transition-colors hover:border-primary hover:bg-primary/5 dark:border-slate-800 dark:bg-slate-800 dark:text-white"
                >
                  <span className="flex items-center gap-2.5">
                    <Phone className="h-4 w-4 text-primary" />
                    {num}
                  </span>
                  <ChevronRight className="h-4 w-4 text-slate-400" />
                </a>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
