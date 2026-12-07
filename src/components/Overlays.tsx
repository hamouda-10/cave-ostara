import { useState, useEffect } from 'react';
import { X, ShoppingBag, MessageCircle, Send, CheckCircle2 } from 'lucide-react';

interface MenuOverlayProps {
  open: boolean;
  currentSection: number;
  cartCount: number;
  onClose: () => void;
  onNavigate: (idx: number) => void;
  onOpenCart: () => void;
  onOpenConcierge: () => void;
}

const MENU_ITEMS = [
  { idx: 0, num: '٠١', title: 'التعتيق', subtitle: 'مُعتّق في العتمة والسكون' },
  { idx: 1, num: '٠٢', title: 'الانفصال', subtitle: 'يُشقّ القرص في ذروة نضجه' },
  { idx: 2, num: '٠٣', title: 'اللوح', subtitle: 'ثلاثة أعمار وشمع عسل بري' },
  { idx: 3, num: '٠٤', title: 'المتجر', subtitle: 'مقتنيات القبو بالأسعار المصرية' },
];

export function MenuOverlay({
  open,
  currentSection,
  cartCount,
  onClose,
  onNavigate,
  onOpenCart,
  onOpenConcierge,
}: MenuOverlayProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      dir="rtl"
      role="dialog"
      aria-modal="true"
      aria-label="القائمة الرئيسية"
      className="fixed inset-0 z-50 flex flex-col justify-between bg-[#0b0803]/96 p-6 text-[#f3ede0] backdrop-blur-md md:p-12"
    >
      <div className="mx-auto flex w-full max-w-5xl items-center justify-between">
        <span className="font-ruqaa text-3xl font-bold text-[#c2a670]">كهف أوستارا</span>
        <button
          type="button"
          onClick={onClose}
          aria-label="إغلاق القائمة"
          className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[#c2a670]/40 bg-transparent text-[#f3ede0] transition-colors hover:border-[#c2a670] hover:text-[#c2a670] cursor-pointer"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      <nav aria-label="فصول المعرض" className="mx-auto my-auto w-full max-w-5xl py-8">
        <ul className="m-0 list-none divide-y divide-[#c2a670]/15 p-0">
          {MENU_ITEMS.map((item) => {
            const active = currentSection === item.idx;
            return (
              <li key={item.idx}>
                <button
                  type="button"
                  onClick={() => {
                    onNavigate(item.idx);
                    onClose();
                  }}
                  className="group flex w-full items-baseline justify-between gap-4 bg-transparent border-0 py-5 text-right transition-colors cursor-pointer"
                >
                  <div className="flex items-baseline gap-5">
                    <span className="text-sm font-medium text-[#c2a670]">{item.num}</span>
                    <span
                      className={`font-ruqaa text-3xl font-bold transition-colors md:text-5xl ${
                        active
                          ? 'text-[#c2a670]'
                          : 'text-[#f3ede0] group-hover:text-[#c2a670]'
                      }`}
                    >
                      {item.title}
                    </span>
                  </div>
                  <span className="hidden text-sm text-[#efe8d8]/55 sm:inline">
                    {item.subtitle}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-4 border-t border-[#c2a670]/15 pt-6 text-sm">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenCart();
            }}
            className="inline-flex items-center gap-2 rounded-full border border-[#c2a670] bg-[#c2a670] px-5 py-2.5 text-sm font-bold text-[#0b0803] cursor-pointer"
          >
            <ShoppingBag className="h-4 w-4" aria-hidden="true" />
            <span>سلة المشتريات ({cartCount.toLocaleString('ar-EG')})</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenConcierge();
            }}
            className="inline-flex items-center gap-2 rounded-full border border-[#c2a670]/45 bg-transparent px-5 py-2.5 text-sm text-[#f3ede0] hover:border-[#c2a670] hover:text-[#c2a670] cursor-pointer"
          >
            <MessageCircle className="h-4 w-4" aria-hidden="true" />
            <span>مستشار التعتيق</span>
          </button>
        </div>

        <span className="text-xs text-[#efe8d8]/50">
          توصيل مبرّد في مصر · الدفع بالجنيه المصري
        </span>
      </div>
    </div>
  );
}

interface ConciergeModalProps {
  open: boolean;
  onClose: () => void;
  onGoToShop: () => void;
}

const CONCIERGE_TOPICS = [
  {
    q: 'كيف أحفظ الجبن المعتّق في المنزل؟',
    a: 'يُحفظ داخل ورق التعتيق الشمعي المرفق مع الطلب في الدرج السفلي للثلاجة (٦–٨° مئوية)، ويُخرج قبل التقديم بـ ٤٠ دقيقة لتستعيد البلّورات عبيرها الكامل.',
  },
  {
    q: 'ما أفضل اختيار لمناسبة خاصة أو هدية فاخرة؟',
    a: 'نوصي بـ «خزينة القبو الملكية» من خشب الجوز مع السكين النحاسي وعسل الغابة (٢٬٩٥٠ ج.م)، أو «لوح أوستارا الثلاثي» لمائدة الضيوف.',
  },
  {
    q: 'ما هي وسائل الدفع المتاحة داخل مصر؟',
    a: 'ندعم الدفع الكامل بالجنيه المصري عبر إنستا باي، بطاقات ميزة وفيزا وماستركارد، المحافظ الإلكترونية (فودافون كاش وأخواتها)، فوري باي، فاليو ٠٪ فوائد، والدفع عند الاستلام.',
  },
];

export function ConciergeModal({ open, onClose, onGoToShop }: ConciergeModalProps) {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [phoneInput, setPhoneInput] = useState('');
  const [noteInput, setNoteInput] = useState('');
  const [sent, setSent] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmitInquiry = (e: React.FormEvent) => {
    e.preventDefault();
    if (phoneInput.trim().length < 8) return;
    setSent(true);
  };

  return (
    <div
      dir="rtl"
      role="dialog"
      aria-modal="true"
      aria-label="مستشار التعتيق — كهف أوستارا"
      className="fixed inset-0 z-50 flex items-end justify-start bg-black/70 p-4 backdrop-blur-sm sm:items-center sm:justify-center"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg overflow-hidden rounded-2xl border border-[#c2a670]/30 bg-[#120e07] text-[#f3ede0] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#c2a670]/18 px-6 py-4">
          <div>
            <h2 className="font-ruqaa text-2xl font-bold text-[#c2a670]">
              مستشار القبو والتعتيق
            </h2>
            <p className="mt-0.5 text-xs text-[#efe8d8]/65">
              إرشادات التذوّق وحجز ألواح المناسبات الخاصة
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق نافذة المستشار"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#c2a670]/30 bg-transparent text-[#f3ede0] hover:border-[#c2a670] hover:text-[#c2a670] cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-5 p-6">
          {/* Interactive Affineur FAQ Selector */}
          <div className="space-y-2">
            {CONCIERGE_TOPICS.map((topic, i) => (
              <button
                key={topic.q}
                type="button"
                onClick={() => setSelectedIdx(i)}
                className={`w-full rounded-lg border px-4 py-2.5 text-right text-sm transition-colors cursor-pointer ${
                  selectedIdx === i
                    ? 'border-[#c2a670] bg-[#1d160b] text-[#f3ede0]'
                    : 'border-[#c2a670]/15 bg-[#161109] text-[#efe8d8]/75 hover:border-[#c2a670]/40'
                }`}
              >
                {topic.q}
              </button>
            ))}
          </div>

          <div className="rounded-xl border border-[#c2a670]/20 bg-[#0d0a04] p-4 text-sm leading-relaxed text-[#efe8d8]/90">
            {CONCIERGE_TOPICS[selectedIdx].a}
          </div>

          {/* Direct Callback / Custom Tasting Board Request */}
          {sent ? (
            <div className="flex items-center gap-3 rounded-xl border border-[#c2a670]/35 bg-[#1b150a] p-4 text-sm text-[#f3ede0]">
              <CheckCircle2 className="h-5 w-5 shrink-0 text-[#c2a670]" aria-hidden="true" />
              <span>تم استلام طلبك — سيتواصل معك خبير التعتيق خلال ٣٠ دقيقة.</span>
            </div>
          ) : (
            <form onSubmit={handleSubmitInquiry} className="space-y-3 border-t border-[#c2a670]/15 pt-4">
              <div className="text-xs font-medium text-[#c2a670]">
                هل ترغب في تنسيق لوح مخصّص لمناسبتك؟ اترك رقمك للتواصل الفوري
              </div>
              <div className="flex gap-2">
                <input
                  type="tel"
                  dir="ltr"
                  required
                  value={phoneInput}
                  onChange={(e) => setPhoneInput(e.target.value)}
                  placeholder="010 1234 5678"
                  className="w-40 rounded-lg border border-[#c2a670]/25 bg-[#0d0a04] px-3 py-2 text-left text-sm text-[#f3ede0]"
                />
                <input
                  type="text"
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                  placeholder="عدد الضيوف أو نوع التفضيل..."
                  className="flex-1 rounded-lg border border-[#c2a670]/25 bg-[#0d0a04] px-3 py-2 text-sm text-[#f3ede0]"
                />
                <button
                  type="submit"
                  aria-label="إرسال الطلب"
                  className="inline-flex items-center justify-center rounded-lg border-0 bg-[#c2a670] px-3.5 text-[#0b0803] hover:bg-[#d6bc87] cursor-pointer"
                >
                  <Send className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </form>
          )}

          <button
            type="button"
            onClick={() => {
              onClose();
              onGoToShop();
            }}
            className="w-full rounded-lg border border-[#c2a670]/50 bg-transparent py-2.5 text-sm font-medium text-[#c2a670] transition-colors hover:bg-[#c2a670] hover:text-[#0b0803] cursor-pointer"
          >
            الانتقال إلى متجر كهف أوستارا
          </button>
        </div>
      </div>
    </div>
  );
}
