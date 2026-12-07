import { useEffect, useLayoutEffect, useRef, useState, type FormEvent, type InputHTMLAttributes } from 'react';
import { Check, CheckCircle2, Loader2, Minus, Plus, ShieldCheck } from 'lucide-react';
import { MotionConfig, motion } from 'motion/react';
import { friendlyError } from '../lib/errors';
import { fmt } from '../lib/format';
import { isPaystackConfigured, loadPaystack, paystackPublicKey } from '../lib/payments';
import './shawarma-retreat.css';

const TICKET_PRICE = 3500;
const MAX_QTY = 10;
const RECEIPT_KEY = 'shawarma-retreat.receipt';

type Receipt = {
  name: string;
  email: string;
  phone: string;
  qty: number;
  total: number;
};

const FAQS = [
  {
    q: 'What am I paying for?',
    a: 'One seat at FBAMSSA’s Shawarma Retreat ’26 with the Minister of Social Affairs. Each ticket is ₦3,500.',
  },
  {
    q: 'Can I buy seats for friends too?',
    a: 'Yes. Pick how many tickets you need and pay for everyone together in one go.',
  },
  {
    q: 'How can I pay?',
    a: 'You can pay directly on this website via Paystack (card, bank transfer, or USSD), or transfer to the account information provided on the group.',
  },
  {
    q: 'What happens after I pay?',
    a: 'Your seat is reserved with the name, email, and phone number you entered. You can also save or print your confirmation pass right on this page.',
  },
  {
    q: 'When and where is it happening?',
    a: 'Date, time, and venue details are shared on the group by the Minister of Social Affairs and the FBAMSSA team.',
  },
];

function readReceipt(): Receipt | null {
  try {
    const raw = sessionStorage.getItem(RECEIPT_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as Receipt;
    if (!data?.name || !data?.qty) return null;
    return data;
  } catch {
    return null;
  }
}

function useRetreatChrome() {
  useLayoutEffect(() => {
    const origin = window.location.origin;
    const url = `${origin}/shawarma-retreat`;
    const image = `${origin}/shawarma-retreat/og.jpg`;
    const title = 'Shawarma Retreat ’26 — FBAMSSA Tickets';
    const description =
      'Faculty of Basic Medical Sciences (FBAMSSA, University of Jos) presents Shawarma Retreat ’26 with the Minister of Social Affairs. Tickets are ₦3,500 a seat.';

    const prevTitle = document.title;
    document.title = title;
    document.documentElement.classList.add('retreat-root');

    const metas: Array<[string, string, string]> = [
      ['name', 'description', description],
      ['name', 'theme-color', '#ff4d00'],
      ['property', 'og:site_name', 'Shawarma Retreat ’26 · FBAMSSA'],
      ['property', 'og:title', title],
      ['property', 'og:description', description],
      ['property', 'og:url', url],
      ['property', 'og:image', image],
      ['property', 'og:image:type', 'image/jpeg'],
      ['property', 'og:image:width', '819'],
      ['property', 'og:image:height', '1024'],
      ['name', 'twitter:title', title],
      ['name', 'twitter:description', description],
      ['name', 'twitter:image', image],
    ];

    const restores: Array<() => void> = [];
    for (const [attr, key, value] of metas) {
      let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
      let created = false;
      if (!el) {
        el = document.createElement('meta');
        el.setAttribute(attr, key);
        document.head.appendChild(el);
        created = true;
      }
      const prev = el.getAttribute('content');
      el.setAttribute('content', value);
      restores.push(() => {
        if (created) el?.remove();
        else if (prev != null) el?.setAttribute('content', prev);
      });
    }

    const canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    const prevCanonical = canonical?.getAttribute('href') ?? null;
    canonical?.setAttribute('href', url);

    const icons = [
      ...document.querySelectorAll<HTMLLinkElement>('link[rel="icon"], link[rel="apple-touch-icon"]'),
    ];
    const prevIcons = icons.map((el) => el.getAttribute('href'));
    icons.forEach((el) => el.setAttribute('href', '/shawarma-retreat/mark.svg'));

    const fontId = 'shawarma-retreat-fonts';
    let font = document.getElementById(fontId) as HTMLLinkElement | null;
    let createdFont = false;
    if (!font) {
      font = document.createElement('link');
      font.id = fontId;
      font.rel = 'stylesheet';
      font.href =
        'https://fonts.googleapis.com/css2?family=Caveat:wght@600;700&family=Fredoka:wght@500;600;700&family=Outfit:wght@400;500;600;700&display=swap';
      document.head.appendChild(font);
      createdFont = true;
    }

    return () => {
      document.title = prevTitle;
      document.documentElement.classList.remove('retreat-root');
      restores.forEach((restore) => restore());
      if (canonical && prevCanonical != null) canonical.setAttribute('href', prevCanonical);
      icons.forEach((el, index) => {
        const href = prevIcons[index];
        if (href == null) el.removeAttribute('href');
        else el.setAttribute('href', href);
      });
      if (createdFont) font?.remove();
    };
  }, []);
}

function FlyerCrown({ className = '' }: { className?: string }) {
  return (
    <motion.svg
      viewBox="0 0 48 36"
      fill="none"
      className={className}
      aria-hidden="true"
      initial={{ scale: 0.7, rotate: -22, opacity: 0 }}
      animate={{ scale: 1, rotate: [-12, -7, -12], opacity: 1 }}
      transition={{
        scale: { type: 'spring', stiffness: 260, damping: 16, delay: 0.2 },
        opacity: { duration: 0.3, delay: 0.2 },
        rotate: { duration: 3.6, repeat: Infinity, ease: 'easeInOut' },
      }}
    >
      <path
        d="M6 28L3 10l12 9 9-14 9 14 12-9-3 18H6z"
        fill="#ffbe0b"
        stroke="#ff4d00"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <path d="M8 32h32" stroke="#ff4d00" strokeWidth="2.8" strokeLinecap="round" />
      <circle cx="3" cy="8" r="2.2" fill="#ff4d00" />
      <circle cx="24" cy="3" r="2.5" fill="#ff4d00" />
      <circle cx="45" cy="8" r="2.2" fill="#ff4d00" />
    </motion.svg>
  );
}

function FlyerSparks({ className = '' }: { className?: string }) {
  return (
    <motion.svg
      viewBox="0 0 36 32"
      fill="none"
      className={className}
      aria-hidden="true"
      animate={{ scale: [1, 1.12, 1], rotate: [0, 5, 0] }}
      transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
    >
      <path d="M5 13L18 4" stroke="#ffbe0b" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M9 20L29 14" stroke="#ff4d00" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M8 28L23 27" stroke="#ffbe0b" strokeWidth="3.5" strokeLinecap="round" />
    </motion.svg>
  );
}

function ComingSoonStamp({ className = '' }: { className?: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.85, rotate: -6 }}
      animate={{
        opacity: 1,
        scale: [1, 1.04, 1],
        rotate: [-3, -1.5, -3],
        y: [0, -4, 0],
      }}
      transition={{
        opacity: { duration: 0.4, delay: 0.35 },
        scale: { duration: 2.6, repeat: Infinity, ease: 'easeInOut' },
        rotate: { duration: 3.4, repeat: Infinity, ease: 'easeInOut' },
        y: { duration: 2.8, repeat: Infinity, ease: 'easeInOut' },
      }}
      className={`retreat-coming-soon inline-flex items-center gap-2.5 rounded-2xl border-2 border-white px-4 py-2 text-left ${className}`}
    >
      <span className="relative flex h-2.5 w-2.5 shrink-0">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#ffbe0b] opacity-80" />
        <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#ffbe0b]" />
      </span>
      <span className="retreat-display text-lg font-bold uppercase leading-none tracking-wide text-white sm:text-xl">
        Coming <span className="text-[#ffbe0b]">Soon</span>
      </span>
    </motion.div>
  );
}

function ShawarmaPhoto({ className = '' }: { className?: string }) {
  return (
    <img
      src="/shawarma-retreat/shawarma.png"
      alt="Loaded shawarma wrap"
      className={`select-none object-contain drop-shadow-[0_18px_28px_rgba(26,18,14,0.22)] ${className}`}
    />
  );
}

function Field({
  label,
  ...props
}: { label: string } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium">{label}</span>
      <input
        {...props}
        className="w-full rounded-2xl border border-[#f0ddd2] bg-white px-4 py-3 text-base text-[#1a120e] outline-none transition placeholder:text-[#c4aa9c] focus:border-[#ff4d00]"
      />
    </label>
  );
}

function QtyStepper({ qty, onChange }: { qty: number; onChange: (qty: number) => void }) {
  return (
    <div className="inline-flex items-center rounded-full border border-[#f0ddd2] bg-[#fff8f3]">
      <motion.button
        whileTap={{ scale: 0.9 }}
        type="button"
        aria-label="Fewer tickets"
        disabled={qty <= 1}
        onClick={() => onChange(qty - 1)}
        className="grid h-11 w-11 place-items-center rounded-full text-[#1a120e] transition hover:bg-white disabled:opacity-30"
      >
        <Minus className="h-4 w-4" />
      </motion.button>
      <motion.span
        key={qty}
        initial={{ scale: 0.8, opacity: 0.5 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 450, damping: 24 }}
        className="w-8 text-center text-base font-semibold tabular-nums"
      >
        {qty}
      </motion.span>
      <motion.button
        whileTap={{ scale: 0.9 }}
        type="button"
        aria-label="More tickets"
        disabled={qty >= MAX_QTY}
        onClick={() => onChange(qty + 1)}
        className="grid h-11 w-11 place-items-center rounded-full text-[#1a120e] transition hover:bg-white disabled:opacity-30"
      >
        <Plus className="h-4 w-4" />
      </motion.button>
    </div>
  );
}

function Pass({ receipt, onReset }: { receipt: Receipt; onReset: () => void }) {
  return (
    <motion.article
      initial={{ opacity: 0, scale: 0.96, y: 18 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 260, damping: 22 }}
      className="sr-pass mx-auto max-w-lg overflow-hidden rounded-[2rem] border border-[#f0ddd2] bg-white shadow-[0_24px_80px_-36px_rgba(255,77,0,0.55)]"
    >
      <div className="relative overflow-hidden bg-[#ff4d00] px-7 py-7 text-white sm:px-8">
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold tracking-[0.24em] text-white/90">
              FBAMSSA · UNIVERSITY OF JOS
            </p>
            <h2 className="retreat-display mt-2 text-4xl leading-none sm:text-5xl">You’re in.</h2>
            <p className="mt-2 inline-block -rotate-1 rounded-full bg-[#ffbe0b] px-3 py-0.5 text-xs font-bold text-[#1a120e]">
              Shawarma Retreat ’26
            </p>
            <p className="mt-2.5 max-w-xs text-sm leading-relaxed text-white/90">
              Seat reserved. Keep this pass handy or print a copy for your records.
            </p>
          </div>
          <div className="relative flex h-32 w-24 shrink-0 items-center justify-center rounded-2xl bg-white/15 p-2 ring-1 ring-white/25 sm:h-36 sm:w-28">
            <ShawarmaPhoto className="h-full w-full" />
          </div>
        </div>
      </div>
      <div className="px-8 py-7">
        <dl className="space-y-4 text-sm">
          <div className="flex items-start justify-between gap-6">
            <dt className="text-[#6b5348]">Name</dt>
            <dd className="text-right font-semibold">{receipt.name}</dd>
          </div>
          <div className="flex items-start justify-between gap-6">
            <dt className="text-[#6b5348]">Email</dt>
            <dd className="text-right font-semibold">{receipt.email}</dd>
          </div>
          <div className="flex items-start justify-between gap-6">
            <dt className="text-[#6b5348]">Phone</dt>
            <dd className="text-right font-semibold">{receipt.phone}</dd>
          </div>
          <div className="flex items-start justify-between gap-6">
            <dt className="text-[#6b5348]">Tickets</dt>
            <dd className="text-right font-semibold">
              {receipt.qty} {receipt.qty === 1 ? 'seat' : 'seats'}
            </dd>
          </div>
          <div className="flex items-start justify-between gap-6">
            <dt className="text-[#6b5348]">Paid</dt>
            <dd className="retreat-display text-right text-2xl">{fmt(receipt.total)}</dd>
          </div>
        </dl>
        <div className="my-6 border-t border-dashed border-[#f0ddd2]" />
        <div className="flex items-center justify-between gap-4 rounded-2xl bg-[#fff8f3] px-4 py-3">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-[#ff4d00]" />
            <div>
              <p className="text-xs font-semibold tracking-[0.16em] text-[#ff4d00]">PASS CONFIRMED</p>
              <p className="text-xs text-[#6b5348]">With the Minister of Social Affairs</p>
            </div>
          </div>
          <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-[#1a120e] ring-1 ring-[#f0ddd2]">
            Admit {receipt.qty}
          </span>
        </div>
      </div>
      <div className="sr-no-print flex flex-wrap gap-3 px-8 pb-8">
        <button
          type="button"
          onClick={() => window.print()}
          className="rounded-full bg-[#1a120e] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#3a2418]"
        >
          Print pass
        </button>
        <button
          type="button"
          onClick={onReset}
          className="rounded-full border border-[#f0ddd2] px-5 py-2.5 text-sm font-semibold transition hover:border-[#ff4d00]"
        >
          Buy another
        </button>
      </div>
    </motion.article>
  );
}

export default function ShawarmaRetreat() {
  useRetreatChrome();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [qty, setQty] = useState(1);
  const [error, setError] = useState('');
  const [placing, setPlacing] = useState(false);
  const [receipt, setReceipt] = useState<Receipt | null>(() => readReceipt());
  const [showDock, setShowDock] = useState(true);
  const paidRef = useRef(false);
  const ticketsRef = useRef<HTMLElement>(null);

  const total = TICKET_PRICE * qty;

  useEffect(() => {
    const node = ticketsRef.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      ([entry]) => setShowDock(!entry.isIntersecting),
      { threshold: 0.35 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [receipt]);

  function validate(): string | null {
    if (name.trim().length < 2) return 'Enter the name that should be on the ticket.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return 'Enter a valid email address.';
    const digits = phone.replace(/\D/g, '');
    if (digits.length < 10 || digits.length > 15) return 'Enter a phone number we can reach you on.';
    if (qty < 1 || qty > MAX_QTY) return `Choose between 1 and ${MAX_QTY} tickets.`;
    return null;
  }

  async function handlePay(event: FormEvent) {
    event.preventDefault();
    const problem = validate();
    if (problem) {
      setError(problem);
      return;
    }
    if (!isPaystackConfigured) {
      setError('Online payment is not available right now. Please use the group account details.');
      return;
    }

    setError('');
    setPlacing(true);
    paidRef.current = false;

    const buyer: Receipt = {
      name: name.trim(),
      email: email.trim(),
      phone: phone.trim(),
      qty,
      total,
    };

    try {
      const PaystackPop = await loadPaystack();
      const handler = PaystackPop.setup({
        key: paystackPublicKey,
        email: buyer.email,
        amount: Math.round(buyer.total * 100),
        currency: 'NGN',
        ref: `SR-${Date.now()}`,
        metadata: {
          event: 'shawarma-retreat',
          custom_fields: [
            { display_name: 'Full name', variable_name: 'full_name', value: buyer.name },
            { display_name: 'Phone', variable_name: 'phone', value: buyer.phone },
            { display_name: 'Tickets', variable_name: 'tickets', value: String(buyer.qty) },
          ],
        },
        callback: () => {
          paidRef.current = true;
          try {
            sessionStorage.setItem(RECEIPT_KEY, JSON.stringify(buyer));
          } catch {
            /* confirmation still shows for this view */
          }
          setReceipt(buyer);
          setPlacing(false);
        },
        onClose: () => {
          if (!paidRef.current) setPlacing(false);
        },
      });
      handler.openIframe();
    } catch (err) {
      setError(
        friendlyError(err, 'Couldn’t open online checkout. Check your connection or use the group account details.'),
      );
      setPlacing(false);
    }
  }

  function buyAnother() {
    try {
      sessionStorage.removeItem(RECEIPT_KEY);
    } catch {
      /* ignore */
    }
    setReceipt(null);
    setQty(1);
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="retreat min-h-dvh bg-[#fff8f3] pb-24 text-[#1a120e] md:pb-0">
        <div className="sr-no-print bg-[#ff4d00] text-center text-xs font-semibold tracking-[0.2em] text-white">
          <p className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 px-4 py-2">
            <span>FBAMSSA · UNIVERSITY OF JOS · SHAWARMA RETREAT ’26</span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] text-[#ffe699]">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#ffbe0b]" />
              COMING SOON · {fmt(TICKET_PRICE)} A SEAT
            </span>
          </p>
        </div>

        <header className="sr-no-print sticky top-0 z-30 border-b border-[#f0ddd2] bg-[#fff8f3]/90 backdrop-blur">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-4">
            <a href="#top" className="flex items-center gap-3">
              <img src="/shawarma-retreat/mark.svg" alt="" className="h-10 w-10 rounded-2xl" />
              <span>
                <span className="block text-sm font-semibold leading-none">Shawarma Retreat ’26</span>
                <span className="mt-1 block text-[11px] tracking-wide text-[#6b5348]">
                  FBAMSSA · University of Jos
                </span>
              </span>
            </a>
            <nav className="hidden items-center gap-8 text-sm font-medium text-[#5c463c] md:flex">
              <a href="#gathering" className="transition hover:text-[#ff4d00]">
                The gathering
              </a>
              <a href="#tickets" className="transition hover:text-[#ff4d00]">
                Tickets
              </a>
              <a href="#questions" className="transition hover:text-[#ff4d00]">
                Questions
              </a>
            </nav>
            <motion.a
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              href="#tickets"
              className="rounded-full bg-[#ff4d00] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#e24300]"
            >
              Get a ticket
            </motion.a>
          </div>
        </header>

        <main id="top">
          <section className="mx-auto grid max-w-6xl items-center gap-12 px-5 py-14 sm:py-20 lg:grid-cols-[1.15fr_0.85fr] lg:py-24">
            <div>
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45 }}
                className="inline-flex items-center gap-3 text-[11px] font-semibold tracking-[0.22em] text-[#ff4d00] sm:text-xs"
              >
                <span className="h-px w-6 bg-[#ff4d00]/50" aria-hidden="true" />
                <span>FACULTY OF BASIC MEDICAL SCIENCES · FBAMSSA</span>
                <span className="h-px w-6 bg-[#ff4d00]/50" aria-hidden="true" />
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.08 }}
                className="relative mt-6 inline-block"
              >
                <FlyerCrown className="absolute -left-4 -top-7 h-9 w-11 -rotate-12 sm:-left-5 sm:-top-8 sm:h-11 sm:w-14" />
                <FlyerSparks className="absolute -right-8 top-0 h-8 w-9 sm:-right-10 sm:top-1 sm:h-10 sm:w-11" />
                <h1 className="retreat-display text-[3.3rem] font-bold uppercase leading-[0.9] tracking-tight text-[#1a120e] sm:text-7xl lg:text-[5.2rem]">
                  Shawarma
                  <span className="block text-[#ff4d00] [text-shadow:0_4px_0_rgba(255,190,11,0.55)]">
                    Retreat ’26
                  </span>
                </h1>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, delay: 0.18 }}
                className="mt-5 flex flex-wrap items-center gap-3"
              >
                <span className="retreat-brush retreat-script inline-block -rotate-1 rounded-2xl px-5 py-1.5 text-2xl font-bold text-[#1a120e] sm:text-[1.75rem]">
                  With the Minister of Social Affairs
                </span>
              </motion.div>

              <motion.p
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, delay: 0.25 }}
                className="mt-6 max-w-md text-lg leading-relaxed text-[#5c463c]"
              >
                Health is wealth—and good company tastes even better. Grab your FBAMSSA seat for{' '}
                <span className="font-semibold text-[#1a120e]">{fmt(TICKET_PRICE)}</span> and pull
                up for the retreat.
              </motion.p>

              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, delay: 0.32 }}
                className="mt-8 flex flex-wrap items-center gap-3"
              >
                <motion.a
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                  href="#tickets"
                  className="rounded-full bg-[#1a120e] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#3a2418]"
                >
                  Buy tickets
                </motion.a>
                <motion.a
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                  href="#gathering"
                  className="rounded-full border border-[#f0ddd2] bg-white px-6 py-3 text-sm font-semibold transition hover:border-[#ff4d00]"
                >
                  See the plan
                </motion.a>
              </motion.div>

              <motion.dl
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, delay: 0.38 }}
                className="mt-10 grid max-w-lg grid-cols-3 gap-4 border-t border-[#f0ddd2] pt-6 text-sm"
              >
                <div>
                  <dt className="text-[#6b5348]">Fee</dt>
                  <dd className="mt-1 font-semibold">{fmt(TICKET_PRICE)}</dd>
                </div>
                <div>
                  <dt className="text-[#6b5348]">Payment</dt>
                  <dd className="mt-1 font-semibold">Online or group</dd>
                </div>
                <div>
                  <dt className="text-[#6b5348]">Status</dt>
                  <dd className="mt-1 font-semibold text-[#ff4d00]">Coming soon</dd>
                </div>
              </motion.dl>
            </div>

            <motion.div
              initial={{ opacity: 0, y: 24, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ type: 'spring', stiffness: 180, damping: 20, delay: 0.15 }}
              className="relative"
            >
              <div className="absolute -left-8 top-8 hidden h-28 w-28 rounded-full bg-[#ff4d00]/15 lg:block" />
              <div className="relative rounded-[2rem] bg-[#ff4d00] p-3 shadow-[0_30px_80px_-36px_rgba(255,77,0,0.7)] sm:p-4">
                <div className="rounded-[1.4rem] bg-white px-6 pb-6 pt-7">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-xs font-semibold tracking-[0.26em] text-[#ff4d00]">
                        FBAMSSA · UNIJOS
                      </p>
                      <p className="retreat-display mt-2 text-4xl font-bold leading-none sm:text-5xl">
                        Retreat ’26.
                      </p>
                    </div>
                    <span className="rounded-full bg-[#ffbe0b]/30 px-3 py-1 text-[11px] font-bold tracking-wide text-[#9a3400]">
                      ADMIT ONE
                    </span>
                  </div>
                  <div className="relative my-5 flex items-center justify-center rounded-2xl bg-[#fff8f3] px-6 py-5">
                    <div
                      className="pointer-events-none absolute h-44 w-44 rounded-full bg-[#ff4d00]/12"
                      aria-hidden="true"
                    />
                    <motion.div
                      animate={{ y: [0, -8, 0] }}
                      transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
                      className="relative"
                    >
                      <ShawarmaPhoto className="h-64 w-auto sm:h-72" />
                    </motion.div>
                    <ComingSoonStamp className="absolute -bottom-3 right-3 sm:right-4" />
                  </div>
                  <div className="flex items-end justify-between gap-4 border-t border-dashed border-[#f0ddd2] pt-5">
                    <div>
                      <p className="text-xs text-[#6b5348]">Per person</p>
                      <p className="retreat-display text-4xl leading-none">{fmt(TICKET_PRICE)}</p>
                    </div>
                    <p className="max-w-[9rem] text-right text-xs leading-relaxed text-[#6b5348]">
                      Paid once. No account needed.
                    </p>
                  </div>
                </div>
              </div>
            </motion.div>
          </section>

          <section id="gathering" className="scroll-mt-24 border-y border-[#f0ddd2] bg-white">
            <div className="mx-auto grid max-w-6xl gap-10 px-5 py-16 lg:grid-cols-[0.8fr_1.2fr] lg:py-20">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.45 }}
              >
                <p className="text-xs font-semibold tracking-[0.28em] text-[#ff4d00]">THE GATHERING</p>
                <h2 className="retreat-display mt-3 text-4xl font-bold leading-[1.05] sm:text-5xl">
                  Good shawarma. Great company.
                </h2>
                <p className="mt-4 text-sm leading-relaxed text-[#5c463c]">
                  Hosted by the Minister of Social Affairs for the Faculty of Basic Medical Sciences,
                  University of Jos.
                </p>
              </motion.div>
              <div className="grid gap-4 sm:grid-cols-3">
                {[
                  ['01', 'The hangout', 'Basic Medical Sciences stepping out together for a proper break.'],
                  ['02', 'The food', 'Grilled shawarma wraps, drinks, and an easy afternoon with everyone.'],
                  ['03', 'The payment', 'Pay ₦3,500 online here or via the account info shared on the group.'],
                ].map(([index, title, body], idx) => (
                  <motion.article
                    key={index}
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    whileHover={{ y: -4 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{ duration: 0.4, delay: idx * 0.08 }}
                    className="rounded-3xl bg-[#fff8f3] p-5 transition-shadow hover:shadow-[0_14px_34px_-22px_rgba(255,77,0,0.45)]"
                  >
                    <p className="retreat-display text-3xl text-[#ff4d00]">{index}</p>
                    <h3 className="mt-4 font-semibold">{title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#5c463c]">{body}</p>
                  </motion.article>
                ))}
              </div>
            </div>
          </section>

          <section id="tickets" ref={ticketsRef} className="scroll-mt-24">
            <div className="mx-auto max-w-6xl px-5 py-16 lg:py-20">
              {receipt ? (
                <Pass receipt={receipt} onReset={buyAnother} />
              ) : (
                <div className="grid items-start gap-10 lg:grid-cols-[0.85fr_1.15fr]">
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{ duration: 0.45 }}
                  >
                    <p className="text-xs font-semibold tracking-[0.28em] text-[#ff4d00]">TICKETS</p>
                    <h2 className="retreat-display mt-3 text-4xl leading-[1.05] sm:text-5xl">
                      {fmt(TICKET_PRICE)} gets you in.
                    </h2>
                    <p className="mt-4 max-w-sm text-base leading-relaxed text-[#5c463c]">
                      Put your name on the ticket and pay online here—or use the account details
                      provided on the group.
                    </p>

                    <motion.div
                      whileHover={{ y: -3 }}
                      transition={{ type: 'spring', stiffness: 300, damping: 24 }}
                      className="mt-7 max-w-sm overflow-hidden rounded-3xl border border-[#f0ddd2] bg-white shadow-[0_18px_50px_-34px_rgba(255,77,0,0.5)]"
                    >
                      <div className="flex items-center justify-between gap-4 bg-[#ff4d00] px-5 py-4 text-white">
                        <div>
                          <p className="text-[11px] font-semibold tracking-[0.22em] text-white/90">
                            FBAMSSA · UNIJOS PASS
                          </p>
                          <p className="retreat-display mt-1 text-2xl font-bold leading-none">
                            Shawarma Retreat ’26
                          </p>
                          <p className="mt-1.5 text-[11px] font-medium text-[#ffe699]">
                            With the Minister of Social Affairs
                          </p>
                          <p className="mt-2 text-xs text-white/90">
                            {qty} {qty === 1 ? 'seat' : 'seats'} · {fmt(total)}
                          </p>
                        </div>
                        <div className="flex h-24 w-20 shrink-0 items-center justify-center rounded-2xl bg-white/15 p-1.5 ring-1 ring-white/25">
                          <ShawarmaPhoto className="h-full w-full" />
                        </div>
                      </div>
                      <div className="flex items-center justify-between border-t border-dashed border-[#f0ddd2] bg-white px-5 py-3 text-xs text-[#6b5348]">
                        <span className="font-medium text-[#1a120e]">{name.trim() || 'Your name here'}</span>
                        <span className="font-semibold text-[#ff4d00]">{fmt(TICKET_PRICE)} / seat</span>
                      </div>
                    </motion.div>

                    <ul className="mt-7 space-y-3 text-sm">
                      {[
                        'One person per ticket',
                        'Pay for every seat in a single payment',
                        'Online checkout or group account transfer',
                      ].map((item) => (
                        <li key={item} className="flex items-start gap-3">
                          <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-[#ff4d00] text-white">
                            <Check className="h-3 w-3" />
                          </span>
                          {item}
                        </li>
                      ))}
                    </ul>
                  </motion.div>

                  <motion.form
                    initial={{ opacity: 0, y: 22 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{ duration: 0.45, delay: 0.08 }}
                    onSubmit={handlePay}
                    className="rounded-[2rem] border border-[#f0ddd2] bg-white p-6 shadow-[0_20px_60px_-40px_rgba(26,18,14,0.45)] sm:p-8"
                  >
                    <div className="flex items-end justify-between gap-4">
                      <div>
                        <p className="text-sm text-[#6b5348]">Shawarma Retreat ’26</p>
                        <motion.p
                          key={total}
                          initial={{ scale: 0.94, opacity: 0.6 }}
                          animate={{ scale: 1, opacity: 1 }}
                          transition={{ type: 'spring', stiffness: 360, damping: 24 }}
                          className="retreat-display text-4xl leading-none"
                        >
                          {fmt(total)}
                        </motion.p>
                      </div>
                      <p className="text-right text-sm text-[#6b5348]">
                        {qty} × {fmt(TICKET_PRICE)}
                      </p>
                    </div>

                    <div className="mt-6 grid gap-4">
                      <Field
                        label="Full name"
                        name="name"
                        autoComplete="name"
                        value={name}
                        maxLength={80}
                        placeholder="Name on the ticket"
                        onChange={(event) => setName(event.target.value)}
                      />
                      <Field
                        label="Email"
                        name="email"
                        type="email"
                        autoComplete="email"
                        inputMode="email"
                        value={email}
                        maxLength={120}
                        placeholder="you@email.com"
                        onChange={(event) => setEmail(event.target.value)}
                      />
                      <Field
                        label="Phone"
                        name="phone"
                        type="tel"
                        autoComplete="tel"
                        inputMode="tel"
                        value={phone}
                        maxLength={20}
                        placeholder="0803 000 0000"
                        onChange={(event) => setPhone(event.target.value)}
                      />
                      <div className="flex items-center justify-between gap-4">
                        <span className="text-sm font-medium">Number of tickets</span>
                        <QtyStepper qty={qty} onChange={setQty} />
                      </div>
                    </div>

                    {error && (
                      <p role="alert" className="mt-4 text-sm font-medium text-[#c93400]">
                        {error}
                      </p>
                    )}

                    <motion.button
                      whileHover={{ scale: 1.01 }}
                      whileTap={{ scale: 0.985 }}
                      type="submit"
                      disabled={placing || !isPaystackConfigured}
                      className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-[#ff4d00] px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-[#e24300] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {placing ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                      {placing ? 'Opening checkout…' : `Pay ${fmt(total)} via Paystack`}
                    </motion.button>

                    {!isPaystackConfigured && (
                      <p className="mt-3 text-sm text-[#c93400]">
                        Online checkout isn’t active right now—you can pay using the account
                        information shared on the group.
                      </p>
                    )}

                    <p className="mt-4 flex items-start gap-2 text-xs leading-relaxed text-[#6b5348]">
                      <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#ff4d00]" />
                      Pay via Paystack on this page, or transfer directly using the account details
                      provided in the group.
                    </p>
                  </motion.form>
                </div>
              )}
            </div>
          </section>

          <section id="questions" className="scroll-mt-24 border-t border-[#f0ddd2] bg-white">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.45 }}
              className="mx-auto grid max-w-6xl gap-8 px-5 py-16 lg:grid-cols-[0.7fr_1.3fr] lg:py-20"
            >
              <h2 className="retreat-display text-4xl leading-none sm:text-5xl">Questions</h2>
              <div className="divide-y divide-[#f0ddd2] border-y border-[#f0ddd2]">
                {FAQS.map((item) => (
                  <details key={item.q} className="group py-4">
                    <summary className="flex cursor-pointer items-center justify-between gap-4 text-base font-semibold">
                      {item.q}
                      <Plus className="h-4 w-4 shrink-0 text-[#ff4d00] group-open:hidden" />
                      <Minus className="hidden h-4 w-4 shrink-0 text-[#ff4d00] group-open:block" />
                    </summary>
                    <p className="max-w-xl pt-3 text-sm leading-relaxed text-[#5c463c]">{item.a}</p>
                  </details>
                ))}
              </div>
            </motion.div>
          </section>
        </main>

        <footer className="sr-no-print border-t border-[#f0ddd2] px-5 py-8">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 text-sm text-[#6b5348]">
            <p className="font-semibold text-[#1a120e]">
              Shawarma Retreat ’26 · FBAMSSA, University of Jos
            </p>
            <p>Health is Wealth · Tickets {fmt(TICKET_PRICE)}</p>
          </div>
        </footer>

        {showDock && !receipt && (
          <div className="sr-no-print fixed inset-x-0 bottom-0 z-40 border-t border-[#f0ddd2] bg-white/95 p-3 backdrop-blur md:hidden">
            <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
              <div>
                <p className="text-[11px] text-[#6b5348]">Per seat</p>
                <p className="font-semibold">{fmt(TICKET_PRICE)}</p>
              </div>
              <a
                href="#tickets"
                className="rounded-full bg-[#ff4d00] px-5 py-2.5 text-sm font-semibold text-white"
              >
                Get a ticket
              </a>
            </div>
          </div>
        )}
      </div>
    </MotionConfig>
  );
}
