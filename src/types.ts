export interface ProductImage {
  url: string;
  alt?: string;
  is_primary?: boolean;
  order?: number;
}

export interface Product {
  id: number;
  title: string;
  category: string;
  price: number;
  rating: number;
  reviews: number;
  maker: string;
  cls: string;
  school: string;
  image: string; // Designated primary image URL
  images?: string[]; // Array of additional/all gallery image URLs
  gallery?: ProductImage[]; // Detailed gallery records
  stock: string;
  description?: string;
  wpId?: number | string;
  source?: 'wordpress' | 'custom' | 'default';
  updatedAt?: string;
  uuid?: string;

  // Professional details
  originalPrice?: number;
  materials?: string;
  dimensions?: string;
  weight?: string;
  careInstructions?: string;
  inStockCount?: number;
  slug?: string;
  makerId?: string;
  featured?: boolean;
  isPublished?: boolean;
  visibility?: 'published' | 'hidden';
  subcategory?: string;
  collectionIds?: string[];
  seoTitle?: string;
  seoDescription?: string;
  salesCount?: number;
  variants?: ProductVariant[];
  prepTimeDays?: number;
  originCity?: string;
  pickupPincode?: string;
  isMadeToOrder?: boolean;
  color?: string;
  weightKg?: number;
  isMakerOnly?: boolean;
}

export interface CustomerAddress {
  id: string;
  userId?: string;
  fullName: string;
  phone: string;
  pincode: string;
  buildingHouse: string;
  streetAddress: string;
  landmark?: string;
  city: string;
  state: string;
  country: string;
  isDefault?: boolean;
}

export interface OrderItemSnapshot {
  productId: number | string;
  productUuid?: string;
  uuid?: string;
  slug?: string;
  title: string;
  imageUrl: string;
  unitPrice: number;
  quantity: number;
  subtotal: number;
  makerName: string;
  makerId?: string;
  makerShareAmount?: number;
  makerEarningPercent?: number;
  variantName?: string;
  productionStatus?: 'pending' | 'in_production' | 'ready_for_pickup' | 'completed';
}

export interface ProductVariant {
  id: string;
  name: string;
  price?: number;
  inStock?: boolean;
  sku?: string;
}

export type OrderStatus =
  | 'pending_payment'
  | 'confirmed'
  | 'processing'
  | 'shipped'
  | 'order_placed'
  | 'awaiting_maker_acceptance'
  | 'accepted'
  | 'in_production'
  | 'quality_check'
  | 'ready_to_pack'
  | 'packed'
  | 'ready_to_ship'
  | 'shipment_booked'
  | 'picked_up'
  | 'in_transit'
  | 'out_for_delivery'
  | 'delivered'
  | 'maker_rejected'
  | 'acceptance_timed_out'
  | 'cancelled'
  | 'shipment_failed'
  | 'delivery_exception'
  | 'ndr'
  | 'rto'
  | 'return_requested'
  | 'returned'
  | 'payment_failed'
  // Legacy compatibility:
  | 'new'
  | 'ready'
  | 'completed';

export type PaymentStatus = 'created' | 'pending' | 'paid' | 'failed' | 'refunded' | 'cod';
export type PaymentMethod = 'razorpay' | 'upi' | 'card' | 'netbanking' | 'cod';

export interface OrderStatusHistoryItem {
  id: string;
  orderId: string | number;
  fromStatus?: string;
  toStatus: OrderStatus;
  actorId?: string;
  actorName: string;
  actorRole: string;
  note?: string;
  createdAt: string;
}

export interface MakerPickupLocation {
  id: string;
  makerId: string;
  locationNickname: string;
  pincode: string;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  state: string;
  contactPerson: string;
  contactPhone: string;
  isVerifiedByAdmin?: boolean;
}

export interface CourierOption {
  courierId?: number | string;
  name: string;
  rate: number;
  etd: string;
  cod: boolean;
  isExpress?: boolean;
}

export interface PostalOfficeRecord {
  name: string;
  branchType: string;
  deliveryStatus: string;
  district: string;
  state: string;
  circle?: string;
  block?: string;
}

export interface PostalLookupResult {
  success: boolean;
  pincode: string;
  district?: string;
  state?: string;
  country?: string;
  primaryLocality?: string;
  localities: string[];
  postOffices: PostalOfficeRecord[];
  multipleOffices?: boolean;
  errorCode?: 'INVALID_PINCODE' | 'PINCODE_NOT_FOUND' | 'LOOKUP_FAILED';
  message?: string;
}

export interface CourierServiceabilityResult {
  checked: boolean;
  serviceable: boolean;
  courierAvailable: boolean;
  pincode: string;
  originPincode?: string;
  courierName?: string;
  courierOptions: CourierOption[];
  recommendedCourier?: string;
  rate?: number;
  etd?: string;
  estimatedDays?: number;
  codAvailable?: boolean;
  message?: string;
}

export interface PincodeIntelligence {
  pincode: string;
  isServiceable: boolean;
  locality: string;
  district: string;
  state: string;
  officeName?: string;
  courierOptions: CourierOption[];
  recommendedCourier: string;
  estimatedDelivery: string;
  estimatedDays: number;
  shippingFee: number;
  codAvailable: boolean;
  message: string;
  originPincode: string;
  verifiedSource: 'official_postal_nimbuspost' | 'nimbuspost_api' | 'verified_postal_registry';
  localities?: string[];
  postOffices?: PostalOfficeRecord[];
}

export interface MakerShareBreakdownItem {
  makerId?: string | null;
  makerName: string;
  itemsSubtotal: number;
  makerShareAmount: number;
  itemCount: number;
}

export interface Order {
  id: number | string;
  orderNumber?: string;
  customerId?: string;
  city: string;
  product: string; // comma-separated or primary title for backward compat
  qty: number;
  deadline: string;
  status: OrderStatus;
  amount: number;
  makerShareAmount?: number;
  makerEarningPercent?: number;
  makerShares?: MakerShareBreakdownItem[];
  items?: OrderItemSnapshot[];
  customerName?: string;
  customerEmail?: string;
  customerPhone?: string;
  shippingAddress?: CustomerAddress;
  paymentStatus?: PaymentStatus;
  paymentMethod?: PaymentMethod;
  paymentGatewayOrderId?: string;
  paymentGatewayPaymentId?: string;
  paidAt?: string;
  paymentVerifiedAt?: string;
  trackingAwb?: string;
  courierName?: string;
  shipmentId?: string;
  nimbuspostOrderId?: string | number;
  nimbuspostShipmentId?: string | number;
  estimatedDelivery?: string;
  createdAt?: string;
  updatedAt?: string;
  itemsTotal?: number;
  shippingFee?: number;
  packagingFee?: number;
  discountAmount?: number;
  couponCode?: string;
  // Professional maker & shipment fields
  makerId?: string;
  makerName?: string;
  pickupPincode?: string;
  acceptanceDeadline?: string;
  acceptedAt?: string;
  rejectionReason?: string;
  confirmedPrepDays?: number;
  parcelWeightKg?: number;
  parcelDimensions?: string;
  statusHistory?: OrderStatusHistoryItem[];
}

export interface CartItem {
  id: number;
  qty: number;
  selectedOptions?: Record<string, string>;
}

export type CollectionImagePosition = 'center' | 'top' | 'bottom' | 'left' | 'right';
export type CollectionAspectRatio = '4/3' | '16/10' | '3/2' | '1/1' | '16/9';
export type CollectionImageLayout = 'editorial' | 'single' | 'split' | 'grid';

export interface CollectionItem {
  id?: string;
  n?: string;
  slug?: string;
  cat?: string;
  title: string;
  desc: string;
  category?: string;
  published?: boolean;
  isFeaturedHome?: boolean;
  featuredImage?: string;
  coverImage?: string;
  img1?: string;
  img2?: string;
  img3?: string;
  galleryImages?: string[];
  imagePosition?: CollectionImagePosition;
  aspectRatio?: CollectionAspectRatio;
  imageLayout?: CollectionImageLayout;
  sortOrder?: number;
  productIds?: number[];
  seoTitle?: string;
  seoDescription?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface ContactInquiry {
  id: string;
  department: 'buyer_support' | 'partnerships';
  targetEmail: string;
  name: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
  orderNumber?: string;
  studioName?: string;
  craftSpecialty?: string;
  status: 'new' | 'reviewed' | 'resolved';
  emailStatus: 'sent' | 'pending_smtp_setup' | string;
  createdAt: string;
}

export interface HowItWorksItem {
  n: string;
  t: string;
  d: string;
}

export interface ToastItem {
  id: number;
  message: string;
  icon: string;
}

export interface HeroContent {
  badgeText: string;
  headlineLine1: string;
  headlineLine2: string;
  headlineLine3: string;
  subhead: string;
  mainImage: string;
  leftImage: string;
  rightImage: string;
  mainTag: string;
  leftTag: string;
  rightTag: string;
}

export interface AnimationSettings {
  marqueeSpeed: 'slow' | 'normal' | 'fast' | 'paused';
  enableMagnet: boolean;
  enableFloatingBadges: boolean;
  enableScrollReveal: boolean;
}

export type UserRole = 'master_admin' | 'admin' | 'maker' | 'customer';
export type UserStatus = 'approved' | 'pending' | 'rejected';
export type MakerApplicationStatus =
  | 'pending'
  | 'under_review'
  | 'approved'
  | 'rejected'
  | 'additional_info_required';

export interface MakerApplicationHistoryEntry {
  status: MakerApplicationStatus;
  actorId?: string;
  actorEmail?: string;
  actorRole?: string;
  note?: string;
  rejectionReason?: string;
  requestedInfo?: string;
  timestamp: string;
}

export interface MakerApplicationRecord {
  id: string;
  user_id: string;
  applicant_name?: string;
  full_name?: string;
  applicant_email: string;
  email?: string;
  phone?: string;
  applicant_phone?: string;
  studio_name?: string;
  school?: string;
  craft_type?: string;
  category?: string;
  grade_class?: string;
  message?: string;
  description?: string;
  photos?: string[];
  images?: string[];
  status: MakerApplicationStatus;
  reviewed_by?: string;
  reviewer_id?: string;
  reviewer_email?: string;
  reviewed_at?: string;
  review_notes?: string;
  rejection_reason?: string;
  requested_info?: string;
  additional_info_response?: string;
  history?: MakerApplicationHistoryEntry[];
  created_at: string;
  updated_at?: string;
}

export type AdminPermissionKey =
  | 'overview'
  | 'products'
  | 'categories_collections'
  | 'homepage'
  | 'cms'
  | 'makers'
  | 'applications'
  | 'orders'
  | 'customers'
  | 'reviews'
  | 'promotions'
  | 'shipping'
  | 'payments'
  | 'email_support'
  | 'seo'
  | 'media'
  | 'settings'
  | 'permissions'
  | 'activity_logs';

export interface UserAccount {
  id: string;
  email: string;
  name: string;
  avatarUrl?: string;
  role: UserRole;
  status?: UserStatus;
  school?: string;
  grade?: string;
  bio?: string;
  payoutUpi?: string;
  phone?: string;
  studioLogoUrl?: string;
  craftSpecialty?: string;
  isActive?: boolean;
  commissionPercent?: number | null;
  hidePhoto?: boolean;
  adminPermissions?: Record<string, boolean>;
  isAuthorizedPreLogin?: boolean;
  createdAt?: string;
}

export interface CategoryItem {
  id: string;
  name: string;
  slug: string;
  description?: string;
  imageUrl?: string;
  isActive: boolean;
  isFeatured: boolean;
  sortOrder: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface PromoBannerItem {
  id: string;
  badge?: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  ctaPath: string;
  imageUrl?: string;
  enabled: boolean;
}

export interface HomepageSectionConfig {
  id: string;
  title: string;
  subtitle?: string;
  enabled: boolean;
  sortOrder: number;
}

export interface HomepageConfig {
  hero: HeroContent;
  promoBanners: PromoBannerItem[];
  featuredCollectionIds: string[];
  featuredProductIds: number[];
  bestSellingProductIds: number[];
  newArrivalProductIds: number[];
  sections: HomepageSectionConfig[];
  updatedAt?: string;
}

export interface NavigationLinkItem {
  id: string;
  location: 'header' | 'footer_shop' | 'footer_makers' | 'footer_support';
  label: string;
  path: string;
  isExternal?: boolean;
  isEnabled: boolean;
  sortOrder: number;
}

export interface CmsPageContent {
  heroBadge?: string;
  heroTitle?: string;
  heroSubtitle?: string;
  bodyParagraphs?: string[];
  highlights?: Array<{ title: string; description: string }>;
  steps?: Array<{ n: string; title: string; description: string }>;
  faqs?: Array<{ question: string; answer: string }>;
  bannerImage?: string;
  effectiveDate?: string;
  contactHours?: string;
  responseTime?: string;
  supportNote?: string;
}

export interface CmsPageRecord {
  slug: string;
  title: string;
  subtitle?: string;
  content: CmsPageContent;
  draftContent?: CmsPageContent;
  isPublished: boolean;
  seoTitle?: string;
  seoDescription?: string;
  updatedBy?: string;
  updatedAt?: string;
}

export interface MediaAssetItem {
  id: string;
  bucket: string;
  storagePath: string;
  publicUrl: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  folder: string;
  altText?: string;
  uploadedBy?: string;
  createdAt: string;
}

export interface CouponItem {
  id: string;
  code: string;
  description?: string;
  discountType: 'percentage' | 'flat';
  discountValue: number;
  minOrderAmount: number;
  maxDiscountAmount?: number | null;
  waivePackaging?: boolean;
  waiveShipping?: boolean;
  isActive: boolean;
  startDate?: string;
  expiryDate?: string;
  usageLimit?: number | null;
  timesUsed?: number;
  createdAt?: string;
}

export interface WebsiteSettings {
  siteName: string;
  tagline: string;
  logoUrl: string;
  faviconUrl: string;
  supportEmail: string;
  partnershipsEmail: string;
  helplinePhone: string;
  forwardingTargetEmail: string;
  emailNotificationEnabled: boolean;
  autoReplyEnabled: boolean;
  socialLinks: {
    instagram?: string;
    facebook?: string;
    youtube?: string;
    pinterest?: string;
    whatsapp?: string;
  };
  currencySymbol: string;
  currencyCode: string;
  shippingFee: number;
  freeShippingThreshold: number;
  packagingFee: number;
  codEnabled: boolean;
  razorpayDisplayEnabled: boolean;
  announcementBar: {
    enabled: boolean;
    message: string;
    linkLabel: string;
    linkPath: string;
  };
  maintenanceMode: {
    enabled: boolean;
    message: string;
  };
  seo: {
    defaultTitle: string;
    defaultDescription: string;
    defaultOgImage: string;
    googleAnalyticsId: string;
    googleSearchConsoleToken: string;
    robotsAllowIndex: boolean;
  };
  updatedAt?: string;
}

export interface AdminActivityLogItem {
  id: string;
  actorId?: string;
  actorEmail: string;
  actorRole: string;
  action: string;
  entityType: string;
  entityId?: string;
  targetUserId?: string;
  operationType?: string;
  previousValue?: unknown;
  newValue?: unknown;
  summary: string;
  metadata?: Record<string, any>;
  createdAt: string;
}

/**
 * Privacy helper: masks email addresses so personal and user emails are never exposed.
 * If the email belongs to Master Admin, it masks as 'Master Admin (Protected)' or masked identifier.
 */
export function maskEmail(email?: string | null, isMaster?: boolean): string {
  if (!email || typeof email !== 'string') return '';
  const trimmed = email.trim();
  if (isMaster || trimmed.toLowerCase() === 'ssumollah@gmail.com') {
    return 'Master Admin (Protected)';
  }
  const atIndex = trimmed.indexOf('@');
  if (atIndex <= 0) return '••••••••';
  const namePart = trimmed.slice(0, atIndex);
  const domainPart = trimmed.slice(atIndex + 1);

  let maskedName: string;
  if (namePart.length <= 2) {
    maskedName = namePart[0] + '•'.repeat(Math.max(1, namePart.length - 1));
  } else {
    maskedName = namePart[0] + '•'.repeat(Math.min(5, namePart.length - 2)) + namePart[namePart.length - 1];
  }

  const dotIndex = domainPart.lastIndexOf('.');
  let maskedDomain: string;
  if (dotIndex > 0) {
    const dName = domainPart.slice(0, dotIndex);
    const dExt = domainPart.slice(dotIndex);
    const mD = dName.length <= 2 ? dName[0] + '•' : dName[0] + '•••' + dName[dName.length - 1];
    maskedDomain = `${mD}${dExt}`;
  } else {
    maskedDomain = '••••.com';
  }

  return `${maskedName}@${maskedDomain}`;
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-');
}

export function getProductSlug(product: { id: number; title: string; slug?: string }): string {
  if (product.slug) return product.slug;
  return `${slugify(product.title)}-${product.id}`;
}

