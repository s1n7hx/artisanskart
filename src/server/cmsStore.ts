import type { SupabaseClient } from '@supabase/supabase-js';
import type {
  AdminActivityLogItem,
  AdminPermissionKey,
  CategoryItem,
  CmsPageRecord,
  CollectionItem,
  CouponItem,
  HeroContent,
  HomepageConfig,
  MediaAssetItem,
  NavigationLinkItem,
  WebsiteSettings,
} from '../types.js';

export const ALL_ADMIN_PERMISSIONS: AdminPermissionKey[] = [
  'overview',
  'products',
  'categories_collections',
  'homepage',
  'cms',
  'makers',
  'applications',
  'orders',
  'customers',
  'reviews',
  'promotions',
  'shipping',
  'payments',
  'email_support',
  'seo',
  'media',
  'settings',
  'permissions',
  'activity_logs',
];

export const DEFAULT_ADMIN_PERMISSIONS: Record<AdminPermissionKey, boolean> = {
  overview: true,
  products: true,
  categories_collections: true,
  homepage: true,
  cms: true,
  makers: true,
  applications: true,
  orders: true,
  customers: true,
  reviews: true,
  promotions: true,
  shipping: true,
  payments: true,
  email_support: true,
  seo: true,
  media: true,
  settings: true,
  permissions: false,
  activity_logs: true,
};

export function isMissingRelationError(err: any): boolean {
  if (!err) return false;
  const code = String(err.code || '').toUpperCase();
  const msg = String(err.message || '').toLowerCase();
  return (
    code === '42P01' ||
    code === 'PGRST205' ||
    code === '42703' ||
    msg.includes('does not exist') ||
    msg.includes('could not find the table') ||
    msg.includes('schema cache')
  );
}

export const DEFAULT_HERO_DATA: HeroContent = {
  badgeText: "India's Marketplace for Independent Handmade Creators",
  headlineLine1: 'Crafted by Hand.',
  headlineLine2: 'Chosen for Meaning.',
  headlineLine3: '',
  subhead:
    'Discover small-batch crochet, pottery, paintings, accessories & handmade gifts created directly by independent Indian makers.',
  mainImage:
    'https://xhzphnfzuutduztukiln.supabase.co/storage/v1/object/public/cms-assets/products/1792161024992_p32u1i_IMG_20261013_105851.png',
  leftImage:
    'https://xhzphnfzuutduztukiln.supabase.co/storage/v1/object/public/cms-assets/products/1794140088590_am2z7b_cropped_image_1794140088589.jpg',
  rightImage:
    'https://xhzphnfzuutduztukiln.supabase.co/storage/v1/object/public/cms-assets/products/1792161073910_93a22e_seedream-5.0-pro_b_Transform_this_photo.jpeg',
  mainTag: 'Live Wheel Pottery',
  leftTag: 'Botanical Bouquets',
  rightTag: 'Beaded Accessories',
};

export const DEFAULT_WEBSITE_SETTINGS: WebsiteSettings = {
  siteName: 'ArtisansKart',
  tagline: "India's Marketplace for Independent Handmade Creators",
  logoUrl: '',
  faviconUrl: '',
  supportEmail: 'hello@artisanskart.in',
  partnershipsEmail: 'partners@artisanskart.in',
  helplinePhone: '',
  forwardingTargetEmail: 'ssumollah@gmail.com',
  emailNotificationEnabled: true,
  autoReplyEnabled: false,
  socialLinks: {
    instagram: '',
    facebook: '',
    youtube: '',
    pinterest: '',
    whatsapp: '',
  },
  currencySymbol: '₹',
  currencyCode: 'INR',
  shippingFee: 49,
  freeShippingThreshold: 499,
  packagingFee: 30,
  codEnabled: false,
  razorpayDisplayEnabled: true,
  announcementBar: {
    enabled: false,
    message: 'Free pan-India courier shipping on handcrafted orders above ₹499',
    linkLabel: 'Shop Marketplace',
    linkPath: '/marketplace',
  },
  maintenanceMode: {
    enabled: false,
    message: 'ArtisansKart is undergoing scheduled maintenance. Please check back shortly.',
  },
  seo: {
    defaultTitle: 'ArtisansKart — Handcrafted Goods by Independent Indian Makers',
    defaultDescription:
      'Shop authentic handmade crochet, clay pottery, hand-painted cards, artwork, accessories, and artisan gifts directly from independent Indian studios.',
    defaultOgImage: DEFAULT_HERO_DATA.mainImage,
    googleAnalyticsId: '',
    googleSearchConsoleToken: '',
    robotsAllowIndex: true,
  },
};

export const DEFAULT_CATEGORIES: CategoryItem[] = [
  { id: 'cat_crochet', name: 'Crochet', slug: 'crochet', description: 'Hand-hooked yarn bouquets, totes, and apparel.', isActive: true, isFeatured: true, sortOrder: 1 },
  { id: 'cat_clay_crafts', name: 'Clay Crafts', slug: 'clay-crafts', description: 'Wheel-thrown pottery, planters, and sculpted terracotta.', isActive: true, isFeatured: true, sortOrder: 2 },
  { id: 'cat_hand_painted_cards', name: 'Hand-painted Cards', slug: 'hand-painted-cards', description: 'Watercolor botanicals and folk art greeting cards.', isActive: true, isFeatured: true, sortOrder: 3 },
  { id: 'cat_paintings', name: 'Paintings', slug: 'paintings', description: 'Original acrylic and watercolor canvas paintings.', isActive: true, isFeatured: true, sortOrder: 4 },
  { id: 'cat_accessories', name: 'Accessories', slug: 'accessories', description: 'Wire-wrapped crystal pendants and artisan jewelry.', isActive: true, isFeatured: true, sortOrder: 5 },
  { id: 'cat_keychains', name: 'Keychains', slug: 'keychains', description: 'Glazed ceramic tiles and handcrafted keepsake keyrings.', isActive: true, isFeatured: true, sortOrder: 6 },
  { id: 'cat_other_crafts', name: 'Other Crafts', slug: 'other-crafts', description: 'Studio originals and small-batch seasonal crafts.', isActive: true, isFeatured: true, sortOrder: 7 },
];

export const DEFAULT_COLLECTIONS: CollectionItem[] = [
  {
    id: 'col_crochet_creations',
    n: '01',
    slug: 'crochet-creations',
    cat: 'Yarn & Fiber',
    category: 'Crochet',
    title: 'Crochet Creations Collection',
    desc: 'Hand-hooked cotton yarn bouquets, crochet home accents, and textured bags made stitch by stitch.',
    published: true,
    isFeaturedHome: true,
    featuredImage: 'https://images.pexels.com/photos/68507/spring-flowers-flowers-collage-floral-68507.jpeg?auto=compress&cs=tinysrgb&w=940',
    coverImage: 'https://images.pexels.com/photos/68507/spring-flowers-flowers-collage-floral-68507.jpeg?auto=compress&cs=tinysrgb&w=940',
    img1: 'https://images.pexels.com/photos/68507/spring-flowers-flowers-collage-floral-68507.jpeg?auto=compress&cs=tinysrgb&w=940',
    img2: 'https://images.pexels.com/photos/5650026/pexels-photo-5650026.jpeg?auto=compress&cs=tinysrgb&w=940',
    img3: 'https://images.pexels.com/photos/35473885/pexels-photo-35473885.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940',
    sortOrder: 1,
    productIds: [],
  },
  {
    id: 'col_clay_crafts',
    n: '02',
    slug: 'clay-crafts',
    cat: 'Pottery & Sculpture',
    category: 'Clay Crafts',
    title: 'Clay Crafts Collection',
    desc: 'Hand-thrown stoneware mugs, festive earthen diyas, and sculpted planters shaped by independent potters.',
    published: true,
    isFeaturedHome: true,
    featuredImage: 'https://images.pexels.com/photos/35473885/pexels-photo-35473885.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940',
    coverImage: 'https://images.pexels.com/photos/35473885/pexels-photo-35473885.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940',
    img1: 'https://images.pexels.com/photos/35473885/pexels-photo-35473885.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940',
    img2: 'https://images.pexels.com/photos/6611173/pexels-photo-6611173.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940',
    img3: 'https://images.pexels.com/photos/18646120/pexels-photo-18646120.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940',
    sortOrder: 2,
    productIds: [],
  },
  {
    id: 'col_hand_painted_cards',
    n: '03',
    slug: 'hand-painted-cards',
    cat: 'Paper & Paint',
    category: 'Hand-painted Cards',
    title: 'Hand-painted Cards Collection',
    desc: 'Watercolor botanicals and folk-art greeting cards painted individually on archival cotton and khadi paper.',
    published: true,
    isFeaturedHome: true,
    featuredImage: 'https://images.pexels.com/photos/9534281/pexels-photo-9534281.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940',
    coverImage: 'https://images.pexels.com/photos/9534281/pexels-photo-9534281.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940',
    img1: 'https://images.pexels.com/photos/9534281/pexels-photo-9534281.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940',
    img2: 'https://images.pexels.com/photos/10455739/pexels-photo-10455739.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940',
    img3: 'https://images.pexels.com/photos/34387792/pexels-photo-34387792.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940',
    sortOrder: 3,
    productIds: [],
  },
  {
    id: 'col_accessories_keychains',
    n: '04',
    slug: 'accessories-keychains',
    cat: 'Wearables & Gifts',
    category: 'Accessories',
    title: 'Accessories & Keychains Collection',
    desc: 'Wire-wrapped stone pendants, beaded keepsakes, and kiln-fired ceramic keychains crafted in small batches.',
    published: true,
    isFeaturedHome: true,
    featuredImage: 'https://images.pexels.com/photos/1212048/pexels-photo-1212048.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940',
    coverImage: 'https://images.pexels.com/photos/1212048/pexels-photo-1212048.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940',
    img1: 'https://images.pexels.com/photos/1212048/pexels-photo-1212048.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940',
    img2: 'https://images.pexels.com/photos/4452379/pexels-photo-4452379.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940',
    img3: 'https://images.pexels.com/photos/15955332/pexels-photo-15955332.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940',
    sortOrder: 4,
    productIds: [],
  },
];

export const DEFAULT_HOMEPAGE_CONFIG: HomepageConfig = {
  hero: { ...DEFAULT_HERO_DATA },
  promoBanners: [
    {
      id: 'promo_free_shipping',
      badge: 'Artisan Guarantee',
      title: 'Complimentary Shipping Above ₹499',
      subtitle: 'Shock-resistant eco-packaging & NimbusPost pan-India courier delivery.',
      ctaLabel: 'Explore Marketplace',
      ctaPath: '/marketplace',
      imageUrl: '',
      enabled: false,
    },
  ],
  featuredCollectionIds: DEFAULT_COLLECTIONS.map((c) => c.id || ''),
  featuredProductIds: [],
  bestSellingProductIds: [],
  newArrivalProductIds: [],
  sections: [
    { id: 'hero', title: 'Hero Showcase', enabled: true, sortOrder: 1 },
    { id: 'marketplace', title: 'Featured Marketplace', enabled: true, sortOrder: 2 },
    { id: 'marquee', title: 'Handmade Highlights Strip', enabled: true, sortOrder: 3 },
    { id: 'collections', title: 'Curated Collections', enabled: true, sortOrder: 4 },
    { id: 'trust_strip', title: 'Transparent Craftsmanship Strip', enabled: true, sortOrder: 5 },
    { id: 'makers_directory', title: 'Independent Makers Preview', enabled: true, sortOrder: 6 },
    { id: 'promo_banners', title: 'Promotional Banners', enabled: false, sortOrder: 7 },
    { id: 'newsletter', title: 'Join Community & Maker CTA', enabled: true, sortOrder: 8 },
  ],
};

export const DEFAULT_NAVIGATION_LINKS: NavigationLinkItem[] = [
  { id: 'nav_h_home', location: 'header', label: 'Home', path: '/', isEnabled: true, sortOrder: 1 },
  { id: 'nav_h_marketplace', location: 'header', label: 'Marketplace', path: '/marketplace', isEnabled: true, sortOrder: 2 },
  { id: 'nav_h_collections', location: 'header', label: 'Collections', path: '/collections', isEnabled: true, sortOrder: 3 },
  { id: 'nav_h_makers', location: 'header', label: 'Makers', path: '/makers', isEnabled: true, sortOrder: 4 },
  { id: 'nav_h_how', location: 'header', label: 'How It Works', path: '/how-it-works', isEnabled: true, sortOrder: 5 },
  { id: 'nav_h_about', location: 'header', label: 'About', path: '/about', isEnabled: true, sortOrder: 6 },

  { id: 'nav_fs_1', location: 'footer_shop', label: 'Explore Marketplace', path: '/marketplace', isEnabled: true, sortOrder: 1 },
  { id: 'nav_fs_2', location: 'footer_shop', label: 'Crochet Creations', path: '/marketplace?category=Crochet', isEnabled: true, sortOrder: 2 },
  { id: 'nav_fs_3', location: 'footer_shop', label: 'Clay Crafts', path: '/marketplace?category=Clay+Crafts', isEnabled: true, sortOrder: 3 },
  { id: 'nav_fs_4', location: 'footer_shop', label: 'Artisan Studios', path: '/makers', isEnabled: true, sortOrder: 4 },
  { id: 'nav_fs_5', location: 'footer_shop', label: 'All Collections', path: '/collections', isEnabled: true, sortOrder: 5 },

  { id: 'nav_fm_1', location: 'footer_makers', label: 'Sell on ArtisansKart', path: '/become-a-maker', isEnabled: true, sortOrder: 1 },
  { id: 'nav_fm_2', location: 'footer_makers', label: 'How It Works', path: '/how-it-works', isEnabled: true, sortOrder: 2 },
  { id: 'nav_fm_3', location: 'footer_makers', label: 'About ArtisansKart', path: '/about', isEnabled: true, sortOrder: 3 },
  { id: 'nav_fm_4', location: 'footer_makers', label: 'Contact & Partnerships', path: '/contact', isEnabled: true, sortOrder: 4 },
  { id: 'nav_fm_5', location: 'footer_makers', label: 'Track Order', path: '/track', isEnabled: true, sortOrder: 5 },

  { id: 'nav_fu_1', location: 'footer_support', label: 'Shipping Policy', path: '/shipping-policy', isEnabled: true, sortOrder: 1 },
  { id: 'nav_fu_2', location: 'footer_support', label: 'Returns & Refunds', path: '/returns-refund-policy', isEnabled: true, sortOrder: 2 },
  { id: 'nav_fu_3', location: 'footer_support', label: 'Cancellation Policy', path: '/cancellation-policy', isEnabled: true, sortOrder: 3 },
  { id: 'nav_fu_4', location: 'footer_support', label: 'Privacy Policy', path: '/privacy-policy', isEnabled: true, sortOrder: 4 },
  { id: 'nav_fu_5', location: 'footer_support', label: 'Terms & Conditions', path: '/terms-and-conditions', isEnabled: true, sortOrder: 5 },
];

export const DEFAULT_CMS_PAGES: Record<string, CmsPageRecord> = {
  about: {
    slug: 'about',
    title: 'About Us',
    subtitle:
      "ArtisansKart is India's marketplace for independent handmade creators — connecting skilled makers, home-studio artists, and craftspeople directly with thoughtful buyers nationwide.",
    isPublished: true,
    seoTitle: 'About Us — Empowering Independent Indian Artisans | ArtisansKart',
    seoDescription:
      "Learn about ArtisansKart, India's marketplace empowering independent makers, artisans, and craft studios with fair base-price earnings and direct patron connections.",
    content: {
      heroBadge: 'Our Story & Purpose',
      heroTitle: 'About Us',
      heroSubtitle:
        "ArtisansKart is India's marketplace for independent handmade creators — connecting skilled makers, home-studio artists, and craftspeople directly with thoughtful buyers nationwide.",
      highlights: [
        {
          title: 'Fair Maker Economics',
          description:
            'Makers receive 90% of their agreed base price, subject to the finalized commercial agreement. Storefront retail prices transparently include platform curation margin, protective packaging, courier shipping, and gateway fees.',
        },
        {
          title: 'Independent Studio Showcase',
          description:
            'Each verified creator gets a dedicated public studio profile and storefront on ArtisansKart so buyers can discover the person and story behind every piece.',
        },
        {
          title: 'Protected Shipping & Craft Quality',
          description:
            'Every order ships in shock-resistant protective wrapping through verified NimbusPost carriers, backed by free replacement or refund if damaged in transit.',
        },
      ],
    },
  },
  'how-it-works': {
    slug: 'how-it-works',
    title: 'How It Works',
    subtitle: "From the creator's workbench to your doorstep — the 5-step journey behind every handcrafted order.",
    isPublished: true,
    seoTitle: 'How It Works — Handcrafted From Studio to Doorstep | ArtisansKart',
    seoDescription:
      'Learn how ArtisansKart works. From individual Indian maker studios to protective packaging and pan-India courier delivery.',
    content: {
      heroBadge: 'Transparent Process',
      heroTitle: 'How It Works',
      heroSubtitle: "From the creator's workbench to your doorstep — the 5-step journey behind every handcrafted order.",
      steps: [
        {
          n: '01',
          title: 'Discover Independent Makers',
          description:
            'Browse authentic crochet, ceramics, paintings, accessories, and handmade gifts crafted individually by verified studios across India.',
        },
        {
          n: '02',
          title: 'Fair Maker Economics',
          description:
            'Makers are structured to receive 90% of their agreed base price (per finalized commercial terms), with retail markup, packaging, and shipping kept transparent.',
        },
        {
          n: '03',
          title: 'Crafted After Order',
          description:
            "Your order goes directly to the creator's studio to craft and finish within 2–4 working days without middlemen warehousing.",
        },
        {
          n: '04',
          title: 'Protective Packaging',
          description:
            'Every craft is wrapped in protective biodegradable and recyclable cushioning so delicate items travel safely across India.',
        },
        {
          n: '05',
          title: 'Tracked Doorstep Delivery',
          description:
            'Orders ship with verified partner couriers via NimbusPost and live reference tracking at artisanskart.in/track.',
        },
      ],
      faqs: [
        {
          question: 'How long does made-on-demand production take?',
          answer:
            'Because pieces are handcrafted individually by independent artisans, studio preparation typically takes 2 to 4 working days before dispatch. You can track live crafting and courier milestones anytime using your Order Number.',
        },
        {
          question: 'How are makers compensated on ArtisansKart?',
          answer:
            'Under our transparent commercial policy, makers receive 90% of their agreed base price, subject to the finalized commercial agreement. Customer retail prices account for platform margin, protective packaging, shipping, and gateway/promo costs.',
        },
        {
          question: 'What happens if a ceramic or delicate craft arrives damaged?',
          answer:
            'We pack parcels with protective cushioning, and if any item arrives broken or damaged in transit, report it within 48 hours with unboxing photos for a free studio remake or 100% refund.',
        },
        {
          question: 'How does shipping and order tracking work?',
          answer:
            'All orders ship via NimbusPost courier partners (Delhivery, BlueDart, India Post). Shipping thresholds and courier fees are transparently shown at checkout.',
        },
      ],
    },
  },
  contact: {
    slug: 'contact',
    title: 'Direct Channels & Inquiries',
    subtitle:
      'Connect directly with our dedicated buyer support team or initiate an artisan atelier partnership. Inquiries are handled by human studio coordinators.',
    isPublished: true,
    seoTitle: 'Contact Us & Artisan Guild Partnerships | ArtisansKart',
    seoDescription:
      'Contact ArtisansKart for customer support, order tracking, and artisan studio partnerships.',
    content: {
      heroBadge: 'Artisan Concierge · Pan-India Studio Network',
      heroTitle: 'Direct Channels & Inquiries',
      heroSubtitle:
        'Connect directly with our dedicated buyer support team or initiate an artisan atelier partnership. Inquiries are handled by human studio coordinators.',
      contactHours: 'Monday – Saturday (9:00 AM – 6:00 PM IST)',
      responseTime: 'Average reply time under 4 hours (9 AM – 6 PM IST)',
      supportNote: 'Studio 4B, Artisan Enclave, Delhi 110007, India',
    },
  },
  'shipping-policy': {
    slug: 'shipping-policy',
    title: 'Shipping & Delivery Policy',
    subtitle: 'Pan-India courier shipping rates, made-on-demand crafting timelines, and protective packaging details.',
    isPublished: true,
    seoTitle: 'Shipping & Delivery Policy | ArtisansKart',
    seoDescription: 'Pan-India courier shipping rates and protective packaging details for ArtisansKart.',
    content: {
      heroTitle: 'Shipping & Delivery Policy',
      effectiveDate: 'December 2026',
      highlights: [
        {
          title: '1. Made-On-Demand Crafting Lead Time',
          description:
            'Most crafts listed on ArtisansKart are handcrafted on order by independent artisans. Studio preparation and finishing typically take 2 to 4 working days before courier dispatch.',
        },
        {
          title: '2. Pan-India Courier Network & Delivery Timelines',
          description:
            'Once packed and measured, parcels are dispatched through NimbusPost courier partners including Delhivery, BlueDart, and India Post depending on PIN code serviceability. Metro deliveries generally arrive within 3 to 5 business days post-dispatch.',
        },
        {
          title: '3. Transparent Shipping & Packaging Fees',
          description:
            'Standard pan-India courier shipping is ₹49 on orders up to ₹499, and FREE on orders above ₹499. A ₹30 protective packaging fee applies to physical craft parcels to fund shock-resistant, eco-conscious wrapping.',
        },
        {
          title: '4. Order Tracking & Delivery Verification',
          description:
            'An Air Waybill (AWB) tracking number is assigned upon courier booking. Track every milestone anytime at /track using your order number or AWB.',
        },
      ],
    },
  },
  'returns-refund-policy': {
    slug: 'returns-refund-policy',
    title: 'Returns & Refund Policy',
    subtitle: 'Return, transit damage replacement, and Razorpay refund timelines for authentic handmade products.',
    isPublished: true,
    seoTitle: 'Returns & Refund Policy | ArtisansKart',
    seoDescription: 'ArtisansKart return, transit damage replacement, and Razorpay refund timelines.',
    content: {
      heroTitle: 'Returns & Refund Policy',
      effectiveDate: 'December 2026',
      highlights: [
        {
          title: '1. Handmade Authenticity & Final Sale',
          description:
            'Because pieces are handcrafted individually by independent makers, subtle organic variations in glaze, brush texture, or weave are natural hallmarks of authentic handwork.',
        },
        {
          title: '2. Transit Damage or Incorrect Item Guarantee',
          description:
            'If your craft arrives broken, damaged during courier transit, or significantly different from your order specification, we guarantee an immediate free remake from the artisan studio or a 100% refund.',
        },
        {
          title: '3. How to Claim Within 48 Hours',
          description:
            'Please email hello@artisanskart.in or submit a ticket via our Contact page within 48 hours of delivery with your Order Number and clear photographs or an unboxing video.',
        },
        {
          title: '4. Refund Processing Timeline',
          description:
            'Approved refunds are initiated back to your original Razorpay payment source within 2 business days and typically reflect within 5 to 7 working days.',
        },
      ],
    },
  },
  'cancellation-policy': {
    slug: 'cancellation-policy',
    title: 'Order Cancellation Policy',
    subtitle: 'When and how handmade orders can be cancelled prior to artisan crafting or courier dispatch.',
    isPublished: true,
    seoTitle: 'Order Cancellation Policy | ArtisansKart',
    seoDescription: 'Order cancellation rules on ArtisansKart.',
    content: {
      heroTitle: 'Order Cancellation Policy',
      effectiveDate: 'December 2026',
      highlights: [
        {
          title: '1. Cancellation Window Before Production Begins',
          description:
            'You may request a full cancellation before the independent maker accepts the order or commences crafting. Once handcrafted production or courier dispatch has begun, orders cannot be cancelled.',
        },
        {
          title: '2. Maker-Initiated Decline or Delay',
          description:
            'If an independent artisan declines an order due to material unavailability or workshop capacity limits, ArtisansKart either reassigns (with your consent) or triggers a full automatic refund.',
        },
        {
          title: '3. Requesting a Cancellation',
          description:
            'Write to hello@artisanskart.in with your Order Number immediately after checkout so our team can halt studio allocation before crafting starts.',
        },
      ],
    },
  },
  'privacy-policy': {
    slug: 'privacy-policy',
    title: 'Privacy Policy',
    subtitle: 'How ArtisansKart collects, protects, and uses customer and maker data under Indian digital privacy standards.',
    isPublished: true,
    seoTitle: 'Privacy Policy | ArtisansKart',
    seoDescription: 'How ArtisansKart protects customer and maker data.',
    content: {
      heroTitle: 'Privacy Policy',
      effectiveDate: 'December 2026',
      highlights: [
        {
          title: '1. Information We Collect',
          description:
            'When you place an order or sign in via Google OAuth, we collect only the details necessary for authentication, fulfillment, and courier shipping: your name, email address, delivery phone number, shipping address, and order items.',
        },
        {
          title: '2. Payment Security',
          description:
            'All payments are processed securely through Razorpay. ArtisansKart never collects, processes, or stores your raw debit/credit card numbers, CVV, or UPI PINs on our servers.',
        },
        {
          title: '3. Data Masking & Access Control',
          description:
            'Guest order tracking links mask full street addresses, personal emails, and phone numbers unless accessed by the authenticated order owner, assigned maker, or verified administrator.',
        },
        {
          title: '4. Sharing With Fulfillment Partners',
          description:
            'Delivery details are shared strictly with the assigned artisan studio and NimbusPost courier carriers solely to pack and deliver your order.',
        },
      ],
    },
  },
  'terms-and-conditions': {
    slug: 'terms-and-conditions',
    title: 'Terms & Conditions',
    subtitle: 'Terms of use, maker fair-compensation policy, pricing transparency, and intellectual property terms.',
    isPublished: true,
    seoTitle: 'Terms & Conditions | ArtisansKart',
    seoDescription: 'ArtisansKart marketplace terms of service and policies.',
    content: {
      heroTitle: 'Terms & Conditions',
      effectiveDate: 'December 2026',
      highlights: [
        {
          title: '1. Platform Role & Handmade Originals',
          description:
            'ArtisansKart (artisanskart.in) operates an Indian online marketplace connecting verified independent artisans and creative studios directly with buyers across India.',
        },
        {
          title: '2. Maker Fair Compensation & Commercial Pricing Policy',
          description:
            'Under our creator-first agreement, makers receive 90% of their agreed base price, subject to the finalized commercial agreement. Retail storefront prices may transparently incorporate platform margin, protective packaging, courier shipping, payment gateway fees, and promotional discounts.',
        },
        {
          title: '3. Orders, Payments & Verification',
          description:
            'Orders are confirmed only after cryptographic Razorpay payment verification and database persistence.',
        },
        {
          title: '4. Intellectual Property',
          description:
            'Original artworks, designs, ceramics, and studio photography uploaded by independent creators remain the creative work of their respective makers.',
        },
      ],
    },
  },
};

export const BLOCKED_TEST_COUPON_CODES = new Set([
  'RAZORPAYTEST',
  'RAZORPAY1',
  'TEST100',
  'FREE100',
  'TEST1',
  'TEST',
  'FREETEST',
  'BYPASS',
]);

export function isBlockedTestCoupon(code: unknown, rawCoupon?: any): boolean {
  const clean = String(code || '').trim().toUpperCase();
  if (!clean) return false;
  if (BLOCKED_TEST_COUPON_CODES.has(clean)) return true;
  if (rawCoupon && (Boolean(rawCoupon.isTestCoupon) || Boolean(rawCoupon.is_test_coupon))) return true;
  if (rawCoupon && (rawCoupon.discountType === 'token_1' || rawCoupon.discount_type === 'token_1')) return true;
  return false;
}

export const DEFAULT_COUPONS: CouponItem[] = [
  {
    id: 'cpn_welcome10',
    code: 'WELCOME10',
    description: '10% creator welcome discount (up to ₹100 off)',
    discountType: 'percentage',
    discountValue: 10,
    minOrderAmount: 499,
    maxDiscountAmount: 100,
    waivePackaging: false,
    waiveShipping: false,
    isActive: true,
    timesUsed: 0,
  },
  {
    id: 'cpn_creator50',
    code: 'CREATOR50',
    description: 'Flat ₹50 handcrafted support discount',
    discountType: 'flat',
    discountValue: 50,
    minOrderAmount: 399,
    maxDiscountAmount: 50,
    waivePackaging: false,
    waiveShipping: false,
    isActive: true,
    timesUsed: 0,
  },
  {
    id: 'cpn_handmade15',
    code: 'HANDMADE15',
    description: '15% Handmade Patron discount (up to ₹200 off)',
    discountType: 'percentage',
    discountValue: 15,
    minOrderAmount: 999,
    maxDiscountAmount: 200,
    waivePackaging: false,
    waiveShipping: false,
    isActive: true,
    timesUsed: 0,
  },
  {
    id: 'cpn_maker10',
    code: 'MAKER10',
    description: '10% Independent Maker discount (up to ₹100 off)',
    discountType: 'percentage',
    discountValue: 10,
    minOrderAmount: 299,
    maxDiscountAmount: 100,
    waivePackaging: false,
    waiveShipping: false,
    isActive: true,
    timesUsed: 0,
  },
  {
    id: 'cpn_firstcraft',
    code: 'FIRSTCRAFT',
    description: 'Flat ₹50 First craft promotion',
    discountType: 'flat',
    discountValue: 50,
    minOrderAmount: 349,
    maxDiscountAmount: 50,
    waivePackaging: false,
    waiveShipping: false,
    isActive: true,
    timesUsed: 0,
  },
];

const SETTINGS_CACHE_TTL_MS = 15_000;
const CACHEABLE_SETTING_KEYS = new Set([
  'website_settings_v1',
  'maker_profiles_ext_v1',
  'platform_settings',
  'coupons_v1',
]);
const settingKeyCache = new Map<string, { value: any; expiresAt: number }>();

export function invalidateSettingKeyCache(key?: string): void {
  if (key) {
    settingKeyCache.delete(key);
  } else {
    settingKeyCache.clear();
  }
}

export async function readSettingKey<T>(
  reader: SupabaseClient,
  key: string,
  fallback: T
): Promise<T> {
  if (CACHEABLE_SETTING_KEYS.has(key)) {
    const cached = settingKeyCache.get(key);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.value as T;
    }
  }
  try {
    const { data, error } = await reader
      .from('site_settings')
      .select('value')
      .eq('key', key)
      .maybeSingle();
    if (!error && data?.value !== undefined && data?.value !== null) {
      if (CACHEABLE_SETTING_KEYS.has(key)) {
        settingKeyCache.set(key, { value: data.value, expiresAt: Date.now() + SETTINGS_CACHE_TTL_MS });
      }
      return data.value as T;
    }
  } catch {}
  return fallback;
}

export async function writeSettingKey(
  writer: SupabaseClient,
  key: string,
  value: any,
  description?: string
): Promise<{ ok: boolean; error?: string }> {
  try {
    const { error } = await writer
      .from('site_settings')
      .upsert(
        {
          key,
          value,
          ...(description ? { description } : {}),
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'key' }
      );
    if (error) return { ok: false, error: error.message };
    settingKeyCache.delete(key);
    return { ok: true };
  } catch (err: any) {
    return { ok: false, error: err?.message || 'Failed to save setting' };
  }
}

let cachedWebsiteSettings: { value: WebsiteSettings; expiresAt: number } | null = null;
let cachedCouponsList: { value: CouponItem[]; expiresAt: number } | null = null;

export async function loadWebsiteSettings(reader: SupabaseClient): Promise<WebsiteSettings> {
  if (cachedWebsiteSettings && cachedWebsiteSettings.expiresAt > Date.now()) {
    return cachedWebsiteSettings.value;
  }
  try {
    const { data, error } = await reader
      .from('website_settings')
      .select('*')
      .eq('id', 'default')
      .maybeSingle();

    if (!error && data) {
      const resolved: WebsiteSettings = {
        ...DEFAULT_WEBSITE_SETTINGS,
        siteName: data.site_name || DEFAULT_WEBSITE_SETTINGS.siteName,
        tagline: data.tagline || DEFAULT_WEBSITE_SETTINGS.tagline,
        logoUrl: data.logo_url || '',
        faviconUrl: data.favicon_url || '',
        supportEmail: data.support_email || DEFAULT_WEBSITE_SETTINGS.supportEmail,
        partnershipsEmail: data.partnerships_email || DEFAULT_WEBSITE_SETTINGS.partnershipsEmail,
        helplinePhone: data.helpline_phone || '',
        forwardingTargetEmail: data.forwarding_target_email || DEFAULT_WEBSITE_SETTINGS.forwardingTargetEmail,
        emailNotificationEnabled: data.email_notification_enabled !== false,
        autoReplyEnabled: Boolean(data.auto_reply_enabled),
        socialLinks: {
          ...DEFAULT_WEBSITE_SETTINGS.socialLinks,
          ...(data.social_links || {}),
        },
        currencySymbol: data.currency_symbol || '₹',
        currencyCode: data.currency_code || 'INR',
        shippingFee: Number(data.shipping_fee ?? 49),
        freeShippingThreshold: Number(data.free_shipping_threshold ?? 499),
        packagingFee: Number(data.packaging_fee ?? 30),
        codEnabled: Boolean(data.cod_enabled),
        razorpayDisplayEnabled: data.razorpay_display_enabled !== false,
        announcementBar: {
          ...DEFAULT_WEBSITE_SETTINGS.announcementBar,
          enabled: Boolean(data.announcement_enabled),
          message: data.announcement_text || DEFAULT_WEBSITE_SETTINGS.announcementBar.message,
          linkLabel: data.announcement_link_label || DEFAULT_WEBSITE_SETTINGS.announcementBar.linkLabel,
          linkPath: data.announcement_link_path || DEFAULT_WEBSITE_SETTINGS.announcementBar.linkPath,
        },
        maintenanceMode: {
          enabled: Boolean(data.maintenance_mode),
          message: data.maintenance_message || DEFAULT_WEBSITE_SETTINGS.maintenanceMode.message,
        },
        seo: {
          ...DEFAULT_WEBSITE_SETTINGS.seo,
          defaultTitle: data.seo_default_title || DEFAULT_WEBSITE_SETTINGS.seo.defaultTitle,
          defaultDescription: data.seo_default_description || DEFAULT_WEBSITE_SETTINGS.seo.defaultDescription,
          defaultOgImage: data.seo_default_og_image || DEFAULT_WEBSITE_SETTINGS.seo.defaultOgImage,
          googleAnalyticsId: data.google_analytics_id || '',
          googleSearchConsoleToken: data.google_search_console_token || '',
          robotsAllowIndex: data.robots_allow_index !== false,
        },
        updatedAt: data.updated_at,
      };
      cachedWebsiteSettings = { value: resolved, expiresAt: Date.now() + SETTINGS_CACHE_TTL_MS };
      return resolved;
    }
  } catch {}

  const fallbackStored = await readSettingKey<Partial<WebsiteSettings>>(
    reader,
    'website_settings_v1',
    {}
  );
  const fallbackResolved: WebsiteSettings = {
    ...DEFAULT_WEBSITE_SETTINGS,
    ...fallbackStored,
    socialLinks: {
      ...DEFAULT_WEBSITE_SETTINGS.socialLinks,
      ...(fallbackStored.socialLinks || {}),
    },
    announcementBar: {
      ...DEFAULT_WEBSITE_SETTINGS.announcementBar,
      ...(fallbackStored.announcementBar || {}),
    },
    maintenanceMode: {
      ...DEFAULT_WEBSITE_SETTINGS.maintenanceMode,
      ...(fallbackStored.maintenanceMode || {}),
    },
    seo: {
      ...DEFAULT_WEBSITE_SETTINGS.seo,
      ...(fallbackStored.seo || {}),
    },
  };
  cachedWebsiteSettings = { value: fallbackResolved, expiresAt: Date.now() + SETTINGS_CACHE_TTL_MS };
  return fallbackResolved;
}

export async function saveWebsiteSettings(
  writer: SupabaseClient,
  next: WebsiteSettings
): Promise<WebsiteSettings> {
  const normalized: WebsiteSettings = {
    ...DEFAULT_WEBSITE_SETTINGS,
    ...next,
    shippingFee: Math.max(0, Number(next.shippingFee ?? 49)),
    freeShippingThreshold: Math.max(0, Number(next.freeShippingThreshold ?? 499)),
    packagingFee: Math.max(0, Number(next.packagingFee ?? 30)),
    socialLinks: { ...DEFAULT_WEBSITE_SETTINGS.socialLinks, ...(next.socialLinks || {}) },
    announcementBar: { ...DEFAULT_WEBSITE_SETTINGS.announcementBar, ...(next.announcementBar || {}) },
    maintenanceMode: { ...DEFAULT_WEBSITE_SETTINGS.maintenanceMode, ...(next.maintenanceMode || {}) },
    seo: { ...DEFAULT_WEBSITE_SETTINGS.seo, ...(next.seo || {}) },
    updatedAt: new Date().toISOString(),
  };

  try {
    const { error } = await writer
      .from('website_settings')
      .upsert(
        {
          id: 'default',
          site_name: normalized.siteName,
          tagline: normalized.tagline,
          logo_url: normalized.logoUrl,
          favicon_url: normalized.faviconUrl,
          support_email: normalized.supportEmail,
          partnerships_email: normalized.partnershipsEmail,
          helpline_phone: normalized.helplinePhone,
          forwarding_target_email: normalized.forwardingTargetEmail,
          email_notification_enabled: normalized.emailNotificationEnabled,
          auto_reply_enabled: normalized.autoReplyEnabled,
          social_links: normalized.socialLinks,
          currency_symbol: normalized.currencySymbol,
          currency_code: normalized.currencyCode,
          shipping_fee: normalized.shippingFee,
          free_shipping_threshold: normalized.freeShippingThreshold,
          packaging_fee: normalized.packagingFee,
          cod_enabled: normalized.codEnabled,
          razorpay_display_enabled: normalized.razorpayDisplayEnabled,
          announcement_enabled: normalized.announcementBar.enabled,
          announcement_text: normalized.announcementBar.message,
          announcement_link_label: normalized.announcementBar.linkLabel,
          announcement_link_path: normalized.announcementBar.linkPath,
          maintenance_mode: normalized.maintenanceMode.enabled,
          maintenance_message: normalized.maintenanceMode.message,
          seo_default_title: normalized.seo.defaultTitle,
          seo_default_description: normalized.seo.defaultDescription,
          seo_default_og_image: normalized.seo.defaultOgImage,
          google_analytics_id: normalized.seo.googleAnalyticsId,
          google_search_console_token: normalized.seo.googleSearchConsoleToken,
          robots_allow_index: normalized.seo.robotsAllowIndex,
          updated_at: normalized.updatedAt,
        },
        { onConflict: 'id' }
      );
    if (error && !isMissingRelationError(error)) {
      throw new Error(error.message);
    }
  } catch (err: any) {
    if (!isMissingRelationError(err)) {
      console.warn('[WebsiteSettings Save Notice]:', err?.message || err);
    }
  }

  await writeSettingKey(
    writer,
    'website_settings_v1',
    normalized,
    'Global website settings, pricing rules, SEO, and contact forwarding configuration'
  );
  cachedWebsiteSettings = { value: normalized, expiresAt: Date.now() + SETTINGS_CACHE_TTL_MS };
  return normalized;
}

export async function loadHomepageConfig(reader: SupabaseClient): Promise<HomepageConfig> {
  // Always respect existing hero_section key if homepage_config_v1 hasn't synced yet
  const heroSetting = await readSettingKey<any>(reader, 'hero_section', null);
  const heroFromSetting: HeroContent = heroSetting
    ? {
        badgeText: heroSetting.badge_text || heroSetting.badgeText || DEFAULT_HERO_DATA.badgeText,
        headlineLine1: heroSetting.headline_line1 || heroSetting.headlineLine1 || DEFAULT_HERO_DATA.headlineLine1,
        headlineLine2: heroSetting.headline_line2 || heroSetting.headlineLine2 || DEFAULT_HERO_DATA.headlineLine2,
        headlineLine3: heroSetting.headline_line3 || heroSetting.headlineLine3 || '',
        subhead: heroSetting.subhead || DEFAULT_HERO_DATA.subhead,
        mainImage: heroSetting.main_image || heroSetting.mainImage || DEFAULT_HERO_DATA.mainImage,
        leftImage: heroSetting.left_image || heroSetting.leftImage || DEFAULT_HERO_DATA.leftImage,
        rightImage: heroSetting.right_image || heroSetting.rightImage || DEFAULT_HERO_DATA.rightImage,
        mainTag: heroSetting.main_tag || heroSetting.mainTag || DEFAULT_HERO_DATA.mainTag,
        leftTag: heroSetting.left_tag || heroSetting.leftTag || DEFAULT_HERO_DATA.leftTag,
        rightTag: heroSetting.right_tag || heroSetting.rightTag || DEFAULT_HERO_DATA.rightTag,
      }
    : DEFAULT_HERO_DATA;

  const stored = await readSettingKey<Partial<HomepageConfig> | null>(
    reader,
    'homepage_config_v1',
    null
  );

  let sections = stored?.sections || DEFAULT_HOMEPAGE_CONFIG.sections;
  try {
    const { data, error } = await reader
      .from('homepage_sections')
      .select('*')
      .order('sort_order', { ascending: true });
    if (!error && Array.isArray(data) && data.length > 0) {
      sections = data.map((s: any, idx: number) => ({
        id: s.section_key || s.id,
        title: s.title || s.section_key,
        subtitle: s.subtitle || '',
        enabled: s.is_enabled !== false,
        sortOrder: Number(s.sort_order ?? idx + 1),
      }));
    }
  } catch {}

  return {
    ...DEFAULT_HOMEPAGE_CONFIG,
    ...(stored || {}),
    hero: stored?.hero?.headlineLine1 ? stored.hero : heroFromSetting,
    sections,
  };
}

export async function saveHomepageConfig(
  writer: SupabaseClient,
  config: HomepageConfig
): Promise<HomepageConfig> {
  const normalized: HomepageConfig = {
    ...DEFAULT_HOMEPAGE_CONFIG,
    ...config,
    hero: { ...DEFAULT_HERO_DATA, ...(config.hero || {}) },
    promoBanners: Array.isArray(config.promoBanners) ? config.promoBanners : DEFAULT_HOMEPAGE_CONFIG.promoBanners,
    featuredCollectionIds: Array.isArray(config.featuredCollectionIds) ? config.featuredCollectionIds : [],
    featuredProductIds: Array.isArray(config.featuredProductIds) ? config.featuredProductIds.map(Number) : [],
    bestSellingProductIds: Array.isArray(config.bestSellingProductIds) ? config.bestSellingProductIds.map(Number) : [],
    newArrivalProductIds: Array.isArray(config.newArrivalProductIds) ? config.newArrivalProductIds.map(Number) : [],
    sections: Array.isArray(config.sections) && config.sections.length > 0 ? config.sections : DEFAULT_HOMEPAGE_CONFIG.sections,
    updatedAt: new Date().toISOString(),
  };

  // Keep legacy hero_section synchronized
  await writeSettingKey(writer, 'hero_section', {
    badge_text: normalized.hero.badgeText,
    headline_line1: normalized.hero.headlineLine1,
    headline_line2: normalized.hero.headlineLine2,
    headline_line3: normalized.hero.headlineLine3,
    subhead: normalized.hero.subhead,
    main_image: normalized.hero.mainImage,
    left_image: normalized.hero.leftImage,
    right_image: normalized.hero.rightImage,
    main_tag: normalized.hero.mainTag,
    left_tag: normalized.hero.leftTag,
    right_tag: normalized.hero.rightTag,
  });

  // Persist sections to normalized table if available
  try {
    for (const sec of normalized.sections) {
      const { error } = await writer
        .from('homepage_sections')
        .upsert(
          {
            id: sec.id,
            section_key: sec.id,
            title: sec.title,
            subtitle: sec.subtitle || '',
            is_enabled: sec.enabled !== false,
            sort_order: Number(sec.sortOrder || 0),
            updated_at: normalized.updatedAt,
          },
          { onConflict: 'section_key' }
        );
      if (error && isMissingRelationError(error)) break;
    }
  } catch {}

  await writeSettingKey(
    writer,
    'homepage_config_v1',
    normalized,
    'Master Admin Homepage Editor configuration'
  );
  return normalized;
}

export async function loadNavigationLinks(reader: SupabaseClient): Promise<NavigationLinkItem[]> {
  try {
    const { data, error } = await reader
      .from('navigation_links')
      .select('*')
      .order('sort_order', { ascending: true });
    if (!error && Array.isArray(data) && data.length > 0) {
      return data.map((row: any, idx: number) => ({
        id: String(row.id),
        location: (row.location || 'header') as NavigationLinkItem['location'],
        label: row.label,
        path: row.path,
        isExternal: Boolean(row.is_external),
        isEnabled: row.is_enabled !== false,
        sortOrder: Number(row.sort_order ?? idx + 1),
      }));
    }
  } catch {}

  const stored = await readSettingKey<NavigationLinkItem[] | null>(
    reader,
    'navigation_links_v1',
    null
  );
  if (Array.isArray(stored) && stored.length > 0) return stored;
  return DEFAULT_NAVIGATION_LINKS;
}

export async function saveNavigationLinks(
  writer: SupabaseClient,
  links: NavigationLinkItem[]
): Promise<NavigationLinkItem[]> {
  const cleanLinks = (Array.isArray(links) ? links : []).map((l, idx) => ({
    id: l.id || `nav_${Date.now()}_${idx}`,
    location: l.location || 'header',
    label: String(l.label || '').trim(),
    path: String(l.path || '/').trim(),
    isExternal: Boolean(l.isExternal),
    isEnabled: l.isEnabled !== false,
    sortOrder: Number(l.sortOrder ?? idx + 1),
  })).filter((l) => l.label.length > 0);

  try {
    const { error: checkErr } = await writer.from('navigation_links').select('id').limit(1);
    if (!checkErr) {
      const existingIds = cleanLinks.map((l) => l.id);
      if (existingIds.length > 0) {
        await writer.from('navigation_links').delete().not('id', 'in', `(${existingIds.map((id) => `"${id.replace(/"/g, '')}"`).join(',')})`);
      }
      await writer.from('navigation_links').upsert(
        cleanLinks.map((l) => ({
          id: l.id,
          location: l.location,
          label: l.label,
          path: l.path,
          is_external: l.isExternal,
          is_enabled: l.isEnabled,
          sort_order: l.sortOrder,
          updated_at: new Date().toISOString(),
        })),
        { onConflict: 'id' }
      );
    }
  } catch {}

  await writeSettingKey(writer, 'navigation_links_v1', cleanLinks, 'Header and footer navigation links');
  return cleanLinks;
}

export async function loadCategoriesList(reader: SupabaseClient): Promise<CategoryItem[]> {
  try {
    const { data, error } = await reader
      .from('categories')
      .select('*')
      .order('sort_order', { ascending: true });
    if (!error && Array.isArray(data) && data.length > 0) {
      return data.map((row: any, idx: number) => ({
        id: String(row.id),
        name: row.name || 'Category',
        slug: row.slug || String(row.name || '').toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        description: row.description || '',
        imageUrl: row.image_url || '',
        isActive: row.is_active !== false,
        isFeatured: row.is_featured !== false,
        sortOrder: Number(row.sort_order ?? idx + 1),
        createdAt: row.created_at,
        updatedAt: row.updated_at,
      }));
    }
  } catch {}

  const stored = await readSettingKey<CategoryItem[] | null>(reader, 'categories_v1', null);
  if (Array.isArray(stored) && stored.length > 0) return stored;
  return DEFAULT_CATEGORIES;
}

export async function saveCategoriesList(
  writer: SupabaseClient,
  categories: CategoryItem[]
): Promise<CategoryItem[]> {
  const clean = categories.map((c, idx) => ({
    id: c.id || `cat_${Date.now()}_${idx}`,
    name: String(c.name || '').trim(),
    slug:
      String(c.slug || '')
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, '-') || `cat-${idx + 1}`,
    description: c.description || '',
    imageUrl: c.imageUrl || '',
    isActive: c.isActive !== false,
    isFeatured: c.isFeatured !== false,
    sortOrder: Number(c.sortOrder ?? idx + 1),
    updatedAt: new Date().toISOString(),
  }));

  try {
    const { error: checkErr } = await writer.from('categories').select('id').limit(1);
    if (!checkErr) {
      // Only sync UUID/text compatible rows if id is UUID or table uses text
      for (const c of clean) {
        await writer
          .from('categories')
          .upsert(
            {
              name: c.name,
              slug: c.slug,
              description: c.description,
              image_url: c.imageUrl,
              is_active: c.isActive,
              is_featured: c.isFeatured,
              sort_order: c.sortOrder,
              updated_at: c.updatedAt,
            },
            { onConflict: 'slug' }
          );
      }
    }
  } catch {}

  await writeSettingKey(writer, 'categories_v1', clean, 'Storefront product categories');
  return clean;
}

const VALID_COL_POSITIONS = new Set(['center', 'top', 'bottom', 'left', 'right']);
const VALID_COL_RATIOS = new Set(['4/3', '16/10', '3/2', '1/1', '16/9']);
const VALID_COL_LAYOUTS = new Set(['editorial', 'single', 'split', 'grid']);

function isSafeMediaUrl(url: string): boolean {
  const s = url.trim();
  if (!s) return false;
  if (s.startsWith('/') && !s.startsWith('//')) return true;
  if (s.startsWith('data:image/')) return true;
  try {
    const parsed = new URL(s);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function normalizeCollectionGallery(c: Partial<CollectionItem>): {
  coverImage: string;
  featuredImage: string;
  img1: string;
  img2: string;
  img3: string;
  galleryImages: string[];
  imagePosition: CollectionItem['imagePosition'];
  aspectRatio: CollectionItem['aspectRatio'];
  imageLayout: CollectionItem['imageLayout'];
} {
  const hasExplicitGallery = Array.isArray(c.galleryImages);
  const rawList = hasExplicitGallery
    ? c.galleryImages!
    : [c.coverImage, c.featuredImage, c.img1, c.img2, c.img3];

  const seen = new Set<string>();
  const galleryImages: string[] = [];
  for (const item of rawList) {
    const url = typeof item === 'string' ? item.trim() : '';
    if (url && isSafeMediaUrl(url) && !seen.has(url)) {
      seen.add(url);
      galleryImages.push(url);
      if (galleryImages.length >= 10) break;
    }
  }

  const explicitCover = typeof c.coverImage === 'string' ? c.coverImage.trim() : '';
  const coverImage = hasExplicitGallery
    ? galleryImages[0] || (explicitCover && isSafeMediaUrl(explicitCover) ? explicitCover : '')
    : (explicitCover && isSafeMediaUrl(explicitCover) ? explicitCover : '') ||
      (typeof c.featuredImage === 'string' && isSafeMediaUrl(c.featuredImage.trim()) ? c.featuredImage.trim() : '') ||
      galleryImages[0] ||
      '';

  if (coverImage && !seen.has(coverImage)) {
    galleryImages.unshift(coverImage);
  }

  return {
    coverImage,
    featuredImage: coverImage,
    img1: galleryImages[0] || coverImage || '',
    img2: galleryImages[1] || '',
    img3: galleryImages[2] || '',
    galleryImages,
    imagePosition: VALID_COL_POSITIONS.has(String(c.imagePosition || ''))
      ? (c.imagePosition as CollectionItem['imagePosition'])
      : 'center',
    aspectRatio: VALID_COL_RATIOS.has(String(c.aspectRatio || ''))
      ? (c.aspectRatio as CollectionItem['aspectRatio'])
      : '4/3',
    imageLayout: VALID_COL_LAYOUTS.has(String(c.imageLayout || ''))
      ? (c.imageLayout as CollectionItem['imageLayout'])
      : 'editorial',
  };
}

export async function loadCollectionsList(reader: SupabaseClient): Promise<CollectionItem[]> {
  let tableCols: CollectionItem[] | null = null;
  const stored = await readSettingKey<CollectionItem[] | null>(reader, 'collections_v1', null);
  const storedById = new Map<string, CollectionItem>();
  if (Array.isArray(stored)) {
    stored.forEach((item) => {
      if (item?.id) storedById.set(String(item.id), item);
    });
  }

  try {
    const { data, error } = await reader
      .from('collections')
      .select('*')
      .order('sort_order', { ascending: true });
    if (!error && Array.isArray(data) && data.length > 0) {
      tableCols = data.map((row: any, idx: number) => {
        const meta = storedById.get(String(row.id));
        const base: CollectionItem = {
          id: row.id,
          n: meta?.n || String(idx + 1).padStart(2, '0'),
          slug: row.slug,
          cat: row.cat_label || row.category_name || 'Handcrafted',
          category: row.category_name || 'Handicrafts',
          title: row.title,
          desc: row.description || '',
          published: row.is_published !== false,
          isFeaturedHome: row.is_featured_home !== false,
          featuredImage: row.cover_image || row.img1 || '',
          coverImage: row.cover_image || row.img1 || '',
          img1: row.img1 || row.cover_image || '',
          img2: row.img2 || '',
          img3: row.img3 || '',
          galleryImages: meta?.galleryImages,
          imagePosition: meta?.imagePosition,
          aspectRatio: meta?.aspectRatio,
          imageLayout: meta?.imageLayout,
          sortOrder: Number(row.sort_order ?? idx + 1),
          productIds: Array.isArray(row.product_ids) ? row.product_ids.map(Number) : [],
          seoTitle: row.seo_title || '',
          seoDescription: row.seo_description || '',
          createdAt: row.created_at,
          updatedAt: row.updated_at,
        };
        return {
          ...base,
          ...normalizeCollectionGallery(base),
        };
      });
    }
  } catch {}

  if (tableCols && tableCols.length > 0) return tableCols;

  if (Array.isArray(stored) && stored.length > 0) {
    return stored.map((c, idx) => ({
      ...c,
      n: c.n || String(idx + 1).padStart(2, '0'),
      slug:
        c.slug ||
        String(c.title || c.id || '')
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)/g, ''),
      ...normalizeCollectionGallery(c),
      isFeaturedHome: c.isFeaturedHome !== false,
      sortOrder: Number(c.sortOrder ?? idx + 1),
      productIds: Array.isArray(c.productIds) ? c.productIds.map(Number) : [],
    }));
  }

  return DEFAULT_COLLECTIONS.map((c) => ({
    ...c,
    ...normalizeCollectionGallery(c),
  }));
}

export async function saveCollectionsList(
  writer: SupabaseClient,
  cols: CollectionItem[]
): Promise<CollectionItem[]> {
  const cleanCols = cols.map((c, idx) => {
    const media = normalizeCollectionGallery(c);
    return {
      ...c,
      id: c.id || `col_${Date.now()}_${idx}`,
      n: c.n?.trim() || String(idx + 1).padStart(2, '0'),
      slug:
        c.slug ||
        String(c.title || '')
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)/g, '') ||
        `collection-${idx + 1}`,
      cat: c.cat || c.category || 'Handcrafted',
      category: c.category || c.cat || 'Handicrafts',
      title: String(c.title || '').trim(),
      desc: String(c.desc || '').trim(),
      published: c.published !== false,
      isFeaturedHome: c.isFeaturedHome !== false,
      ...media,
      sortOrder: idx + 1,
      productIds: Array.isArray(c.productIds) ? c.productIds.map(Number).filter(Number.isFinite) : [],
      seoTitle: c.seoTitle || '',
      seoDescription: c.seoDescription || '',
      updatedAt: new Date().toISOString(),
    };
  });

  try {
    const { error: checkErr } = await writer.from('collections').select('id').limit(1);
    if (!checkErr) {
      const ids = cleanCols.map((c) => c.id);
      const { data: existingRows } = await writer.from('collections').select('id');
      if (Array.isArray(existingRows)) {
        for (const row of existingRows) {
          if (!ids.includes(String(row.id))) {
            await writer.from('collections').delete().eq('id', row.id);
          }
        }
      }
      await writer.from('collections').upsert(
        cleanCols.map((c) => ({
          id: c.id,
          slug: c.slug,
          title: c.title,
          cat_label: c.cat,
          category_name: c.category,
          description: c.desc,
          cover_image: c.coverImage,
          img1: c.img1,
          img2: c.img2,
          img3: c.img3,
          is_published: c.published !== false,
          is_featured_home: c.isFeaturedHome !== false,
          sort_order: c.sortOrder,
          product_ids: c.productIds,
          seo_title: c.seoTitle,
          seo_description: c.seoDescription,
          updated_at: c.updatedAt,
        })),
        { onConflict: 'id' }
      );
    }
  } catch {}

  await writeSettingKey(writer, 'collections_v1', cleanCols, 'Marketplace curated collections');
  return cleanCols;
}

export async function loadAllCmsPages(reader: SupabaseClient): Promise<Record<string, CmsPageRecord>> {
  const merged: Record<string, CmsPageRecord> = { ...DEFAULT_CMS_PAGES };

  const storedMap = await readSettingKey<Record<string, CmsPageRecord> | null>(
    reader,
    'cms_pages_v1',
    null
  );
  if (storedMap && typeof storedMap === 'object') {
    for (const [slug, rec] of Object.entries(storedMap)) {
      if (rec && typeof rec === 'object') {
        merged[slug] = { ...(merged[slug] || {}), ...rec, slug };
      }
    }
  }

  try {
    const { data, error } = await reader.from('cms_pages').select('*');
    if (!error && Array.isArray(data)) {
      for (const row of data) {
        const slug = String(row.slug);
        merged[slug] = {
          ...(merged[slug] || {}),
          slug,
          title: row.title || merged[slug]?.title || slug,
          subtitle: row.subtitle || merged[slug]?.subtitle || '',
          content: (row.content_json && Object.keys(row.content_json).length > 0
            ? row.content_json
            : merged[slug]?.content) || {},
          draftContent: row.draft_content_json || undefined,
          isPublished: row.is_published !== false,
          seoTitle: row.seo_title || merged[slug]?.seoTitle || '',
          seoDescription: row.seo_description || merged[slug]?.seoDescription || '',
          updatedBy: row.updated_by || '',
          updatedAt: row.updated_at,
        };
      }
    }
  } catch {}

  return merged;
}

export async function saveCmsPageRecord(
  writer: SupabaseClient,
  slug: string,
  page: CmsPageRecord
): Promise<CmsPageRecord> {
  const existingAll = await loadAllCmsPages(writer);
  const record: CmsPageRecord = {
    ...(existingAll[slug] || {}),
    ...page,
    slug,
    updatedAt: new Date().toISOString(),
  };

  try {
    const { error } = await writer
      .from('cms_pages')
      .upsert(
        {
          slug,
          title: record.title,
          subtitle: record.subtitle || '',
          content_json: record.content || {},
          draft_content_json: record.draftContent || {},
          is_published: record.isPublished !== false,
          seo_title: record.seoTitle || '',
          seo_description: record.seoDescription || '',
          updated_by: record.updatedBy || '',
          updated_at: record.updatedAt,
        },
        { onConflict: 'slug' }
      );
    if (error && !isMissingRelationError(error)) {
      console.warn('[cms_pages upsert warning]:', error.message);
    }
  } catch {}

  const nextMap = { ...existingAll, [slug]: record };
  await writeSettingKey(writer, 'cms_pages_v1', nextMap, 'Editable website CMS pages');
  return record;
}

function normalizeSafeCoupon(raw: any, idx = 0): CouponItem {
  const discountType: 'percentage' | 'flat' = raw?.discountType === 'flat' || raw?.discount_type === 'flat' ? 'flat' : 'percentage';
  const rawVal = Math.max(0, Number(raw?.discountValue ?? raw?.discount_value ?? 0));
  const discountValue = discountType === 'percentage' ? Math.min(90, rawVal) : rawVal;
  const maxRaw = raw?.maxDiscountAmount ?? raw?.max_discount_amount;
  const usageRaw = raw?.usageLimit ?? raw?.usage_limit;
  return {
    id: String(raw?.id || raw?.code || `cpn_${Date.now()}_${idx}`),
    code: String(raw?.code || '').trim().toUpperCase(),
    description: String(raw?.description || '').trim(),
    discountType,
    discountValue,
    minOrderAmount: Math.max(0, Number(raw?.minOrderAmount ?? raw?.min_order_amount ?? 0)),
    maxDiscountAmount: maxRaw != null && Number(maxRaw) > 0 ? Number(maxRaw) : null,
    waivePackaging: Boolean(raw?.waivePackaging ?? raw?.waive_packaging),
    waiveShipping: Boolean(raw?.waiveShipping ?? raw?.waive_shipping),
    isActive: (raw?.isActive ?? raw?.is_active) !== false,
    startDate: raw?.startDate || raw?.start_date || undefined,
    expiryDate: raw?.expiryDate || raw?.expiry_date || undefined,
    usageLimit: usageRaw != null && Number(usageRaw) > 0 ? Number(usageRaw) : null,
    timesUsed: Math.max(0, Number(raw?.timesUsed ?? raw?.times_used ?? 0)),
    createdAt: raw?.createdAt || raw?.created_at || new Date().toISOString(),
  };
}

export async function loadCouponsList(reader: SupabaseClient): Promise<CouponItem[]> {
  if (cachedCouponsList && cachedCouponsList.expiresAt > Date.now()) {
    return cachedCouponsList.value;
  }
  try {
    const { data, error } = await reader
      .from('coupons')
      .select('*')
      .order('created_at', { ascending: false });
    if (!error && Array.isArray(data) && data.length > 0) {
      const list = data
        .filter((row: any) => !isBlockedTestCoupon(row.code, row))
        .map((row: any, idx: number) => normalizeSafeCoupon(row, idx))
        .filter((c) => c.code.length > 0);
      cachedCouponsList = { value: list, expiresAt: Date.now() + SETTINGS_CACHE_TTL_MS };
      return list;
    }
  } catch {}

  const stored = await readSettingKey<CouponItem[] | null>(reader, 'coupons_v1', null);
  if (Array.isArray(stored) && stored.length > 0) {
    const list = stored
      .filter((c: any) => !isBlockedTestCoupon(c?.code, c))
      .map((c: any, idx: number) => normalizeSafeCoupon(c, idx))
      .filter((c) => c.code.length > 0);
    cachedCouponsList = { value: list, expiresAt: Date.now() + SETTINGS_CACHE_TTL_MS };
    return list;
  }
  return DEFAULT_COUPONS;
}

export async function saveCouponsList(
  writer: SupabaseClient,
  coupons: CouponItem[]
): Promise<CouponItem[]> {
  const clean = coupons
    .filter((c: any) => !isBlockedTestCoupon(c?.code, c))
    .map((c, idx) => normalizeSafeCoupon(c, idx))
    .filter((c) => c.code.length > 0);

  try {
    const { error: checkErr } = await writer.from('coupons').select('code').limit(1);
    if (!checkErr) {
      for (const c of clean) {
        await writer
          .from('coupons')
          .upsert(
            {
              code: c.code,
              description: c.description || '',
              discount_type: c.discountType,
              discount_value: c.discountValue,
              min_order_amount: c.minOrderAmount,
              max_discount_amount: c.maxDiscountAmount,
              waive_packaging: c.waivePackaging,
              waive_shipping: c.waiveShipping,
              is_test_coupon: false,
              is_active: c.isActive,
              start_date: c.startDate || null,
              expiry_date: c.expiryDate || null,
              usage_limit: c.usageLimit ?? null,
              times_used: c.timesUsed ?? 0,
            },
            { onConflict: 'code' }
          );
      }
    }
  } catch {}

  await writeSettingKey(writer, 'coupons_v1', clean, 'Promotional coupons');
  cachedCouponsList = { value: clean, expiresAt: Date.now() + SETTINGS_CACHE_TTL_MS };
  return clean;
}

export async function purgeBlockedTestCoupons(writer: SupabaseClient): Promise<void> {
  cachedCouponsList = null;
  const blockedCodes = Array.from(BLOCKED_TEST_COUPON_CODES);
  try {
    await writer.from('coupons').delete().in('code', blockedCodes);
    await writer.from('coupons').delete().eq('is_test_coupon', true);
    await writer.from('coupons').delete().eq('discount_type', 'token_1');
  } catch {}

  try {
    const stored = await readSettingKey<any[] | null>(writer, 'coupons_v1', null);
    if (Array.isArray(stored)) {
      const filtered = stored
        .filter((c) => !isBlockedTestCoupon(c?.code, c))
        .map((c, idx) => normalizeSafeCoupon(c, idx));
      if (filtered.length !== stored.length) {
        await writeSettingKey(writer, 'coupons_v1', filtered, 'Promotional coupons');
      }
    }
  } catch {}
}

export async function incrementCouponUsage(writer: SupabaseClient, rawCode: string): Promise<void> {
  cachedCouponsList = null;
  const cleanCode = String(rawCode || '').trim().toUpperCase();
  if (!cleanCode || isBlockedTestCoupon(cleanCode)) return;

  try {
    const { data: row } = await writer
      .from('coupons')
      .select('code, times_used')
      .eq('code', cleanCode)
      .maybeSingle();
    if (row) {
      await writer
        .from('coupons')
        .update({ times_used: Number(row.times_used || 0) + 1 })
        .eq('code', cleanCode);
    }
  } catch {}

  try {
    const stored = await readSettingKey<CouponItem[] | null>(writer, 'coupons_v1', null);
    if (Array.isArray(stored)) {
      let changed = false;
      const updated = stored.map((c) => {
        if (String(c.code || '').toUpperCase() === cleanCode) {
          changed = true;
          return { ...c, timesUsed: Number(c.timesUsed || 0) + 1 };
        }
        return c;
      });
      if (changed) {
        await writeSettingKey(writer, 'coupons_v1', updated, 'Promotional coupons');
      }
    }
  } catch {}
}

export async function loadMediaAssets(reader: SupabaseClient): Promise<MediaAssetItem[]> {
  try {
    const { data, error } = await reader
      .from('media_assets')
      .select('*')
      .order('created_at', { ascending: false });
    if (!error && Array.isArray(data)) {
      return data.map((row: any) => ({
        id: String(row.id),
        bucket: row.bucket || 'cms-assets',
        storagePath: row.storage_path,
        publicUrl: row.public_url,
        fileName: row.file_name,
        mimeType: row.mime_type || 'image/jpeg',
        sizeBytes: Number(row.size_bytes || 0),
        folder: row.folder || 'general',
        altText: row.alt_text || '',
        uploadedBy: row.uploaded_by || '',
        createdAt: row.created_at,
      }));
    }
  } catch {}

  return readSettingKey<MediaAssetItem[]>(reader, 'media_library_v1', []);
}

export async function recordMediaAsset(
  writer: SupabaseClient,
  asset: Omit<MediaAssetItem, 'id' | 'createdAt'>
): Promise<MediaAssetItem> {
  const newItem: MediaAssetItem = {
    ...asset,
    id: `media_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    createdAt: new Date().toISOString(),
  };

  try {
    const { data, error } = await writer
      .from('media_assets')
      .insert({
        bucket: asset.bucket,
        storage_path: asset.storagePath,
        public_url: asset.publicUrl,
        file_name: asset.fileName,
        mime_type: asset.mimeType,
        size_bytes: asset.sizeBytes,
        folder: asset.folder,
        alt_text: asset.altText || '',
        uploaded_by: asset.uploadedBy || '',
      })
      .select()
      .single();
    if (!error && data) {
      return {
        ...newItem,
        id: String(data.id),
        createdAt: data.created_at || newItem.createdAt,
      };
    }
  } catch {}

  const existing = await readSettingKey<MediaAssetItem[]>(writer, 'media_library_v1', []);
  await writeSettingKey(writer, 'media_library_v1', [newItem, ...existing].slice(0, 1000));
  return newItem;
}

export async function recordAdminAuditLog(
  writer: SupabaseClient | null,
  entry: Omit<AdminActivityLogItem, 'id' | 'createdAt'>
): Promise<void> {
  if (!writer) return;
  const record: AdminActivityLogItem = {
    ...entry,
    id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    createdAt: new Date().toISOString(),
  };

  const mergedMetadata = {
    ...(entry.metadata || {}),
    ...(entry.targetUserId !== undefined ? { targetUserId: entry.targetUserId } : {}),
    ...(entry.operationType !== undefined ? { operationType: entry.operationType } : {}),
    ...(entry.previousValue !== undefined ? { previousValue: entry.previousValue } : {}),
    ...(entry.newValue !== undefined ? { newValue: entry.newValue } : {}),
  };

  const basePayload = {
    id: record.id,
    actor_id: entry.actorId || null,
    actor_email: entry.actorEmail,
    actor_role: entry.actorRole,
    action: entry.action,
    entity_type: entry.entityType,
    entity_id: entry.entityId || null,
    summary: entry.summary,
    metadata: mergedMetadata,
    created_at: record.createdAt,
  };

  try {
    const extendedPayload = {
      ...basePayload,
      target_user_id: entry.targetUserId || null,
      operation_type: entry.operationType || entry.action,
      previous_value: entry.previousValue !== undefined ? entry.previousValue : null,
      new_value: entry.newValue !== undefined ? entry.newValue : null,
    };

    let { error } = await writer.from('admin_activity_logs').insert(extendedPayload);
    if (error && isMissingRelationError(error)) {
      ({ error } = await writer.from('admin_activity_logs').insert(basePayload));
    }
    if (!error) return;
    console.warn('[admin_activity_logs insert notice]:', error.message);
  } catch {}

  try {
    const existing = await readSettingKey<AdminActivityLogItem[]>(
      writer,
      'admin_activity_logs_v1',
      []
    );
    await writeSettingKey(
      writer,
      'admin_activity_logs_v1',
      [record, ...existing].slice(0, 500),
      'Master Admin audit trail'
    );
  } catch {}
}

export async function loadAdminAuditLogs(
  reader: SupabaseClient,
  limit = 150
): Promise<AdminActivityLogItem[]> {
  try {
    const { data, error } = await reader
      .from('admin_activity_logs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(limit);
    if (!error && Array.isArray(data) && data.length > 0) {
      return data.map((row: any) => ({
        id: String(row.id),
        actorId: row.actor_id || undefined,
        actorEmail: row.actor_email || '',
        actorRole: row.actor_role || 'admin',
        action: row.action || '',
        entityType: row.entity_type || '',
        entityId: row.entity_id || undefined,
        targetUserId: row.target_user_id || row.metadata?.targetUserId || undefined,
        operationType: row.operation_type || row.metadata?.operationType || row.action || '',
        previousValue: row.previous_value ?? row.metadata?.previousValue,
        newValue: row.new_value ?? row.metadata?.newValue,
        summary: row.summary || '',
        metadata: row.metadata || {},
        createdAt: row.created_at,
      }));
    }
  } catch {}

  const stored = await readSettingKey<AdminActivityLogItem[]>(
    reader,
    'admin_activity_logs_v1',
    []
  );
  return stored.slice(0, limit);
}

export function evaluateDynamicCoupon(
  code: string,
  subtotal: number,
  coupons: CouponItem[]
): {
  valid: boolean;
  code: string;
  discountAmount: number;
  message: string;
  waivedPackaging?: boolean;
  waivedShipping?: boolean;
} {
  const clean = String(code || '').trim().toUpperCase();
  if (!clean) {
    return { valid: false, code: '', discountAmount: 0, message: 'Coupon code is required.' };
  }

  if (!Number.isFinite(subtotal) || subtotal <= 0) {
    return { valid: false, code: clean, discountAmount: 0, message: 'Cart subtotal must be greater than ₹0.' };
  }

  if (isBlockedTestCoupon(clean)) {
    return { valid: false, code: clean, discountAmount: 0, message: 'Invalid or expired coupon code.' };
  }

  const match = coupons.find(
    (c) => String(c.code || '').toUpperCase() === clean && !isBlockedTestCoupon(c.code, c)
  );

  if (!match) {
    return {
      valid: false,
      code: clean,
      discountAmount: 0,
      message: 'Invalid or expired coupon code.',
    };
  }

  if (!match.isActive) {
    return {
      valid: false,
      code: clean,
      discountAmount: 0,
      message: `Coupon ${clean} is currently disabled.`,
    };
  }

  const now = Date.now();
  if (match.startDate && new Date(match.startDate).getTime() > now) {
    return { valid: false, code: clean, discountAmount: 0, message: `Coupon ${clean} is not active yet.` };
  }
  if (match.expiryDate && new Date(match.expiryDate).getTime() < now) {
    return { valid: false, code: clean, discountAmount: 0, message: `Coupon ${clean} has expired.` };
  }
  if (match.usageLimit != null && match.usageLimit > 0 && (match.timesUsed || 0) >= match.usageLimit) {
    return { valid: false, code: clean, discountAmount: 0, message: `Coupon ${clean} has reached its usage limit.` };
  }

  if (subtotal < (match.minOrderAmount || 0)) {
    return {
      valid: false,
      code: clean,
      discountAmount: 0,
      message: `Coupon ${clean} requires a minimum order of ₹${match.minOrderAmount}. Current subtotal: ₹${subtotal}.`,
    };
  }

  let discountAmount = 0;
  if (match.discountType === 'flat') {
    discountAmount = Math.max(0, Math.round(match.discountValue));
    if (match.maxDiscountAmount != null && match.maxDiscountAmount > 0) {
      discountAmount = Math.min(discountAmount, match.maxDiscountAmount);
    }
  } else {
    const safePct = Math.min(90, Math.max(0, Number(match.discountValue || 0)));
    discountAmount = Math.round(subtotal * (safePct / 100));
    if (match.maxDiscountAmount != null && match.maxDiscountAmount > 0) {
      discountAmount = Math.min(discountAmount, match.maxDiscountAmount);
    }
  }

  // Strictly leave at least ₹1 on items subtotal so discounts can never create a ₹0 payment bypass
  discountAmount = Math.min(discountAmount, Math.max(0, Math.floor(subtotal) - 1));

  return {
    valid: true,
    code: clean,
    discountAmount,
    message:
      match.description ||
      `Coupon ${clean} applied (₹${discountAmount} saved)!`,
    waivedPackaging: Boolean(match.waivePackaging),
    waivedShipping: Boolean(match.waiveShipping),
  };
}
