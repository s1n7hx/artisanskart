import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Truck, RotateCcw, XCircle, Lock, FileText, ArrowRight } from 'lucide-react';
import { SEO } from '../components/SEO';
import { useApp } from '../context/AppContext';

export type PolicyType =
  | 'shipping'
  | 'returns'
  | 'cancellation'
  | 'privacy'
  | 'terms';

interface PolicyPageProps {
  type: PolicyType;
}

const POLICY_NAV: { type: PolicyType; slug: string; path: string; label: string }[] = [
  { type: 'shipping', slug: 'shipping-policy', path: '/shipping-policy', label: 'Shipping Policy' },
  { type: 'returns', slug: 'returns-refund-policy', path: '/returns-refund-policy', label: 'Returns & Refunds' },
  { type: 'cancellation', slug: 'cancellation-policy', path: '/cancellation-policy', label: 'Cancellation Policy' },
  { type: 'privacy', slug: 'privacy-policy', path: '/privacy-policy', label: 'Privacy Policy' },
  { type: 'terms', slug: 'terms-and-conditions', path: '/terms-and-conditions', label: 'Terms & Conditions' },
];

export const PolicyPage: React.FC<PolicyPageProps> = ({ type }) => {
  const { cmsPages, websiteSettings, makerEarningPercent } = useApp();
  const siteName = websiteSettings?.siteName || 'ArtisansKart';
  const supportEmail = websiteSettings?.supportEmail || 'hello@artisanskart.in';
  const currency = websiteSettings?.currencySymbol || '₹';
  const shippingFee = websiteSettings?.shippingFee ?? 49;
  const freeThreshold = websiteSettings?.freeShippingThreshold ?? 499;
  const packagingFee = websiteSettings?.packagingFee ?? 30;
  const splitPct = makerEarningPercent || 90;

  const slugMap: Record<PolicyType, string> = {
    shipping: 'shipping-policy',
    returns: 'returns-refund-policy',
    cancellation: 'cancellation-policy',
    privacy: 'privacy-policy',
    terms: 'terms-and-conditions',
  };

  const defaults = {
    shipping: {
      title: `Shipping & Delivery Policy | ${siteName}`,
      description:
        `Pan-India courier shipping rates, made-on-demand crafting timelines (2-4 working days), free shipping threshold above ${currency}${freeThreshold}, and protective packaging details.`,
      canonicalPath: '/shipping-policy',
      heading: 'Shipping & Delivery Policy',
      updated: 'November 2026',
      icon: Truck,
      sections: [
        {
          h: '1. Made-On-Demand Crafting Lead Time',
          body: `Most crafts listed on ${siteName} are handcrafted on order by independent artisans. Studio preparation and finishing typically take 2 to 4 working days before courier dispatch. Real-time stage updates are visible on your Order Tracking page.`,
        },
        {
          h: '2. Pan-India Courier Network & Delivery Timelines',
          body: 'Once packed and measured, parcels are dispatched through NimbusPost courier partners including Delhivery, BlueDart, and India Post depending on PIN code serviceability. Metro deliveries generally arrive within 3 to 5 business days post-dispatch, while non-metro and remote PIN codes take 5 to 8 business days.',
        },
        {
          h: '3. Transparent Shipping & Packaging Fees',
          body: `Standard pan-India courier shipping is ${currency}${shippingFee} on orders up to ${currency}${freeThreshold}, and FREE on orders above ${currency}${freeThreshold}. A ${currency}${packagingFee} protective packaging fee applies to physical craft parcels to fund shock-resistant, eco-conscious wrapping for delicate ceramics, crochet art, and framed pieces.`,
        },
        {
          h: '4. Order Tracking & Delivery Verification',
          body: 'An Air Waybill (AWB) tracking number is assigned upon courier booking. You can track every milestone from studio acceptance to doorstep delivery anytime at /track using your order number (AK-...) or AWB.',
        },
      ],
    },
    returns: {
      title: `Returns & Refund Policy | ${siteName}`,
      description:
        `${siteName} return, transit damage replacement, and Razorpay refund timelines for authentic handmade products.`,
      canonicalPath: '/returns-refund-policy',
      heading: 'Returns & Refund Policy',
      updated: 'November 2026',
      icon: RotateCcw,
      sections: [
        {
          h: '1. Handmade Authenticity & Final Sale',
          body: 'Because pieces are handcrafted individually by independent makers, subtle organic variations in glaze, brush texture, or weave are natural hallmarks of authentic handwork and are not defects.',
        },
        {
          h: '2. Transit Damage or Incorrect Item Guarantee',
          body: 'If your craft arrives broken, damaged during courier transit, or significantly different from your order specification, we guarantee an immediate free remake from the artisan studio or a 100% refund.',
        },
        {
          h: '3. How to Claim Within 48 Hours',
          body: `Please email ${supportEmail} or submit a ticket via our Contact page within 48 hours of delivery with your Order Number (AK-...) and clear photographs or an unboxing video showing the outer parcel and damage.`,
        },
        {
          h: '4. Refund Processing Timeline',
          body: 'Approved refunds are initiated back to your original Razorpay payment source (UPI, Card, or NetBanking) within 2 business days and typically reflect in your account within 5 to 7 working days.',
        },
      ],
    },
    cancellation: {
      title: `Order Cancellation Policy | ${siteName}`,
      description:
        `When and how handmade orders can be cancelled prior to artisan crafting or courier dispatch on ${siteName}.`,
      canonicalPath: '/cancellation-policy',
      heading: 'Order Cancellation Policy',
      updated: 'November 2026',
      icon: XCircle,
      sections: [
        {
          h: '1. Cancellation Window Before Production Begins',
          body: 'You may request a full cancellation before the independent maker accepts the order or commences crafting (status: Awaiting Maker Acceptance). Once handcrafted production or courier dispatch has begun, orders cannot be cancelled.',
        },
        {
          h: '2. Maker-Initiated Decline or Delay',
          body: `If an independent artisan declines an order due to material unavailability or workshop capacity limits, ${siteName} either reassigns (with your consent) or triggers a full automatic refund.`,
        },
        {
          h: '3. Requesting a Cancellation',
          body: `Write to ${supportEmail} with your Order Number immediately after checkout so our team can halt studio allocation before crafting starts.`,
        },
      ],
    },
    privacy: {
      title: `Privacy Policy | ${siteName}`,
      description:
        `How ${siteName} collects, protects, and uses customer and maker data under Indian digital privacy standards.`,
      canonicalPath: '/privacy-policy',
      heading: 'Privacy Policy',
      updated: 'November 2026',
      icon: Lock,
      sections: [
        {
          h: '1. Information We Collect',
          body: 'When you place an order or sign in via Google OAuth, we collect only the details necessary for authentication, fulfillment, and courier shipping: your name, email address, delivery phone number, shipping address, and order items.',
        },
        {
          h: '2. Payment Security',
          body: `All payments are processed securely through Razorpay. ${siteName} never collects, processes, or stores your raw debit/credit card numbers, CVV, or UPI PINs on our servers.`,
        },
        {
          h: '3. Data Masking & Access Control',
          body: 'Guest order tracking links mask full street addresses, personal emails, and phone numbers unless accessed by the authenticated order owner, assigned maker (fulfillment details only), or verified administrator.',
        },
        {
          h: '4. Sharing With Fulfillment Partners',
          body: 'Delivery details are shared strictly with the assigned artisan studio and NimbusPost courier carriers solely to pack and deliver your order. We never sell personal data to third parties.',
        },
      ],
    },
    terms: {
      title: `Terms & Conditions | ${siteName}`,
      description:
        `Terms of use, maker fair-compensation policy, pricing transparency, and intellectual property terms on ${siteName}.`,
      canonicalPath: '/terms-and-conditions',
      heading: 'Terms & Conditions',
      updated: 'November 2026',
      icon: FileText,
      sections: [
        {
          h: '1. Platform Role & Handmade Originals',
          body: `${siteName} (artisanskart.in) operates an Indian online marketplace connecting verified independent artisans and creative studios directly with buyers across India.`,
        },
        {
          h: '2. Maker Fair Compensation & Commercial Pricing Policy',
          body: `Under our creator-first agreement, makers receive ${splitPct}% of their agreed base price, subject to the finalized commercial agreement. Retail storefront prices may transparently incorporate platform margin, ${currency}${packagingFee} protective packaging, ${currency}${shippingFee} courier shipping (waived on orders above ${currency}${freeThreshold}), payment gateway fees, and promotional discounts where applicable.`,
        },
        {
          h: '3. Orders, Payments & Verification',
          body: `Orders are confirmed only after cryptographic Razorpay payment verification (or eligible 100% test/promotional checkout validation) and database persistence. ${siteName} reserves the right to cancel suspicious or price-tampered orders.`,
        },
        {
          h: '4. Intellectual Property',
          body: 'Original artworks, designs, ceramics, and studio photography uploaded by independent creators remain the creative work of their respective makers. Commercial reproduction without authorization is prohibited.',
        },
      ],
    },
  }[type];

  const cms = cmsPages?.[slugMap[type]];
  const content = cms?.content || {};
  const heading = content.heroTitle || cms?.title || defaults.heading;
  const sections =
    content.highlights && content.highlights.length > 0
      ? content.highlights.map((h) => ({ h: h.title, body: h.description }))
      : defaults.sections;
  const updatedLabel = content.effectiveDate || defaults.updated;
  const IconComponent = defaults.icon;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-16 space-y-10">
      <SEO
        title={cms?.seoTitle || defaults.title}
        description={cms?.seoDescription || cms?.subtitle || defaults.description}
        canonicalPath={defaults.canonicalPath}
        breadcrumbs={[
          { name: 'Home', path: '/' },
          { name: heading, path: defaults.canonicalPath },
        ]}
      />

      {/* Policy Navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#e7e0d8] pb-4">
        {POLICY_NAV.map((item) => (
          <Link
            key={item.type}
            to={item.path}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition ${
              item.type === type
                ? 'bg-[#1E293B] text-white'
                : 'bg-white border border-[#e7e0d8] text-slate-700 hover:border-[#C85A32]'
            }`}
          >
            {item.label}
          </Link>
        ))}
      </div>

      {/* Main Policy Document */}
      <article className="bg-white rounded-3xl border border-[#e7e0d8] p-6 sm:p-12 shadow-xs space-y-8">
        <header className="space-y-3 border-b border-[#e7e0d8] pb-6">
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#C85A32]">
            <IconComponent className="w-4 h-4" />
            <span>{siteName} Trust &amp; Compliance</span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#1E293B]">
            {heading}
          </h1>
          <p className="text-xs text-slate-500">
            Last updated: {updatedLabel} • Applies across https://artisanskart.in
          </p>
        </header>

        <div className="space-y-6">
          {sections.map((sec, idx) => (
            <section key={`${sec.h}-${idx}`} className="space-y-2">
              <h2 className="text-base sm:text-lg font-bold text-[#1E293B]">{sec.h}</h2>
              <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">{sec.body}</p>
            </section>
          ))}
        </div>

        <footer className="pt-6 border-t border-[#e7e0d8] flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-slate-600 bg-[#FAF9F6] p-5 rounded-2xl">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-[#5c6a58] shrink-0" />
            <span>Need help with an existing order or policy question? Our team replies within 4 working hours.</span>
          </div>
          <Link
            to="/contact"
            className="inline-flex items-center gap-1.5 font-bold text-[#C85A32] hover:underline shrink-0"
          >
            Contact Support <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </footer>
      </article>
    </div>
  );
};
