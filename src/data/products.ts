import { GENERATED_IMAGES, STILLS } from '../lib/assets';

export type ProductCategory = 'all' | 'aged' | 'boards' | 'pairings';

export interface ProductVariant {
  id: string;
  label: string;
  weight: string;
  priceEGP: number;
}

export interface ProductVisual {
  kind: 'photo' | 'keyed';
  src: string;
  backdrop: 'obsidian' | 'ivory' | 'bronze' | 'slate';
  scale?: number;
  position?: string;
}

export interface Product {
  id: string;
  name: string;
  subtitle: string;
  category: Exclude<ProductCategory, 'all'>;
  categoryLabel: string;
  aging: string;
  milkType: string;
  texture: string;
  servingTemp: string;
  tastingNotes: string[];
  description: string;
  limitedNote?: string;
  visual: ProductVisual;
  variants: ProductVariant[];
}

export const CATEGORIES: { id: ProductCategory; label: string }[] = [
  { id: 'all', label: 'كل المقتنيات' },
  { id: 'aged', label: 'أجبان معتّقة' },
  { id: 'boards', label: 'ألواح التذوق والهدايا' },
  { id: 'pairings', label: 'العسل ومرافقات القبو' },
];

export const PRODUCTS: Product[] = [
  {
    id: 'ostara-signature-board',
    name: 'لوح أوستارا الثلاثي الفاخر',
    subtitle: 'ثلاثة أعمار من التعتيق مع شمع العسل الجبلي',
    category: 'boards',
    categoryLabel: 'ألواح التذوق',
    aging: '١٢ · ٢٤ · ٣٦ شهراً',
    milkType: 'حليب جبلي خام',
    texture: 'بلّوري متماسك يذوب برقة',
    servingTemp: '١٨° مئوية',
    tastingNotes: ['بندق محمّص', 'كراميل مملّح', 'عسل زهور بري', 'لمسة كمأة خفيفة'],
    description:
      'اللوح الأيقوني من القسم الثالث: قطعتان منتقاتان بعناية من أرقى أقراص القبو المعتّق، تتوسطهما قطعة شمع عسل جبلي خام فوق حجر البازلت الأسود بانسكاب بطيء من العسل الذهبي ورقائق الذهب القابلة للأكل.',
    limitedNote: 'الأكثر طلباً',
    visual: {
      kind: 'photo',
      src: STILLS.p3eShop,
      backdrop: 'obsidian',
      scale: 1.06,
      position: '62% center',
    },
    variants: [
      { id: 'board-2', label: 'لوح لشخصين', weight: '٦٥٠ جم', priceEGP: 1850 },
      { id: 'board-4', label: 'لوح لأربعة ضيوف', weight: '١.٢ كجم', priceEGP: 3200 },
      { id: 'board-majlis', label: 'مائدة خاصة بالحجر', weight: '٢ كجم', priceEGP: 4900 },
    ],
  },
  {
    id: 'ostara-gift-vault',
    name: 'خزينة القبو الملكية — صندوق خشب الجوز',
    subtitle: 'تشكيلة ٣ أجبان نادرة مع سكين نحاسي وعسل الغابة',
    category: 'boards',
    categoryLabel: 'صناديق الهدايا',
    aging: 'تعتيق ١٨ إلى ٣٠ شهراً',
    milkType: 'حليب أبقار وأغنام مختار',
    texture: 'متدرّج من الكريمي إلى البلّوري',
    servingTemp: '١٦° — ٢٠° مئوية',
    tastingNotes: ['خشب الجوز', 'زبدة بنّية', 'ملح بحري ناعم', 'رحيق غابات'],
    description:
      'صندوق فاخر مصنوع يدوياً من خشب الجوز الداكن المبطن بالكتّان الطبيعي، يضم ثلاث قطع مختارة من أجبان القبو العتيقة (أزرق رخامي، شيدر معتّق، وبيكورينو توسكاني) مع برطمان عسل غابة خام وسكين تقديم نحاسي مصقول.',
    limitedNote: 'إصدار محدود',
    visual: {
      kind: 'photo',
      src: GENERATED_IMAGES.giftVault,
      backdrop: 'obsidian',
      scale: 1,
      position: 'center',
    },
    variants: [
      { id: 'vault-classic', label: 'الخزينة الكلاسيكية', weight: '١.١ كجم', priceEGP: 2950 },
      { id: 'vault-royal', label: 'الخزينة الذهبية + لوح حجر', weight: '١.٦ كجم', priceEGP: 4250 },
    ],
  },
  {
    id: 'ostara-aged-24m',
    name: 'قرص أوستارا المعتّق ٢٤ شهراً',
    subtitle: 'مُعتّق في العتمة والسكون فوق ألواح الحجر',
    category: 'aged',
    categoryLabel: 'أجبان معتّقة',
    aging: '٢٤ شهراً في القبو',
    milkType: 'حليب بقري جبلي غير مبستر',
    texture: 'غني ببلّورات التايروزين المقرمشة',
    servingTemp: '١٩° مئوية',
    tastingNotes: ['زبدة محمصة', 'لوز مدخّن', 'عسل داكن', 'عمق أومامي طويل'],
    description:
      'توقيع كهف أوستارا الأصلي من القسم الأول. يُقلّب القرص ويُمسح يدوياً كل أسبوعين لمدة عامين كاملين داخل قبو حجري برطوبة ثابتة، ليمنح قشرة داكنة عطرية وقلباً ذهبياً غنياً بالبلّورات اللذيذة.',
    visual: {
      kind: 'keyed',
      src: STILLS.p1Shop,
      backdrop: 'obsidian',
      scale: 1.18,
      position: 'center 55%',
    },
    variants: [
      { id: 'aged24-250', label: 'شريحة تذوق', weight: '٢٥٠ جم', priceEGP: 680 },
      { id: 'aged24-500', label: 'قطعة مائدة', weight: '٥٠٠ جم', priceEGP: 1290 },
      { id: 'aged24-wheel', label: 'قرص كامل بالختم', weight: '١.٥ كجم', priceEGP: 3650 },
    ],
  },
  {
    id: 'ostara-five-wedges',
    name: 'تشكيلة الانفصال الخماسية بعسل العنبر',
    subtitle: 'خمس شرائح مقسّمة في ذروة النضج مع عسل الزهور',
    category: 'aged',
    categoryLabel: 'أجبان معتّقة',
    aging: '١٨ شهراً — ذروة الانفصال',
    milkType: 'حليب مراعي صيفية خام',
    texture: 'متكسر بحواف طبيعية وهشاشة حريرية',
    servingTemp: '١٨° مئوية',
    tastingNotes: ['عسل عنبري', 'مشمش مجفف', 'قشدة دافئة', 'زهور برية'],
    description:
      'مستوحاة من لحظة شقّ القرص في القسم الثاني: خمس شرائح مقطوعة بأداة الشق التقليدية لتحافظ على السطح البلّوري الطبيعي، وتُرفق بقارورة من عسل العنبر الصافي لتعزيز توازن الملوحة والحلاوة.',
    visual: {
      kind: 'keyed',
      src: STILLS.p2eShop,
      backdrop: 'ivory',
      scale: 1.14,
      position: 'center',
    },
    variants: [
      { id: 'wedges-500', label: '٥ شرائح + عسل ١٠٠ جم', weight: '٥٠٠ جم', priceEGP: 1450 },
      { id: 'wedges-900', label: '٥ شرائح ملكية + عسل ٢٥٠ جم', weight: '٩٠٠ جم', priceEGP: 2480 },
    ],
  },
  {
    id: 'ostara-reserve-36m',
    name: 'القرص الكامل المعتّق ٣٦ شهراً — خزانة المعلّم',
    subtitle: 'نخبة الحصاد السنوي بختم التعتيق العميق',
    category: 'aged',
    categoryLabel: 'أجبان معتّقة',
    aging: '٣٦ شهراً — تعتيق فائق',
    milkType: 'حليب شتوي نادر',
    texture: 'كثيف، متفتّت، غني جداً بالبلّورات',
    servingTemp: '٢٠° مئوية',
    tastingNotes: ['قهوة خفيفة', 'توفي محروق', 'بهارات دافئة', 'جلد وخشب بلوط'],
    description:
      'أندر إصدارات كهف أوستارا: ثلاث سنوات كاملة من الصبر والهدوء تخلق قشرة مهيبة ونكهة عميقة متعددة الطبقات تدوم لدقائق بعد التذوق. مثالي للمناسبات الخاصة وعشّاق الأجبان النادرة.',
    limitedNote: 'دفعة مرقّمة',
    visual: {
      kind: 'keyed',
      src: STILLS.p2Shop,
      backdrop: 'bronze',
      scale: 1.15,
      position: 'center',
    },
    variants: [
      { id: 'res36-250', label: 'قطعة نادرة', weight: '٢٥٠ جم', priceEGP: 940 },
      { id: 'res36-500', label: 'نصف قرص', weight: '٥٠٠ جم', priceEGP: 1790 },
      { id: 'res36-full', label: 'القرص الكامل المرقّم', weight: '١.٦ كجم', priceEGP: 5200 },
    ],
  },
  {
    id: 'ostara-basalt-honey',
    name: 'لوح البازلت الأسود وعسل الغابة الذهبي',
    subtitle: 'حجر تقديم بركاني منحوت يدوياً مع عسل برقائق الذهب',
    category: 'pairings',
    categoryLabel: 'العسل والمرافقات',
    aging: 'حجر طبيعي + قطفة عسل خام',
    milkType: 'مرافق مثالي لكل الأجبان',
    texture: 'حجر مطفي خشن الحواف وعسل كثيف',
    servingTemp: 'درجة حرارة الغرفة',
    tastingNotes: ['رحيق سدر وزهور جبلية', 'دفء عنبري', 'رقائق ذهب عيار ٢٤'],
    description:
      'لوح التقديم الدائري المنحوت من حجر البازلت الأسود الداكن كما ظهر في القسم الثالث، مصحوباً بجرّة من عسل الغابة الخام المشبع برقائق الذهب القابلة للأكل لإعداد لوح التذوق الخاص بك في المنزل.',
    visual: {
      kind: 'photo',
      src: STILLS.p3Shop,
      backdrop: 'slate',
      scale: 1.08,
      position: '62% center',
    },
    variants: [
      { id: 'honey-only', label: 'عسل الغابة برقائق الذهب', weight: '٣٠٠ جم', priceEGP: 460 },
      { id: 'basalt-set', label: 'لوح البازلت + جرة العسل الذهبي', weight: 'طقم كامل', priceEGP: 1180 },
    ],
  },
];

export type PaymentMethodId = 'instapay' | 'card' | 'wallet' | 'cod' | 'fawry' | 'valu';

export interface PaymentMethodInfo {
  id: PaymentMethodId;
  title: string;
  subtitle: string;
  badge: string;
  feeEGP: number;
  minOrderEGP?: number;
}

export const EGYPTIAN_PAYMENT_METHODS: PaymentMethodInfo[] = [
  {
    id: 'instapay',
    title: 'إنستا باي — InstaPay',
    subtitle: 'تحويل بنكي لحظي بالجنيه المصري بدون أي رسوم إضافية',
    badge: 'تحويل فوري',
    feeEGP: 0,
  },
  {
    id: 'card',
    title: 'بطاقة بنكية أو ميزة (Visa · Mastercard · Meeza)',
    subtitle: 'دفع إلكتروني مشفّر يدعم جميع بطاقات البنوك المصرية وميزة',
    badge: 'ميزة وفيزا',
    feeEGP: 0,
  },
  {
    id: 'wallet',
    title: 'المحافظ الإلكترونية المصرية',
    subtitle: 'فودافون كاش · أورنج كاش · اتصالات كاش · WE Pay',
    badge: 'محفظة موبايل',
    feeEGP: 0,
  },
  {
    id: 'cod',
    title: 'الدفع عند الاستلام (نقداً أو ببطاقة)',
    subtitle: 'ادفع للمندوب عند استلام طلبك المبرّد — نقداً أو عبر ماكينة POS',
    badge: 'عند الاستلام',
    feeEGP: 0,
  },
  {
    id: 'fawry',
    title: 'فوري باي — Fawry Pay',
    subtitle: 'إصدار كود مرجعي للدفع من أقرب منفذ فوري أو تطبيق ماي فوري',
    badge: 'كود فوري',
    feeEGP: 0,
  },
  {
    id: 'valu',
    title: 'تقسيط فاليو / البنوك المصرية (٠٪ فوائد)',
    subtitle: 'قسّط طلبك على ٣ أو ٦ أشهر بدون فوائد للطلبات فوق ١٬٥٠٠ ج.م',
    badge: 'تقسيط ٠٪',
    feeEGP: 0,
    minOrderEGP: 1500,
  },
];

export const EGYPT_GOVERNORATES = [
  'القاهرة — التجمع الخامس والقاهرة الجديدة',
  'القاهرة — الزمالك والمعادي ومصر الجديدة',
  'الجيزة — الشيخ زايد و٦ أكتوبر',
  'الجيزة — المهندسين والدقي',
  'الإسكندرية',
  'الساحل الشمالي (توصيل مبرّد مخصّص)',
  'المنصورة والدلتا',
  'الغردقة والجونة',
];

export const FREE_SHIPPING_THRESHOLD_EGP = 2000;
export const CHILLED_SHIPPING_FEE_EGP = 85;

export function formatEGP(amount: number): string {
  return `${Math.round(amount).toLocaleString('ar-EG')} ج.م`;
}
