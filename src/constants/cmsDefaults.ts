import type {
  AdminPermissionKey,
  CategoryItem,
  CmsPageRecord,
  CollectionItem,
  HeroContent,
  HomepageConfig,
  NavigationLinkItem,
  WebsiteSettings,
} from '../types';

export const ALL_ADMIN_PERMISSION_META: {
  key: AdminPermissionKey;
  label: string;
  description: string;
  group: string;
}[] = [
  { key: 'overview', label: 'Dashboard Overview', description: 'KPIs, revenue, alerts, and quick actions', group: 'Core Operations' },
  { key: 'products', label: 'Product Catalog', description: 'Add, edit, assign makers, publish/hide, delete crafts', group: 'Core Operations' },
  { key: 'categories_collections', label: 'Categories & Collections', description: 'Curated series, sorting, covers, and category taxonomy', group: 'Storefront & CMS' },
  { key: 'homepage', label: 'Homepage Editor', description: 'Hero showcase, promo banners, curated strips, section ordering', group: 'Storefront & CMS' },
  { key: 'cms', label: 'Website Content / CMS', description: 'Navigation links, About, How It Works, Contact, and Policy pages', group: 'Storefront & CMS' },
  { key: 'makers', label: 'Maker Management', description: 'Studio profiles, hide-photo privacy, commissions, product sync', group: 'Makers & Fulfillment' },
  { key: 'applications', label: 'Maker Applications', description: 'Approve, reject, or revoke independent creator applications', group: 'Makers & Fulfillment' },
  { key: 'orders', label: 'Orders Management', description: 'Fulfillment pipeline, tracking AWB, status overrides', group: 'Makers & Fulfillment' },
  { key: 'customers', label: 'Customer Management', description: 'Customer profiles, order counts, lifetime spend', group: 'Growth & Support' },
  { key: 'reviews', label: 'Reviews & Ratings', description: 'Moderate patron reviews and publish/hide ratings', group: 'Growth & Support' },
  { key: 'promotions', label: 'Promotions & Coupons', description: 'Create percentage/flat coupons, test vouchers, limits', group: 'Growth & Support' },
  { key: 'shipping', label: 'Shipping Management', description: 'NimbusPost diagnostics, courier rates & free shipping threshold', group: 'Operations & Integrations' },
  { key: 'payments', label: 'Payment Management', description: 'Razorpay gateway diagnostics and checkout payment display', group: 'Operations & Integrations' },
  { key: 'email_support', label: 'Email & Support Settings', description: 'Support inbox, forwarding to ssumollah@gmail.com, SMTP test', group: 'Growth & Support' },
  { key: 'seo', label: 'SEO Management', description: 'Default meta tags, OG images, GA4, Search Console, robots index', group: 'Storefront & CMS' },
  { key: 'media', label: 'Media Library', description: 'Upload, inspect, rename alt text, and delete media assets', group: 'Storefront & CMS' },
  { key: 'settings', label: 'Global Website Settings', description: 'Site branding, announcement bar, currency, maintenance mode', group: 'System & Access' },
  { key: 'permissions', label: 'Admin Users & Permissions', description: 'Authorize staff emails and configure admin permissions matrix', group: 'System & Access' },
  { key: 'activity_logs', label: 'Activity Logs', description: 'Immutable audit trail of admin actions', group: 'System & Access' },
];

export const DEFAULT_ADMIN_PERMISSIONS_CLIENT: Record<AdminPermissionKey, boolean> = {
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

export const DEFAULT_HERO_DATA_CLIENT: HeroContent = {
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

export const DEFAULT_WEBSITE_SETTINGS_CLIENT: WebsiteSettings = {
  siteName: 'ArtisansKart',
  tagline: "India's Marketplace for Independent Handmade Creators",
  logoUrl: '/assets/aistudio/Elegant_Copper_Ribbon_Monogram_A_be868c52.png',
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
    defaultOgImage: DEFAULT_HERO_DATA_CLIENT.mainImage,
    googleAnalyticsId: '',
    googleSearchConsoleToken: '',
    robotsAllowIndex: true,
  },
};

export const DEFAULT_CATEGORIES_CLIENT: CategoryItem[] = [
  { id: 'cat_crochet', name: 'Crochet', slug: 'crochet', description: 'Hand-hooked yarn bouquets, totes, and apparel.', isActive: true, isFeatured: true, sortOrder: 1 },
  { id: 'cat_clay_crafts', name: 'Clay Crafts', slug: 'clay-crafts', description: 'Wheel-thrown pottery, planters, and sculpted terracotta.', isActive: true, isFeatured: true, sortOrder: 2 },
  { id: 'cat_hand_painted_cards', name: 'Hand-painted Cards', slug: 'hand-painted-cards', description: 'Watercolor botanicals and folk art greeting cards.', isActive: true, isFeatured: true, sortOrder: 3 },
  { id: 'cat_paintings', name: 'Paintings', slug: 'paintings', description: 'Original acrylic and watercolor canvas paintings.', isActive: true, isFeatured: true, sortOrder: 4 },
  { id: 'cat_accessories', name: 'Accessories', slug: 'accessories', description: 'Wire-wrapped crystal pendants and artisan jewelry.', isActive: true, isFeatured: true, sortOrder: 5 },
  { id: 'cat_keychains', name: 'Keychains', slug: 'keychains', description: 'Glazed ceramic tiles and handcrafted keepsake keyrings.', isActive: true, isFeatured: true, sortOrder: 6 },
  { id: 'cat_other_crafts', name: 'Other Crafts', slug: 'other-crafts', description: 'Studio originals and small-batch seasonal crafts.', isActive: true, isFeatured: true, sortOrder: 7 },
];

export const DEFAULT_COLLECTIONS_CLIENT: CollectionItem[] = [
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

export const DEFAULT_HOMEPAGE_CONFIG_CLIENT: HomepageConfig = {
  hero: { ...DEFAULT_HERO_DATA_CLIENT },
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
  featuredCollectionIds: DEFAULT_COLLECTIONS_CLIENT.map((c) => c.id || ''),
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

export const DEFAULT_NAVIGATION_LINKS_CLIENT: NavigationLinkItem[] = [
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

export const DEFAULT_CMS_PAGES_CLIENT: Record<string, CmsPageRecord> = {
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
          title: '90% Agreed Base Price',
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
        { n: '01', title: 'Discover Independent Makers', description: 'Browse authentic crochet, ceramics, paintings, accessories, and handmade gifts crafted individually by verified studios across India.' },
        { n: '02', title: 'Fair Maker Economics', description: 'Makers are structured to receive 90% of their agreed base price (per finalized commercial terms), with retail markup, packaging, and shipping kept transparent.' },
        { n: '03', title: 'Crafted After Order', description: "Your order goes directly to the creator's studio to craft and finish within 2–4 working days without middlemen warehousing." },
        { n: '04', title: 'Protective Packaging', description: 'Every craft is wrapped in protective biodegradable and recyclable cushioning so delicate items travel safely across India.' },
        { n: '05', title: 'Tracked Doorstep Delivery', description: 'Orders ship with verified partner couriers via NimbusPost and live reference tracking at artisanskart.in/track.' },
      ],
      faqs: [
        {
          question: 'How long does made-on-demand production take?',
          answer: 'Because pieces are handcrafted individually by independent artisans, studio preparation typically takes 2 to 4 working days before dispatch. You can track live crafting and courier milestones anytime using your Order Number.',
        },
        {
          question: 'How are makers compensated on ArtisansKart?',
          answer: 'Under our transparent commercial policy, makers receive 90% of their agreed base price, subject to the finalized commercial agreement. Customer retail prices account for platform margin, protective packaging, shipping, and gateway/promo costs.',
        },
        {
          question: 'What happens if a ceramic or delicate craft arrives damaged?',
          answer: 'We pack parcels with protective cushioning, and if any item arrives broken or damaged in transit, report it within 48 hours with unboxing photos for a free studio remake or 100% refund.',
        },
        {
          question: 'How does shipping and order tracking work?',
          answer: 'All orders ship via NimbusPost courier partners (Delhivery, BlueDart, India Post). Shipping thresholds and courier fees are transparently shown at checkout.',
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
        { title: '1. Made-On-Demand Crafting Lead Time', description: 'Most crafts listed on ArtisansKart are handcrafted on order by independent artisans. Studio preparation and finishing typically take 2 to 4 working days before courier dispatch.' },
        { title: '2. Pan-India Courier Network & Delivery Timelines', description: 'Once packed and measured, parcels are dispatched through NimbusPost courier partners including Delhivery, BlueDart, and India Post depending on PIN code serviceability. Metro deliveries generally arrive within 3 to 5 business days post-dispatch.' },
        { title: '3. Transparent Shipping & Packaging Fees', description: 'Standard pan-India courier shipping is ₹49 on orders up to ₹499, and FREE on orders above ₹499. A ₹30 protective packaging fee applies to physical craft parcels to fund shock-resistant, eco-conscious wrapping.' },
        { title: '4. Order Tracking & Delivery Verification', description: 'An Air Waybill (AWB) tracking number is assigned upon courier booking. Track every milestone anytime at /track using your order number or AWB.' },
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
        { title: '1. Handmade Authenticity & Final Sale', description: 'Because pieces are handcrafted individually by independent makers, subtle organic variations in glaze, brush texture, or weave are natural hallmarks of authentic handwork.' },
        { title: '2. Transit Damage or Incorrect Item Guarantee', description: 'If your craft arrives broken, damaged during courier transit, or significantly different from your order specification, we guarantee an immediate free remake from the artisan studio or a 100% refund.' },
        { title: '3. How to Claim Within 48 Hours', description: 'Please email hello@artisanskart.in or submit a ticket via our Contact page within 48 hours of delivery with your Order Number and clear photographs or an unboxing video.' },
        { title: '4. Refund Processing Timeline', description: 'Approved refunds are initiated back to your original Razorpay payment source within 2 business days and typically reflect within 5 to 7 working days.' },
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
        { title: '1. Cancellation Window Before Production Begins', description: 'You may request a full cancellation before the independent maker accepts the order or commences crafting. Once handcrafted production or courier dispatch has begun, orders cannot be cancelled.' },
        { title: '2. Maker-Initiated Decline or Delay', description: 'If an independent artisan declines an order due to material unavailability or workshop capacity limits, ArtisansKart either reassigns (with your consent) or triggers a full automatic refund.' },
        { title: '3. Requesting a Cancellation', description: 'Write to hello@artisanskart.in with your Order Number immediately after checkout so our team can halt studio allocation before crafting starts.' },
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
        { title: '1. Information We Collect', description: 'When you place an order or sign in via Google OAuth, we collect only the details necessary for authentication, fulfillment, and courier shipping: your name, email address, delivery phone number, shipping address, and order items.' },
        { title: '2. Payment Security', description: 'All payments are processed securely through Razorpay. ArtisansKart never collects, processes, or stores your raw debit/credit card numbers, CVV, or UPI PINs on our servers.' },
        { title: '3. Data Masking & Access Control', description: 'Guest order tracking links mask full street addresses, personal emails, and phone numbers unless accessed by the authenticated order owner, assigned maker, or verified administrator.' },
        { title: '4. Sharing With Fulfillment Partners', description: 'Delivery details are shared strictly with the assigned artisan studio and NimbusPost courier carriers solely to pack and deliver your order.' },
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
        { title: '1. Platform Role & Handmade Originals', description: 'ArtisansKart (artisanskart.in) operates an Indian online marketplace connecting verified independent artisans and creative studios directly with buyers across India.' },
        { title: '2. Maker Fair Compensation & Commercial Pricing Policy', description: 'Under our creator-first agreement, makers receive 90% of their agreed base price, subject to the finalized commercial agreement. Retail storefront prices may transparently incorporate platform margin, protective packaging, courier shipping, payment gateway fees, and promotional discounts.' },
        { title: '3. Orders, Payments & Verification', description: 'Orders are confirmed only after cryptographic Razorpay payment verification (or eligible 100% promotional checkout validation) and database persistence.' },
        { title: '4. Intellectual Property', description: 'Original artworks, designs, ceramics, and studio photography uploaded by independent creators remain the creative work of their respective makers.' },
      ],
    },
  },
};
