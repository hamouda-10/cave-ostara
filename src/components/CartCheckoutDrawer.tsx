import { useState, useEffect } from 'react';
import {
  X,
  Plus,
  Minus,
  Trash2,
  CreditCard,
  Smartphone,
  Banknote,
  Building2,
  Receipt,
  CalendarClock,
  CheckCircle2,
  Copy,
  Check,
  ArrowRight,
  Truck,
  ShieldCheck,
  ShoppingBag,
} from 'lucide-react';
import {
  CHILLED_SHIPPING_FEE_EGP,
  EGYPTIAN_PAYMENT_METHODS,
  EGYPT_GOVERNORATES,
  FREE_SHIPPING_THRESHOLD_EGP,
  PaymentMethodId,
  Product,
  ProductVariant,
  formatEGP,
} from '../data/products';
import { ProductVisualStage } from './ProductVisualStage';

export interface CartItem {
  key: string;
  product: Product;
  variant: ProductVariant;
  qty: number;
}

interface CartCheckoutDrawerProps {
  open: boolean;
  items: CartItem[];
  onClose: () => void;
  onUpdateQty: (key: string, delta: number) => void;
  onRemoveItem: (key: string) => void;
  onClearCart: () => void;
  onGoToShop: () => void;
}

type CheckoutStep = 'cart' | 'shipping' | 'payment' | 'confirmed';

interface ConfirmedOrder {
  orderId: string;
  totalEGP: number;
  subtotalEGP: number;
  discountEGP: number;
  shippingEGP: number;
  paymentMethod: PaymentMethodId;
  paymentLabel: string;
  fawryCode?: string;
  installmentSummary?: string;
  customerName: string;
  phone: string;
  governorate: string;
  address: string;
  deliverySlot: string;
  itemsSnapshot: CartItem[];
}

const PAYMENT_ICONS: Record<PaymentMethodId, typeof CreditCard> = {
  instapay: Building2,
  card: CreditCard,
  wallet: Smartphone,
  cod: Banknote,
  fawry: Receipt,
  valu: CalendarClock,
};

const WALLET_PROVIDERS = ['فودافون كاش', 'أورنج كاش', 'اتصالات كاش', 'WE Pay'];

export function CartCheckoutDrawer({
  open,
  items,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  onGoToShop,
}: CartCheckoutDrawerProps) {
  const [step, setStep] = useState<CheckoutStep>('cart');
  const [promoInput, setPromoInput] = useState('');
  const [promoApplied, setPromoApplied] = useState(false);
  const [promoError, setPromoError] = useState('');

  // Shipping form state
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [governorate, setGovernorate] = useState(EGYPT_GOVERNORATES[0]);
  const [address, setAddress] = useState('');
  const [deliverySlot, setDeliverySlot] = useState('مساءً (٥:٠٠ م — ٩:٠٠ م)');
  const [giftNote, setGiftNote] = useState('');
  const [formError, setFormError] = useState('');

  // Payment state
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodId>('instapay');
  const [instapayHandle, setInstapayHandle] = useState('');
  const [copiedIpa, setCopiedIpa] = useState(false);
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [walletProvider, setWalletProvider] = useState(WALLET_PROVIDERS[0]);
  const [walletPhone, setWalletPhone] = useState('');
  const [codType, setCodType] = useState<'cash' | 'pos'>('cash');
  const [valuMonths, setValuMonths] = useState<3 | 6 | 9>(6);
  const [paymentError, setPaymentError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [confirmedOrder, setConfirmedOrder] = useState<ConfirmedOrder | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (open && items.length === 0 && step !== 'confirmed') {
      setStep('cart');
    }
  }, [open, items.length, step]);

  if (!open) return null;

  const subtotal = items.reduce((sum, item) => sum + item.variant.priceEGP * item.qty, 0);
  const discount = promoApplied ? Math.round(subtotal * 0.1) : 0;
  const discountedSubtotal = Math.max(0, subtotal - discount);
  const shippingFee =
    items.length === 0 || discountedSubtotal >= FREE_SHIPPING_THRESHOLD_EGP
      ? 0
      : CHILLED_SHIPPING_FEE_EGP;
  const grandTotal = discountedSubtotal + shippingFee;
  const remainingForFreeShipping = Math.max(0, FREE_SHIPPING_THRESHOLD_EGP - discountedSubtotal);

  const handleApplyPromo = () => {
    const code = promoInput.trim().toUpperCase();
    if (code === 'OSTARA10' || code === 'أوستارا١٠') {
      setPromoApplied(true);
      setPromoError('');
    } else {
      setPromoApplied(false);
      setPromoError('الكود غير صحيح — جرّب كود الضيافة OSTARA10 لخصم ١٠٪');
    }
  };

  const handleContinueToPayment = () => {
    const cleanPhone = phone.replace(/\s+/g, '');
    if (customerName.trim().length < 3) {
      setFormError('يرجى إدخال الاسم الكامل لتأكيد التوصيل.');
      return;
    }
    if (!/^(\+?2)?01[0125][0-9]{8}$/.test(cleanPhone)) {
      setFormError('يرجى إدخال رقم موبايل مصري صحيح (مثال: 01012345678).');
      return;
    }
    if (address.trim().length < 8) {
      setFormError('يرجى كتابة العنوان التفصيلي لتسليم الشحنة المبرّدة.');
      return;
    }
    setFormError('');
    setStep('payment');
  };

  const handleCopyIpa = () => {
    navigator.clipboard?.writeText('caveostara@instapay').catch(() => {});
    setCopiedIpa(true);
    window.setTimeout(() => setCopiedIpa(false), 1800);
  };

  const handleCompleteOrder = () => {
    setPaymentError('');

    if (paymentMethod === 'instapay' && instapayHandle.trim().length < 3) {
      setPaymentError('يرجى إدخال عنوان إنستا باي الخاص بك أو رقم العملية المرجعي.');
      return;
    }
    if (paymentMethod === 'card') {
      const digits = cardNumber.replace(/\D/g, '');
      if (digits.length < 16) {
        setPaymentError('يرجى إدخال رقم بطاقة بنكية أو ميزة مكون من ١٦ رقماً.');
        return;
      }
      if (!/^\d{2}\/\d{2}$/.test(cardExpiry.trim()) || cardCvv.trim().length < 3) {
        setPaymentError('يرجى التحقق من تاريخ الانتهاء (MM/YY) ورمز الأمان CVV.');
        return;
      }
    }
    if (paymentMethod === 'wallet') {
      const cleanW = walletPhone.replace(/\s+/g, '');
      if (!/^01[0125][0-9]{8}$/.test(cleanW)) {
        setPaymentError('يرجى إدخال رقم المحفظة الإلكترونية المصرية (١١ رقماً).');
        return;
      }
    }
    if (paymentMethod === 'valu' && grandTotal < 1500) {
      setPaymentError('التقسيط متاح للطلبات التي تزيد عن ١٬٥٠٠ ج.م. يرجى اختيار وسيلة دفع أخرى.');
      return;
    }

    setSubmitting(true);
    window.setTimeout(() => {
      const orderNum = `OST-${Math.floor(10000 + Math.random() * 89999)}`;
      const methodObj = EGYPTIAN_PAYMENT_METHODS.find((m) => m.id === paymentMethod);
      const fawryRef =
        paymentMethod === 'fawry'
          ? `${Math.floor(700 + Math.random() * 299)} ${Math.floor(100 + Math.random() * 899)} ${Math.floor(100 + Math.random() * 899)}`
          : undefined;
      const installmentText =
        paymentMethod === 'valu'
          ? `${valuMonths.toLocaleString('ar-EG')} أقساط شهرية × ${formatEGP(Math.ceil(grandTotal / valuMonths))} (٠٪ فوائد)`
          : undefined;

      setConfirmedOrder({
        orderId: orderNum,
        totalEGP: grandTotal,
        subtotalEGP: subtotal,
        discountEGP: discount,
        shippingEGP: shippingFee,
        paymentMethod,
        paymentLabel:
          paymentMethod === 'cod'
            ? codType === 'pos'
              ? 'الدفع عند الاستلام (بطاقة POS)'
              : 'الدفع نقداً عند الاستلام'
            : paymentMethod === 'wallet'
              ? `${walletProvider} (${walletPhone})`
              : methodObj?.title || 'الدفع المحلي',
        fawryCode: fawryRef,
        installmentSummary: installmentText,
        customerName: customerName.trim(),
        phone: phone.trim(),
        governorate,
        address: address.trim(),
        deliverySlot,
        itemsSnapshot: [...items],
      });
      setSubmitting(false);
      onClearCart();
      setStep('confirmed');
    }, 550);
  };

  const formatCardInput = (val: string) => {
    const digits = val.replace(/\D/g, '').slice(0, 16);
    return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
  };

  const formatExpiryInput = (val: string) => {
    const digits = val.replace(/\D/g, '').slice(0, 4);
    if (digits.length > 2) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
    return digits;
  };

  const handleCloseDrawer = () => {
    if (step === 'confirmed') {
      setStep('cart');
      setConfirmedOrder(null);
    }
    onClose();
  };

  return (
    <div
      dir="rtl"
      role="dialog"
      aria-modal="true"
      aria-label="سلة المشتريات وإتمام الطلب"
      className="fixed inset-0 z-50 flex justify-end bg-black/75 backdrop-blur-sm"
      onClick={handleCloseDrawer}
    >
      <div
        className="flex h-full w-full max-w-xl flex-col border-r border-[#c2a670]/25 bg-[#110d06] text-[#f3ede0] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drawer Header */}
        <div className="flex items-center justify-between border-b border-[#c2a670]/18 px-6 py-5">
          <div className="flex items-center gap-3">
            {(step === 'shipping' || step === 'payment') && (
              <button
                type="button"
                onClick={() => setStep(step === 'payment' ? 'shipping' : 'cart')}
                aria-label="الخطوة السابقة"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#c2a670]/25 bg-transparent text-[#f3ede0] hover:border-[#c2a670] hover:text-[#c2a670] cursor-pointer"
              >
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
            <div>
              <h2 className="font-ruqaa text-2xl font-bold text-[#f3ede0]">
                {step === 'cart' && 'سلة القبو'}
                {step === 'shipping' && 'بيانات التوصيل المبرّد'}
                {step === 'payment' && 'خيارات الدفع بالجنيه المصري'}
                {step === 'confirmed' && 'تم تأكيد طلبك بنجاح'}
              </h2>
              {step !== 'confirmed' && items.length > 0 && (
                <div className="mt-0.5 text-xs text-[#c2a670]/85">
                  {step === 'cart' && 'الخطوة ١ من ٣ · مراجعة المختارات'}
                  {step === 'shipping' && 'الخطوة ٢ من ٣ · العنوان وموعد التوصيل'}
                  {step === 'payment' && 'الخطوة ٣ من ٣ · إتمام الدفع الآمن'}
                </div>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={handleCloseDrawer}
            aria-label="إغلاق السلة"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#c2a670]/25 bg-transparent text-[#f3ede0] transition-colors hover:border-[#c2a670] hover:text-[#c2a670] cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Drawer Scrollable Body */}
        <div className="ostara-scroll flex-1 overflow-y-auto px-6 py-6">
          {/* STEP 1: CART */}
          {step === 'cart' && (
            <>
              {items.length === 0 ? (
                <div className="flex h-full min-h-[340px] flex-col items-center justify-center text-center">
                  <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full border border-[#c2a670]/30 bg-[#19130a] text-[#c2a670]">
                    <ShoppingBag className="h-7 w-7" aria-hidden="true" />
                  </div>
                  <h3 className="font-ruqaa text-2xl font-bold text-[#f3ede0]">
                    سلّتك فارغة حالياً
                  </h3>
                  <p className="mt-2 max-w-xs text-sm leading-relaxed text-[#efe8d8]/65">
                    استكشف أجبان كهف أوستارا المعتّقة وألواح التذوق المرفقة بشمع العسل البري.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onGoToShop();
                    }}
                    className="mt-6 rounded-lg border-0 bg-[#c2a670] px-6 py-3 text-sm font-bold text-[#0b0803] transition-colors hover:bg-[#d5bb87] cursor-pointer"
                  >
                    تصفّح مقتنيات المتجر
                  </button>
                </div>
              ) : (
                <div className="space-y-6">
                  {/* Free refrigerated shipping progress */}
                  <div className="rounded-xl border border-[#c2a670]/20 bg-[#171209] p-4">
                    <div className="flex items-center justify-between text-xs text-[#efe8d8]/85">
                      <span className="inline-flex items-center gap-2">
                        <Truck className="h-4 w-4 text-[#c2a670]" aria-hidden="true" />
                        {remainingForFreeShipping === 0
                          ? 'مبروك! حصلت على توصيل مبرّد مجاني داخل مصر.'
                          : `أضف بقيمة ${formatEGP(remainingForFreeShipping)} للحصول على توصيل مبرّد مجاني`}
                      </span>
                    </div>
                    <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[#2a2114]">
                      <div
                        className="h-full rounded-full bg-[#c2a670] transition-all duration-300"
                        style={{
                          width: `${Math.min(100, (discountedSubtotal / FREE_SHIPPING_THRESHOLD_EGP) * 100)}%`,
                        }}
                      />
                    </div>
                  </div>

                  {/* Cart Items */}
                  <div className="divide-y divide-[#c2a670]/15">
                    {items.map((item) => (
                      <div key={item.key} className="flex gap-4 py-4 first:pt-0">
                        <ProductVisualStage
                          visual={item.product.visual}
                          alt={item.product.name}
                          className="h-20 w-24 shrink-0 rounded-lg border border-[#c2a670]/15"
                        />
                        <div className="flex flex-1 flex-col justify-between">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <h3 className="font-ruqaa text-lg font-bold leading-snug text-[#f3ede0]">
                                {item.product.name}
                              </h3>
                              <div className="mt-0.5 text-xs text-[#efe8d8]/60">
                                {item.variant.label} · {item.variant.weight}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => onRemoveItem(item.key)}
                              aria-label={`حذف ${item.product.name}`}
                              className="bg-transparent border-0 p-1 text-[#efe8d8]/45 transition-colors hover:text-red-400 cursor-pointer"
                            >
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </div>

                          <div className="mt-3 flex items-center justify-between">
                            <div className="flex items-center rounded-md border border-[#c2a670]/25 bg-[#18130a]">
                              <button
                                type="button"
                                onClick={() => onUpdateQty(item.key, -1)}
                                aria-label="تقليل الكمية"
                                className="flex h-8 w-8 items-center justify-center bg-transparent border-0 text-[#f3ede0] hover:text-[#c2a670] cursor-pointer"
                              >
                                <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                              <span className="tabular-nums w-7 text-center text-xs font-bold">
                                {item.qty.toLocaleString('ar-EG')}
                              </span>
                              <button
                                type="button"
                                onClick={() => onUpdateQty(item.key, 1)}
                                aria-label="زيادة الكمية"
                                className="flex h-8 w-8 items-center justify-center bg-transparent border-0 text-[#f3ede0] hover:text-[#c2a670] cursor-pointer"
                              >
                                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                            </div>

                            <span className="tabular-nums text-base font-bold text-[#c2a670]">
                              {formatEGP(item.variant.priceEGP * item.qty)}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Promo Code */}
                  <div className="rounded-xl border border-[#c2a670]/18 bg-[#161109] p-4">
                    <label htmlFor="promo-code" className="block text-xs text-[#efe8d8]/75">
                      كود الضيافة أو الخصم (جرّب <span className="font-bold text-[#c2a670]">OSTARA10</span> لخصم ١٠٪)
                    </label>
                    <div className="mt-2 flex gap-2">
                      <input
                        id="promo-code"
                        type="text"
                        value={promoInput}
                        onChange={(e) => setPromoInput(e.target.value)}
                        placeholder="أدخل الكود هنا..."
                        className="flex-1 rounded-lg border border-[#c2a670]/25 bg-[#0e0b05] px-3 py-2 text-sm text-[#f3ede0] placeholder:text-[#efe8d8]/35"
                      />
                      <button
                        type="button"
                        onClick={handleApplyPromo}
                        className="rounded-lg border border-[#c2a670]/60 bg-transparent px-4 py-2 text-sm font-medium text-[#c2a670] transition-colors hover:bg-[#c2a670] hover:text-[#0b0803] cursor-pointer"
                      >
                        تطبيق
                      </button>
                    </div>
                    {promoApplied && (
                      <p className="mt-2 text-xs text-emerald-400">
                        تم تطبيق خصم الضيافة ١٠٪ (−{formatEGP(discount)})
                      </p>
                    )}
                    {promoError && <p className="mt-2 text-xs text-amber-300">{promoError}</p>}
                  </div>
                </div>
              )}
            </>
          )}

          {/* STEP 2: SHIPPING */}
          {step === 'shipping' && (
            <div className="space-y-4">
              <div>
                <label htmlFor="ship-name" className="mb-1.5 block text-xs text-[#efe8d8]/80">
                  الاسم الكامل *
                </label>
                <input
                  id="ship-name"
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="مثال: كريم المنصوري"
                  className="w-full rounded-lg border border-[#c2a670]/25 bg-[#18130a] px-3.5 py-2.5 text-sm text-[#f3ede0] placeholder:text-[#efe8d8]/35"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="ship-phone" className="mb-1.5 block text-xs text-[#efe8d8]/80">
                    رقم الموبايل المصري *
                  </label>
                  <input
                    id="ship-phone"
                    type="tel"
                    dir="ltr"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="010 1234 5678"
                    className="w-full rounded-lg border border-[#c2a670]/25 bg-[#18130a] px-3.5 py-2.5 text-left text-sm text-[#f3ede0] placeholder:text-[#efe8d8]/35"
                  />
                </div>

                <div>
                  <label htmlFor="ship-gov" className="mb-1.5 block text-xs text-[#efe8d8]/80">
                    المحافظة / المنطقة *
                  </label>
                  <select
                    id="ship-gov"
                    value={governorate}
                    onChange={(e) => setGovernorate(e.target.value)}
                    className="w-full rounded-lg border border-[#c2a670]/25 bg-[#18130a] px-3 py-2.5 text-sm text-[#f3ede0]"
                  >
                    {EGYPT_GOVERNORATES.map((g) => (
                      <option key={g} value={g} className="bg-[#120e07]">
                        {g}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="ship-address" className="mb-1.5 block text-xs text-[#efe8d8]/80">
                  العنوان التفصيلي (الشارع، رقم العقار، الشقة) *
                </label>
                <textarea
                  id="ship-address"
                  rows={2}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="اكتب العنوان بالتفصيل لضمان وصول الشحنة المبرّدة بسلاسة..."
                  className="w-full rounded-lg border border-[#c2a670]/25 bg-[#18130a] px-3.5 py-2.5 text-sm text-[#f3ede0] placeholder:text-[#efe8d8]/35"
                />
              </div>

              <div>
                <span className="mb-1.5 block text-xs text-[#efe8d8]/80">
                  فترة التوصيل المبرّد المفضّلة
                </span>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {['صباحاً (١١:٠٠ ص — ٣:٠٠ م)', 'مساءً (٥:٠٠ م — ٩:٠٠ م)'].map((slot) => (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => setDeliverySlot(slot)}
                      className={`rounded-lg border px-3.5 py-2.5 text-xs font-medium transition-colors cursor-pointer ${
                        deliverySlot === slot
                          ? 'border-[#c2a670] bg-[#c2a670]/15 text-[#f3ede0]'
                          : 'border-[#c2a670]/20 bg-[#18130a] text-[#efe8d8]/70 hover:border-[#c2a670]/45'
                      }`}
                    >
                      {slot}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="ship-gift" className="mb-1.5 block text-xs text-[#efe8d8]/80">
                  رسالة إهداء أو ملاحظة للقبو (اختياري)
                </label>
                <input
                  id="ship-gift"
                  type="text"
                  value={giftNote}
                  onChange={(e) => setGiftNote(e.target.value)}
                  placeholder="مثال: بطاقة إهداء مكتوبة بخط اليد..."
                  className="w-full rounded-lg border border-[#c2a670]/25 bg-[#18130a] px-3.5 py-2.5 text-sm text-[#f3ede0] placeholder:text-[#efe8d8]/35"
                />
              </div>

              {formError && (
                <div className="rounded-lg border border-red-400/35 bg-red-950/35 px-3.5 py-2.5 text-xs text-red-200">
                  {formError}
                </div>
              )}
            </div>
          )}

          {/* STEP 3: EGYPTIAN PAYMENT OPTIONS */}
          {step === 'payment' && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-xs text-[#c2a670]">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                <span>جميع المعاملات مشفّرة بالكامل ومُقوّمة بالجنيه المصري (EGP)</span>
              </div>

              <div className="space-y-2.5">
                {EGYPTIAN_PAYMENT_METHODS.map((method) => {
                  const Icon = PAYMENT_ICONS[method.id];
                  const selected = paymentMethod === method.id;
                  const disabledValu =
                    method.id === 'valu' && grandTotal < (method.minOrderEGP || 1500);

                  return (
                    <div
                      key={method.id}
                      className={`rounded-xl border transition-colors ${
                        selected
                          ? 'border-[#c2a670] bg-[#1b150b]'
                          : 'border-[#c2a670]/18 bg-[#151008]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setPaymentMethod(method.id);
                          setPaymentError('');
                        }}
                        className="flex w-full items-start gap-3.5 bg-transparent border-0 p-4 text-right cursor-pointer"
                      >
                        <div
                          className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                            selected
                              ? 'bg-[#c2a670] text-[#0b0803]'
                              : 'bg-[#231b0e] text-[#c2a670]'
                          }`}
                        >
                          <Icon className="h-4 w-4" aria-hidden="true" />
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-bold text-[#f3ede0]">
                              {method.title}
                            </span>
                            <span className="text-xs text-[#c2a670]">{method.badge}</span>
                          </div>
                          <p className="mt-1 text-xs leading-relaxed text-[#efe8d8]/65">
                            {method.subtitle}
                          </p>
                          {disabledValu && (
                            <p className="mt-1 text-xs text-amber-300/85">
                              الحد الأدنى للتقسيط ١٬٥٠٠ ج.م
                            </p>
                          )}
                        </div>
                      </button>

                      {/* Method-Specific Details Panel */}
                      {selected && (
                        <div className="border-t border-[#c2a670]/15 px-4 pt-3 pb-4">
                          {method.id === 'instapay' && (
                            <div className="space-y-3 text-xs">
                              <div className="flex items-center justify-between rounded-lg border border-[#c2a670]/25 bg-[#0e0b05] px-3.5 py-2.5">
                                <div>
                                  <div className="text-[#efe8d8]/60">عنوان الدفع (IPA)</div>
                                  <div dir="ltr" className="mt-0.5 font-mono text-sm font-bold text-[#c2a670]">
                                    caveostara@instapay
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  onClick={handleCopyIpa}
                                  className="inline-flex items-center gap-1.5 rounded-md border border-[#c2a670]/40 bg-transparent px-3 py-1.5 text-xs text-[#f3ede0] hover:border-[#c2a670] cursor-pointer"
                                >
                                  {copiedIpa ? (
                                    <>
                                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                                      <span>نُسخ</span>
                                    </>
                                  ) : (
                                    <>
                                      <Copy className="h-3.5 w-3.5" />
                                      <span>نسخ العنوان</span>
                                    </>
                                  )}
                                </button>
                              </div>
                              <div>
                                <label htmlFor="ipa-ref" className="mb-1 block text-[#efe8d8]/80">
                                  عنوان إنستا باي المُرسل أو رقم العملية المرجعي
                                </label>
                                <input
                                  id="ipa-ref"
                                  type="text"
                                  dir="ltr"
                                  value={instapayHandle}
                                  onChange={(e) => setInstapayHandle(e.target.value)}
                                  placeholder="yourname@instapay"
                                  className="w-full rounded-lg border border-[#c2a670]/25 bg-[#0e0b05] px-3 py-2 text-left text-sm text-[#f3ede0]"
                                />
                              </div>
                            </div>
                          )}

                          {method.id === 'card' && (
                            <div className="space-y-3 text-xs">
                              <div>
                                <label htmlFor="card-num" className="mb-1 block text-[#efe8d8]/80">
                                  رقم البطاقة (Visa / Mastercard / ميزة)
                                </label>
                                <input
                                  id="card-num"
                                  type="text"
                                  dir="ltr"
                                  inputMode="numeric"
                                  value={cardNumber}
                                  onChange={(e) => setCardNumber(formatCardInput(e.target.value))}
                                  placeholder="5078 0300 1234 5678"
                                  className="w-full rounded-lg border border-[#c2a670]/25 bg-[#0e0b05] px-3 py-2 text-left font-mono text-sm text-[#f3ede0]"
                                />
                              </div>
                              <div className="grid grid-cols-2 gap-3">
                                <div>
                                  <label htmlFor="card-exp" className="mb-1 block text-[#efe8d8]/80">
                                    تاريخ الانتهاء
                                  </label>
                                  <input
                                    id="card-exp"
                                    type="text"
                                    dir="ltr"
                                    inputMode="numeric"
                                    value={cardExpiry}
                                    onChange={(e) => setCardExpiry(formatExpiryInput(e.target.value))}
                                    placeholder="08/29"
                                    className="w-full rounded-lg border border-[#c2a670]/25 bg-[#0e0b05] px-3 py-2 text-left font-mono text-sm text-[#f3ede0]"
                                  />
                                </div>
                                <div>
                                  <label htmlFor="card-cvv" className="mb-1 block text-[#efe8d8]/80">
                                    رمز الأمان CVV
                                  </label>
                                  <input
                                    id="card-cvv"
                                    type="password"
                                    dir="ltr"
                                    inputMode="numeric"
                                    maxLength={4}
                                    value={cardCvv}
                                    onChange={(e) =>
                                      setCardCvv(e.target.value.replace(/\D/g, '').slice(0, 4))
                                    }
                                    placeholder="•••"
                                    className="w-full rounded-lg border border-[#c2a670]/25 bg-[#0e0b05] px-3 py-2 text-left font-mono text-sm text-[#f3ede0]"
                                  />
                                </div>
                              </div>
                            </div>
                          )}

                          {method.id === 'wallet' && (
                            <div className="space-y-3 text-xs">
                              <div className="grid grid-cols-2 gap-2">
                                {WALLET_PROVIDERS.map((prov) => (
                                  <button
                                    key={prov}
                                    type="button"
                                    onClick={() => setWalletProvider(prov)}
                                    className={`rounded-lg border px-3 py-2 text-xs font-medium cursor-pointer ${
                                      walletProvider === prov
                                        ? 'border-[#c2a670] bg-[#c2a670]/20 text-[#f3ede0]'
                                        : 'border-[#c2a670]/20 bg-[#0e0b05] text-[#efe8d8]/70'
                                    }`}
                                  >
                                    {prov}
                                  </button>
                                ))}
                              </div>
                              <div>
                                <label htmlFor="wallet-num" className="mb-1 block text-[#efe8d8]/80">
                                  رقم المحفظة الإلكترونية
                                </label>
                                <input
                                  id="wallet-num"
                                  type="tel"
                                  dir="ltr"
                                  value={walletPhone}
                                  onChange={(e) =>
                                    setWalletPhone(e.target.value.replace(/\D/g, '').slice(0, 11))
                                  }
                                  placeholder="01012345678"
                                  className="w-full rounded-lg border border-[#c2a670]/25 bg-[#0e0b05] px-3 py-2 text-left font-mono text-sm text-[#f3ede0]"
                                />
                              </div>
                            </div>
                          )}

                          {method.id === 'cod' && (
                            <div className="grid grid-cols-2 gap-2 text-xs">
                              <button
                                type="button"
                                onClick={() => setCodType('cash')}
                                className={`rounded-lg border px-3 py-2.5 font-medium cursor-pointer ${
                                  codType === 'cash'
                                    ? 'border-[#c2a670] bg-[#c2a670]/20 text-[#f3ede0]'
                                    : 'border-[#c2a670]/20 bg-[#0e0b05] text-[#efe8d8]/70'
                                }`}
                              >
                                نقداً بالجنيه المصري
                              </button>
                              <button
                                type="button"
                                onClick={() => setCodType('pos')}
                                className={`rounded-lg border px-3 py-2.5 font-medium cursor-pointer ${
                                  codType === 'pos'
                                    ? 'border-[#c2a670] bg-[#c2a670]/20 text-[#f3ede0]'
                                    : 'border-[#c2a670]/20 bg-[#0e0b05] text-[#efe8d8]/70'
                                }`}
                              >
                                بطاقة POS عند الباب
                              </button>
                            </div>
                          )}

                          {method.id === 'fawry' && (
                            <p className="text-xs leading-relaxed text-[#efe8d8]/80">
                              سيتم إصدار كود دفع مرجعي فوري صالح لمدة ٢٤ ساعة فور تأكيد الطلب، يمكنك سداده من أي منفذ فوري أو عبر تطبيق myFawry بالجنيه المصري.
                            </p>
                          )}

                          {method.id === 'valu' && (
                            <div className="space-y-2.5 text-xs">
                              <div className="grid grid-cols-3 gap-2">
                                {([3, 6, 9] as const).map((months) => (
                                  <button
                                    key={months}
                                    type="button"
                                    disabled={disabledValu}
                                    onClick={() => setValuMonths(months)}
                                    className={`rounded-lg border p-2.5 text-center cursor-pointer disabled:opacity-40 ${
                                      valuMonths === months
                                        ? 'border-[#c2a670] bg-[#c2a670]/20 text-[#f3ede0]'
                                        : 'border-[#c2a670]/20 bg-[#0e0b05] text-[#efe8d8]/70'
                                    }`}
                                  >
                                    <div className="font-bold">
                                      {months.toLocaleString('ar-EG')} أشهر
                                    </div>
                                    <div className="tabular-nums mt-1 text-[#c2a670]">
                                      {formatEGP(Math.ceil(grandTotal / months))} / شهرياً
                                    </div>
                                  </button>
                                ))}
                              </div>
                              <p className="text-[#efe8d8]/65">
                                بدون فوائد (٠٪) عبر فاليو أو بطاقات CIB وNBE وQNB.
                              </p>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {paymentError && (
                <div className="rounded-lg border border-red-400/35 bg-red-950/35 px-3.5 py-2.5 text-xs text-red-200">
                  {paymentError}
                </div>
              )}
            </div>
          )}

          {/* STEP 4: ORDER CONFIRMED RECEIPT */}
          {step === 'confirmed' && confirmedOrder && (
            <div className="space-y-6 py-2">
              <div className="rounded-2xl border border-[#c2a670]/35 bg-[#171209] p-6 text-center">
                <CheckCircle2
                  className="mx-auto h-12 w-12 text-[#c2a670]"
                  aria-hidden="true"
                />
                <h3 className="font-ruqaa mt-3 text-3xl font-bold text-[#f3ede0]">
                  شكراً لاختيارك كهف أوستارا
                </h3>
                <p className="mt-2 text-sm text-[#efe8d8]/75">
                  تم استلام طلبك وجارٍ تجهيزه داخل عبوات التبريد الحافظة للنضج.
                </p>
                <div className="mt-4 inline-flex items-center gap-2 rounded-lg border border-[#c2a670]/30 bg-[#0e0b05] px-4 py-2 text-sm">
                  <span className="text-[#efe8d8]/65">رقم الطلب:</span>
                  <span dir="ltr" className="font-mono font-bold text-[#c2a670]">
                    #{confirmedOrder.orderId}
                  </span>
                </div>
              </div>

              {confirmedOrder.fawryCode && (
                <div className="rounded-xl border border-[#c2a670]/45 bg-[#1d160b] p-4 text-center">
                  <div className="text-xs text-[#efe8d8]/75">كود الدفع المرجعي — فوري باي</div>
                  <div
                    dir="ltr"
                    className="mt-1.5 font-mono text-2xl font-bold tracking-widest text-[#c2a670]"
                  >
                    {confirmedOrder.fawryCode}
                  </div>
                  <div className="mt-1 text-xs text-[#efe8d8]/60">
                    صالح لمدة ٢٤ ساعة في جميع منافذ فوري وتطبيق myFawry
                  </div>
                </div>
              )}

              <div className="space-y-3 rounded-xl border border-[#c2a670]/18 bg-[#151008] p-5 text-sm">
                <div className="flex justify-between">
                  <span className="text-[#efe8d8]/60">المستلم</span>
                  <span className="font-medium text-[#f3ede0]">{confirmedOrder.customerName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#efe8d8]/60">الهاتف</span>
                  <span dir="ltr" className="font-mono text-[#f3ede0]">
                    {confirmedOrder.phone}
                  </span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="shrink-0 text-[#efe8d8]/60">التوصيل</span>
                  <span className="text-left text-[#f3ede0]">
                    {confirmedOrder.governorate} · {confirmedOrder.deliverySlot}
                  </span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="shrink-0 text-[#efe8d8]/60">وسيلة الدفع</span>
                  <span className="text-left text-[#c2a670]">{confirmedOrder.paymentLabel}</span>
                </div>
                {confirmedOrder.installmentSummary && (
                  <div className="flex justify-between gap-4">
                    <span className="shrink-0 text-[#efe8d8]/60">خطة التقسيط</span>
                    <span className="tabular-nums text-left text-[#c2a670]">
                      {confirmedOrder.installmentSummary}
                    </span>
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-[#c2a670]/18 bg-[#151008] p-5">
                <div className="mb-3 text-xs font-medium text-[#c2a670]">ملخص الفاتورة</div>
                <div className="space-y-2 text-sm">
                  {confirmedOrder.itemsSnapshot.map((it) => (
                    <div key={it.key} className="flex justify-between text-[#efe8d8]/85">
                      <span>
                        {it.product.name} ({it.variant.weight}) × {it.qty.toLocaleString('ar-EG')}
                      </span>
                      <span className="tabular-nums">
                        {formatEGP(it.variant.priceEGP * it.qty)}
                      </span>
                    </div>
                  ))}
                  {confirmedOrder.discountEGP > 0 && (
                    <div className="flex justify-between text-emerald-400">
                      <span>خصم الضيافة (١٠٪)</span>
                      <span className="tabular-nums">−{formatEGP(confirmedOrder.discountEGP)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-[#efe8d8]/75">
                    <span>التوصيل المبرّد</span>
                    <span className="tabular-nums">
                      {confirmedOrder.shippingEGP === 0
                        ? 'مجاني'
                        : formatEGP(confirmedOrder.shippingEGP)}
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-[#c2a670]/20 pt-3 text-base font-bold text-[#c2a670]">
                    <span>الإجمالي المدفوع</span>
                    <span className="tabular-nums">{formatEGP(confirmedOrder.totalEGP)}</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Sticky Footer Totals & Primary CTA */}
        {step !== 'confirmed' && items.length > 0 && (
          <div className="border-t border-[#c2a670]/20 bg-[#0d0a04] px-6 py-5">
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-[#efe8d8]/75">
                <span>المجموع الفرعي</span>
                <span className="tabular-nums">{formatEGP(subtotal)}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-emerald-400">
                  <span>خصم OSTARA10 (١٠٪)</span>
                  <span className="tabular-nums">−{formatEGP(discount)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#efe8d8]/75">
                <span>التوصيل المبرّد</span>
                <span className="tabular-nums">
                  {shippingFee === 0 ? 'مجاني' : formatEGP(shippingFee)}
                </span>
              </div>
              <div className="flex justify-between border-t border-[#c2a670]/15 pt-2.5 text-lg font-bold text-[#f3ede0]">
                <span>الإجمالي</span>
                <span className="tabular-nums text-[#c2a670]">{formatEGP(grandTotal)}</span>
              </div>
            </div>

            <div className="mt-4">
              {step === 'cart' && (
                <button
                  type="button"
                  onClick={() => setStep('shipping')}
                  className="w-full rounded-lg border-0 bg-[#c2a670] py-3.5 text-sm font-bold text-[#0b0803] transition-colors hover:bg-[#d6bc87] cursor-pointer"
                >
                  متابعة لبيانات التوصيل — {formatEGP(grandTotal)}
                </button>
              )}
              {step === 'shipping' && (
                <button
                  type="button"
                  onClick={handleContinueToPayment}
                  className="w-full rounded-lg border-0 bg-[#c2a670] py-3.5 text-sm font-bold text-[#0b0803] transition-colors hover:bg-[#d6bc87] cursor-pointer"
                >
                  متابعة لاختيار وسيلة الدفع
                </button>
              )}
              {step === 'payment' && (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleCompleteOrder}
                  className="w-full rounded-lg border-0 bg-[#c2a670] py-3.5 text-sm font-bold text-[#0b0803] transition-colors hover:bg-[#d6bc87] disabled:opacity-60 cursor-pointer"
                >
                  {submitting
                    ? 'جارٍ تأكيد الطلب...'
                    : `تأكيد الطلب وإتمام الدفع — ${formatEGP(grandTotal)}`}
                </button>
              )}
            </div>
          </div>
        )}

        {step === 'confirmed' && (
          <div className="border-t border-[#c2a670]/20 bg-[#0d0a04] px-6 py-5">
            <button
              type="button"
              onClick={handleCloseDrawer}
              className="w-full rounded-lg border-0 bg-[#c2a670] py-3.5 text-sm font-bold text-[#0b0803] transition-colors hover:bg-[#d6bc87] cursor-pointer"
            >
              العودة إلى كهف أوستارا
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
