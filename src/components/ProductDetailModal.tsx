import { useState, useEffect } from 'react';
import { X, Plus, Minus, ShoppingBag, Thermometer, Clock, Sparkles } from 'lucide-react';
import { Product, ProductVariant, formatEGP } from '../data/products';
import { ProductVisualStage } from './ProductVisualStage';

interface ProductDetailModalProps {
  product: Product | null;
  onClose: () => void;
  onAddToCart: (product: Product, variant: ProductVariant, qty: number) => void;
}

export function ProductDetailModal({
  product,
  onClose,
  onAddToCart,
}: ProductDetailModalProps) {
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | null>(null);
  const [qty, setQty] = useState(1);

  useEffect(() => {
    if (product) {
      setSelectedVariant(product.variants[0]);
      setQty(1);
    }
  }, [product]);

  useEffect(() => {
    if (!product) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [product, onClose]);

  if (!product || !selectedVariant) return null;

  const totalPrice = selectedVariant.priceEGP * qty;

  return (
    <div
      dir="rtl"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdp-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm md:p-8"
      onClick={onClose}
    >
      <div
        className="ostara-scroll relative max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-[#c2a670]/25 bg-[#120e07] text-[#f3ede0] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="إغلاق تفاصيل المنتج"
          className="absolute top-4 left-4 z-10 inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#c2a670]/35 bg-[#0b0803]/85 text-[#f3ede0] transition-colors hover:border-[#c2a670] hover:text-[#c2a670] cursor-pointer"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>

        <div className="grid grid-cols-1 md:grid-cols-12">
          {/* Left/Top Gallery Stage */}
          <div className="md:col-span-6">
            <ProductVisualStage
              visual={product.visual}
              alt={product.name}
              className="aspect-[4/3] h-full w-full md:aspect-auto md:min-h-[460px]"
            />
          </div>

          {/* Right Contiguous Purchase Module */}
          <div className="flex flex-col p-6 md:col-span-6 md:p-8">
            <div className="text-xs font-medium text-[#c2a670]">
              {product.categoryLabel} · {product.aging}
            </div>

            <h2
              id="pdp-title"
              className="font-ruqaa mt-2 text-3xl font-bold leading-snug text-[#f3ede0]"
            >
              {product.name}
            </h2>

            <div className="tabular-nums mt-3 text-2xl font-bold text-[#c2a670]">
              {formatEGP(selectedVariant.priceEGP)}
              <span className="mr-2 text-sm font-normal text-[#efe8d8]/60">
                / {selectedVariant.weight}
              </span>
            </div>

            <p className="mt-4 text-sm leading-relaxed text-[#efe8d8]/80">
              {product.description}
            </p>

            {/* Tasting Specs */}
            <div className="mt-5 grid grid-cols-2 gap-3 border-y border-[#c2a670]/15 py-4 text-xs">
              <div className="flex items-start gap-2">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#c2a670]" aria-hidden="true" />
                <div>
                  <div className="text-[#efe8d8]/55">التعتيق</div>
                  <div className="mt-0.5 text-[#f3ede0]">{product.aging}</div>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <Thermometer className="mt-0.5 h-4 w-4 shrink-0 text-[#c2a670]" aria-hidden="true" />
                <div>
                  <div className="text-[#efe8d8]/55">حرارة التقديم المثالية</div>
                  <div className="mt-0.5 text-[#f3ede0]">{product.servingTemp}</div>
                </div>
              </div>
              <div className="col-span-2 flex items-start gap-2 pt-1">
                <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#c2a670]" aria-hidden="true" />
                <div>
                  <div className="text-[#efe8d8]/55">إيحاءات التذوّق</div>
                  <div className="mt-0.5 text-[#f3ede0]">
                    {product.tastingNotes.join(' · ')}
                  </div>
                </div>
              </div>
            </div>

            {/* Weight / Size Variants */}
            <div className="mt-5">
              <div className="mb-2.5 text-xs font-medium text-[#efe8d8]/75">
                اختر الوزن أو الحجم
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {product.variants.map((variant) => {
                  const active = variant.id === selectedVariant.id;
                  return (
                    <button
                      key={variant.id}
                      type="button"
                      onClick={() => setSelectedVariant(variant)}
                      className={`flex items-center justify-between rounded-lg border px-3.5 py-2.5 text-right text-sm transition-colors cursor-pointer ${
                        active
                          ? 'border-[#c2a670] bg-[#c2a670]/15 text-[#f3ede0]'
                          : 'border-[#c2a670]/20 bg-[#18130a] text-[#efe8d8]/75 hover:border-[#c2a670]/45'
                      }`}
                    >
                      <div>
                        <div className="font-medium">{variant.label}</div>
                        <div className="text-xs opacity-65">{variant.weight}</div>
                      </div>
                      <span className="tabular-nums font-bold text-[#c2a670]">
                        {formatEGP(variant.priceEGP)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Quantity & Buy CTA */}
            <div className="mt-6 flex items-center gap-3 pt-2">
              <div className="flex h-12 items-center rounded-lg border border-[#c2a670]/30 bg-[#18130a]">
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  aria-label="تقليل الكمية"
                  className="flex h-full w-10 items-center justify-center bg-transparent border-0 text-[#f3ede0] hover:text-[#c2a670] cursor-pointer"
                >
                  <Minus className="h-4 w-4" aria-hidden="true" />
                </button>
                <span className="tabular-nums w-8 text-center text-sm font-bold">
                  {qty.toLocaleString('ar-EG')}
                </span>
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.min(10, q + 1))}
                  aria-label="زيادة الكمية"
                  className="flex h-full w-10 items-center justify-center bg-transparent border-0 text-[#f3ede0] hover:text-[#c2a670] cursor-pointer"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  onAddToCart(product, selectedVariant, qty);
                  onClose();
                }}
                className="flex h-12 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-lg border-0 bg-[#c2a670] px-5 text-sm font-bold text-[#0b0803] transition-colors hover:bg-[#d6bc87] cursor-pointer"
              >
                <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                <span>أضف للسلة — {formatEGP(totalPrice)}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
