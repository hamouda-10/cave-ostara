import { useState, RefObject } from 'react';
import { ArrowUp, ShoppingBag, Plus, Check, Eye } from 'lucide-react';
import {
  CATEGORIES,
  FREE_SHIPPING_THRESHOLD_EGP,
  PRODUCTS,
  Product,
  ProductCategory,
  ProductVariant,
  formatEGP,
} from '../data/products';
import { ProductVisualStage } from './ProductVisualStage';

interface ShopSectionProps {
  scrollRef: RefObject<HTMLDivElement | null>;
  cartCount: number;
  cartSubtotal: number;
  onAddToCart: (product: Product, variant: ProductVariant, qty?: number) => void;
  onSelectProduct: (product: Product) => void;
  onOpenCart: () => void;
  onNavigateSection: (idx: number) => void;
}

export function ShopSection({
  scrollRef,
  cartCount,
  cartSubtotal,
  onAddToCart,
  onSelectProduct,
  onOpenCart,
  onNavigateSection,
}: ShopSectionProps) {
  const [activeCategory, setActiveCategory] = useState<ProductCategory>('all');
  const [justAddedId, setJustAddedId] = useState<string | null>(null);

  const filteredProducts =
    activeCategory === 'all'
      ? PRODUCTS
      : PRODUCTS.filter((item) => item.category === activeCategory);

  const handleQuickAdd = (product: Product) => {
    const defaultVariant = product.variants[0];
    onAddToCart(product, defaultVariant, 1);
    setJustAddedId(product.id);
    window.setTimeout(() => {
      setJustAddedId((curr) => (curr === product.id ? null : curr));
    }, 1200);
  };

  return (
    <div
      ref={scrollRef}
      dir="rtl"
      className="ostara-scroll relative h-full w-full overflow-y-auto bg-[#0d0a04] text-[#f3ede0]"
    >
      {/* Top Bar Contract: 3 clean zones (Brand | 4 Nav Links | 1 Primary Cart Action) */}
      <header className="sticky top-0 z-30 border-b border-[#c2a670]/15 bg-[#0b0803]/92 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1360px] items-center justify-between gap-8 px-6 py-4 md:px-10">
          {/* Zone 1: Single-line Brand */}
          <button
            type="button"
            onClick={() => onNavigateSection(0)}
            className="font-ruqaa shrink-0 whitespace-nowrap text-2xl font-bold text-[#c2a670] transition-opacity hover:opacity-85 md:text-3xl cursor-pointer bg-transparent border-0 p-0"
          >
            كهف أوستارا
          </button>

          {/* Zone 2: 4 Clean Single-Line Nav Links */}
          <nav
            aria-label="تنقل المتجر"
            className="hidden items-center gap-7 text-sm font-medium text-[#f3ede0]/80 md:flex"
          >
            <button
              type="button"
              onClick={() => onNavigateSection(0)}
              className="whitespace-nowrap shrink-0 bg-transparent border-0 p-0 text-inherit transition-colors hover:text-[#c2a670] cursor-pointer"
            >
              التعتيق
            </button>
            <button
              type="button"
              onClick={() => onNavigateSection(1)}
              className="whitespace-nowrap shrink-0 bg-transparent border-0 p-0 text-inherit transition-colors hover:text-[#c2a670] cursor-pointer"
            >
              الانفصال
            </button>
            <button
              type="button"
              onClick={() => onNavigateSection(2)}
              className="whitespace-nowrap shrink-0 bg-transparent border-0 p-0 text-inherit transition-colors hover:text-[#c2a670] cursor-pointer"
            >
              اللوح
            </button>
            <span className="whitespace-nowrap shrink-0 text-[#c2a670] border-b border-[#c2a670]/70 pb-0.5">
              المتجر
            </span>
          </nav>

          {/* Zone 3: Primary Action (Shopping Bag) */}
          <button
            type="button"
            onClick={onOpenCart}
            className="inline-flex shrink-0 items-center gap-2.5 whitespace-nowrap rounded-full border border-[#c2a670]/60 bg-[#171209] px-4 py-2 text-sm font-medium text-[#f3ede0] transition-colors hover:border-[#c2a670] hover:bg-[#c2a670] hover:text-[#0b0803] cursor-pointer"
          >
            <ShoppingBag className="h-4 w-4" aria-hidden="true" />
            <span>السلة</span>
            <span className="tabular-nums font-bold">({cartCount.toLocaleString('ar-EG')})</span>
            {cartSubtotal > 0 && (
              <span className="hidden tabular-nums opacity-85 sm:inline">
                · {formatEGP(cartSubtotal)}
              </span>
            )}
          </button>
        </div>
      </header>

      {/* Main Boutique Content */}
      <main className="mx-auto max-w-[1360px] px-6 pt-10 pb-20 md:px-10 md:pt-14">
        {/* Back to gallery cue + Editorial Header */}
        <div className="mb-10 flex flex-col gap-6 border-b border-[#c2a670]/15 pb-8 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <div className="mb-3 flex items-center gap-3 text-xs font-medium tracking-wider text-[#c2a670]">
              <span>القسم ٠٤ — متجر القبو</span>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => onNavigateSection(2)}
                className="inline-flex items-center gap-1 bg-transparent border-0 p-0 text-[#f3ede0]/70 transition-colors hover:text-[#c2a670] cursor-pointer"
              >
                <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                <span>العودة إلى العرض</span>
              </button>
            </div>
            <h2 className="font-ruqaa text-4xl font-bold leading-tight text-[#f3ede0] md:text-5xl">
              مقتنيات كهف أوستارا
            </h2>
            <p className="mt-3 text-base leading-relaxed text-[#efe8d8]/75">
              أقراص معتّقة في السكون وألواح تذوّق فاخرة تصلك مبرّدة داخل مصر خلال ٢٤ ساعة، مع خيارات دفع محلية مرنة بالجنيه المصري.
            </p>
          </div>

          {/* Interactive Category Filter Control */}
          <div
            role="tablist"
            aria-label="تصفية المنتجات"
            className="flex flex-wrap items-center gap-1.5 rounded-xl border border-[#c2a670]/20 bg-[#141008] p-1.5"
          >
            {CATEGORIES.map((cat) => {
              const active = activeCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveCategory(cat.id)}
                  className={`whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium transition-colors cursor-pointer border-0 ${
                    active
                      ? 'bg-[#c2a670] text-[#0b0803]'
                      : 'bg-transparent text-[#f3ede0]/75 hover:text-[#f3ede0]'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Clean Unboxed Local Trust Bar (Zero Pills) */}
        <div className="mb-10 flex flex-wrap items-center justify-between gap-4 text-xs text-[#efe8d8]/70 md:text-sm">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <span>توصيل مبرّد للقاهرة والجيزة والإسكندرية</span>
            <span aria-hidden="true" className="text-[#c2a670]/50">
              ·
            </span>
            <span>شحن مجاني فوق {formatEGP(FREE_SHIPPING_THRESHOLD_EGP)}</span>
            <span aria-hidden="true" className="text-[#c2a670]/50">
              ·
            </span>
            <span>إنستا باي · ميزة · فودافون كاش · فوري · فاليو · عند الاستلام</span>
          </div>
          <div className="tabular-nums text-[#c2a670]">
            {filteredProducts.length.toLocaleString('ar-EG')} منتجات متاحة الآن
          </div>
        </div>

        {/* Uniform 3-Column Product Collection Grid */}
        <div className="grid grid-cols-1 gap-7 md:grid-cols-2 lg:grid-cols-3">
          {filteredProducts.map((product) => {
            const baseVariant = product.variants[0];
            const isAdded = justAddedId === product.id;

            return (
              <article
                key={product.id}
                className="group flex flex-col overflow-hidden rounded-xl border border-[#c2a670]/18 bg-[#141008] transition-transform duration-300 hover:-translate-y-0.5 hover:border-[#c2a670]/45"
              >
                {/* 4:3 Photography Stage */}
                <button
                  type="button"
                  onClick={() => onSelectProduct(product)}
                  className="relative block aspect-[4/3] w-full overflow-hidden border-0 bg-transparent p-0 text-right cursor-pointer"
                  aria-label={`عرض تفاصيل ${product.name}`}
                >
                  <ProductVisualStage
                    visual={product.visual}
                    alt={product.name}
                    className="h-full w-full"
                  />
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#141008]/90 via-[#141008]/30 to-transparent" />
                </button>

                {/* Card Content — Uniform Field Order */}
                <div className="flex flex-1 flex-col p-6">
                  {/* Quiet unboxed metadata line */}
                  <div className="mb-2 flex items-center justify-between gap-2 text-xs text-[#c2a670]/85">
                    <span>
                      {product.categoryLabel} · {product.aging}
                    </span>
                    {product.limitedNote && (
                      <span className="text-[#f3ede0]/75">{product.limitedNote}</span>
                    )}
                  </div>

                  {/* Product Title in Ruqaa */}
                  <h3 className="font-ruqaa text-2xl font-bold leading-snug text-[#f3ede0]">
                    <button
                      type="button"
                      onClick={() => onSelectProduct(product)}
                      className="bg-transparent border-0 p-0 text-right text-inherit transition-colors hover:text-[#c2a670] cursor-pointer"
                    >
                      {product.name}
                    </button>
                  </h3>

                  <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-[#efe8d8]/65">
                    {product.subtitle}
                  </p>

                  {/* Price & Actions Baseline */}
                  <div className="mt-auto flex items-end justify-between gap-4 border-t border-[#c2a670]/12 pt-5 mt-5">
                    <div>
                      <div className="text-xs text-[#efe8d8]/55">
                        يبدأ من ({baseVariant.weight})
                      </div>
                      <div className="tabular-nums mt-0.5 text-xl font-bold text-[#c2a670]">
                        {formatEGP(baseVariant.priceEGP)}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onSelectProduct(product)}
                        aria-label={`خيارات وتفاصيل ${product.name}`}
                        className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#c2a670]/30 bg-transparent text-[#f3ede0]/80 transition-colors hover:border-[#c2a670] hover:text-[#c2a670] cursor-pointer"
                      >
                        <Eye className="h-4 w-4" aria-hidden="true" />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleQuickAdd(product)}
                        className={`inline-flex h-10 items-center gap-1.5 whitespace-nowrap rounded-lg px-4 text-sm font-medium transition-colors cursor-pointer border-0 ${
                          isAdded
                            ? 'bg-[#efe8d8] text-[#0b0803]'
                            : 'bg-[#c2a670] text-[#0b0803] hover:bg-[#d4ba85]'
                        }`}
                      >
                        {isAdded ? (
                          <>
                            <Check className="h-4 w-4" aria-hidden="true" />
                            <span>أُضيف</span>
                          </>
                        ) : (
                          <>
                            <Plus className="h-4 w-4" aria-hidden="true" />
                            <span>أضف للسلة</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        {/* Quiet Editorial Footer */}
        <footer className="mt-16 flex flex-col items-center justify-between gap-4 border-t border-[#c2a670]/15 pt-8 text-xs text-[#efe8d8]/55 sm:flex-row">
          <div className="flex items-center gap-3">
            <span className="font-ruqaa text-lg text-[#c2a670]">كهف أوستارا</span>
            <span aria-hidden="true">·</span>
            <span>مُعتّق الأجبان الفاخرة — القاهرة، مصر</span>
          </div>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => onNavigateSection(0)}
              className="bg-transparent border-0 p-0 text-inherit hover:text-[#c2a670] cursor-pointer"
            >
              العودة لبداية الرحلة
            </button>
            <button
              type="button"
              onClick={onOpenCart}
              className="bg-transparent border-0 p-0 text-inherit hover:text-[#c2a670] cursor-pointer"
            >
              مراجعة السلة ({cartCount.toLocaleString('ar-EG')})
            </button>
          </div>
        </footer>
      </main>
    </div>
  );
}
