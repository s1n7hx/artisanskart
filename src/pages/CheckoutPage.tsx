import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  ShieldCheck,
  CreditCard,
  Truck,
  Sparkles,
  CheckCircle2,
  Lock,
  User,
  MapPin,
  Phone,
  Mail,
  Package,
  Layers,
  ChevronRight,
  AlertCircle,
  Clock,
  Heart,
  Tag,
  Check,
  Building,
  Home,
  RefreshCw,
  Info,
  ChevronDown,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Product, CustomerAddress, OrderItemSnapshot, PostalLookupResult, CourierServiceabilityResult } from '../types';
import { initiateRazorpayPayment } from '../services/razorpay';
import { OrderTimeline } from '../components/OrderTimeline';
import {
  fetchCustomerAddresses,
  saveCustomerAddress,
  createOrderRecord,
  validateCouponCode,
  validateCouponCodeAsync,
  findProductBySlugOrId,
  lookupPostalPincode,
  checkCourierAvailability,
} from '../services/ecommerce';
import { SEO } from '../components/SEO';

export const CheckoutPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { cart, products, currentUser, userRole, confirmCheckout, showToast, makerEarningPercent, addToCart, changeQty, websiteSettings } = useApp();

  // URL query params for direct "Order Now"
  const directProductSlug = searchParams.get('product');
  const directQtyParam = Number(searchParams.get('qty') || 1);
  const directVariantParam = searchParams.get('variant');

  const [directProduct, setDirectProduct] = useState<Product | null>(null);
  const [isDirectLoading, setIsDirectLoading] = useState(false);

  // Handle direct product ordering injection if navigated via "Order Now"
  useEffect(() => {
    if (!directProductSlug) return;
    const prod = findProductBySlugOrId(products, directProductSlug);
    if (prod) {
      setDirectProduct(prod);
      const inCart = cart.find((c) => c.id === prod.id);
      if (!inCart) {
        addToCart(prod.id);
        if (directQtyParam > 1) {
          changeQty(prod.id, directQtyParam);
        }
      } else if (directQtyParam > 1 && inCart.qty !== directQtyParam) {
        changeQty(prod.id, directQtyParam);
      }
    } else {
      // Fetch product directly from server/Supabase if not loaded in AppContext yet
      setIsDirectLoading(true);
      fetch(`/api/products/${encodeURIComponent(directProductSlug)}`)
        .then(async (res) => {
          if (res.ok) {
            const data = await res.json();
            if (data.product) {
              setDirectProduct(data.product);
              addToCart(data.product.id);
              if (directQtyParam > 1) {
                changeQty(data.product.id, directQtyParam);
              }
            }
          }
        })
        .catch(() => {})
        .finally(() => setIsDirectLoading(false));
    }
  }, [directProductSlug, products]);

  // Saved Addresses
  const [savedAddresses, setSavedAddresses] = useState<CustomerAddress[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string>('new');
  const [saveAddressForFuture, setSaveAddressForFuture] = useState(true);

  // Address Form (Empty by default; never hardcoded to Guwahati or Bangalore)
  const [fullName, setFullName] = useState(currentUser?.name || '');
  const [email, setEmail] = useState(currentUser?.email || '');
  const [phone, setPhone] = useState('');
  const [pincode, setPincode] = useState('');
  const [addressLine1, setAddressLine1] = useState('');
  const [addressLine2, setAddressLine2] = useState('');
  const [locality, setLocality] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [landmark, setLandmark] = useState('');

  // Postal & Courier state (Strictly Separated)
  const [postalLookupStatus, setPostalLookupStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [verifiedPostal, setVerifiedPostal] = useState<PostalLookupResult | null>(null);
  const [postalErrorMessage, setPostalErrorMessage] = useState('');
  const [postalErrorCode, setPostalErrorCode] = useState('');
  const [availableLocalities, setAvailableLocalities] = useState<string[]>([]);
  const [courierResult, setCourierResult] = useState<CourierServiceabilityResult | null>(null);
  const [courierStatus, setCourierStatus] = useState<'idle' | 'loading' | 'checked'>('idle');

  // Sequence ref to prevent out-of-order API responses from overwriting newer PIN entries
  const lookupRequestIdRef = useRef<number>(0);

  // Coupon state
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<string>('');
  const [couponDiscount, setCouponDiscount] = useState<number>(0);
  const [couponWaivesPackaging, setCouponWaivesPackaging] = useState<boolean>(false);
  const [couponWaivesShipping, setCouponWaivesShipping] = useState<boolean>(false);

  // Payment method: Razorpay only (Cash on delivery is strictly disabled)
  const [paymentMethod] = useState<'razorpay'>('razorpay');
  const [isProcessing, setIsProcessing] = useState(false);
  const [orderComplete, setOrderComplete] = useState(false);
  const [completedOrderNumber, setCompletedOrderNumber] = useState('');
  const [completedTrackingAwb, setCompletedTrackingAwb] = useState('');
  const [completedOrderSnapshot, setCompletedOrderSnapshot] = useState<any>(null);

  // Core Lookup Logic: Runs real postal lookup, then separate courier check
  const executePostalAndCourierLookup = async (cleanPin: string, reqId: number) => {
    if (!/^[1-9][0-9]{5}$/.test(cleanPin)) {
      if (reqId === lookupRequestIdRef.current) {
        setPostalLookupStatus('error');
        setPostalErrorCode('INVALID_PINCODE');
        setPostalErrorMessage('Invalid PIN code. Must be 6 digits and start with 1-9.');
      }
      return;
    }

    setPostalLookupStatus('loading');
    setCourierStatus('idle');

    // 1. Authentic Postal Lookup
    const postal = await lookupPostalPincode(cleanPin);

    // Stale check: Discard if customer typed a newer PIN while waiting
    if (reqId !== lookupRequestIdRef.current) return;

    if (!postal.success) {
      if (postal.errorCode === 'LOOKUP_FAILED') {
        setPostalLookupStatus('idle');
        setPostalErrorCode('LOOKUP_FAILED');
        setPostalErrorMessage('Unable to auto-fill address details. Please fill them manually.');
        showToast('Unable to auto-fill address details. Please fill them manually.', 'info');
      } else {
        setPostalLookupStatus('error');
        setPostalErrorCode(postal.errorCode || 'PINCODE_NOT_FOUND');
        setPostalErrorMessage(postal.message || 'PIN code not found in Indian postal registry.');
      }
      return;
    }

    // Postal lookup succeeded
    setPostalLookupStatus('success');
    setVerifiedPostal(postal);
    setPostalErrorMessage('');
    setPostalErrorCode('');

    if (postal.district) setCity(postal.district);
    if (postal.state) setState(postal.state);

    const locs = postal.localities && postal.localities.length > 0
      ? postal.localities
      : [postal.primaryLocality || postal.district || ''];
    setAvailableLocalities(locs);

    const initialLocality = postal.primaryLocality || locs[0] || '';
    setLocality(initialLocality);

    // Note: Customer's addressLine1, addressLine2, landmark remain untouched!

    // 2. Separate NimbusPost Courier Serviceability & Live Rate Check
    const totalCartWeightKg = checkoutItems.reduce((acc, item) => {
      const weight = Number(item.product?.weightKg || 0.5);
      return acc + (weight * item.qty);
    }, 0) || 0.5;

    setCourierStatus('loading');
    const courier = await checkCourierAvailability({
      deliveryPincode: cleanPin,
      pickupPincode: checkoutItems[0]?.product?.pickupPincode || '110016',
      weightKg: totalCartWeightKg,
      cod: false,
    });

    if (reqId !== lookupRequestIdRef.current) return;

    setCourierStatus('checked');
    setCourierResult(courier);
    if (courier && courier.serviceable && courier.rate !== undefined) {
      setShippingFee(courier.rate);
    } else {
      setShippingFee(0);
    }
  };

  // Immediate PIN editing handler: Instantly clears stale data
  const handlePincodeChange = (raw: string) => {
    const cleanPin = raw.replace(/\D/g, '').slice(0, 6);
    setPincode(cleanPin);

    // Clear previous verified location, courier, and stale serviceability immediately!
    setVerifiedPostal(null);
    setCourierResult(null);
    setShippingFee(0);
    setPostalErrorMessage('');
    setPostalErrorCode('');
    setAvailableLocalities([]);

    lookupRequestIdRef.current += 1;
    const currentReqId = lookupRequestIdRef.current;

    if (cleanPin.length === 0) {
      setPostalLookupStatus('idle');
      setCity('');
      setState('');
      setLocality('');
      return;
    }

    if (cleanPin.length < 6) {
      setPostalLookupStatus('idle');
      return;
    }

    executePostalAndCourierLookup(cleanPin, currentReqId);
  };

  const handleRetryLookup = () => {
    if (pincode.length === 6) {
      lookupRequestIdRef.current += 1;
      executePostalAndCourierLookup(pincode, lookupRequestIdRef.current);
    }
  };

  // Load customer saved addresses
  useEffect(() => {
    fetchCustomerAddresses(currentUser?.id).then((list) => {
      setSavedAddresses(list);
      if (list.length > 0) {
        const def = list.find((a) => a.isDefault) || list[0];
        setSelectedAddressId(def.id);
        setFullName(def.fullName);
        setPhone(def.phone);
        setPincode(def.pincode);
        setAddressLine1(def.buildingHouse);
        setAddressLine2(def.streetAddress);
        setLocality(def.landmark || '');
        setCity(def.city);
        setState(def.state);
        setLandmark(def.landmark || '');

        if (def.pincode && def.pincode.length === 6) {
          lookupRequestIdRef.current += 1;
          executePostalAndCourierLookup(def.pincode, lookupRequestIdRef.current);
        }
      }
    });
  }, [currentUser?.id]);

  // Handle Saved Address Switch
  const handleSelectSavedAddress = (addrId: string) => {
    setSelectedAddressId(addrId);
    if (addrId === 'new') {
      setPincode('');
      setAddressLine1('');
      setAddressLine2('');
      setLocality('');
      setCity('');
      setState('');
      setLandmark('');
      setVerifiedPostal(null);
      setCourierResult(null);
      setPostalLookupStatus('idle');
      setPostalErrorMessage('');
      setAvailableLocalities([]);
      return;
    }
    const match = savedAddresses.find((a) => a.id === addrId);
    if (match) {
      setFullName(match.fullName);
      setPhone(match.phone);
      setPincode(match.pincode);
      setAddressLine1(match.buildingHouse);
      setAddressLine2(match.streetAddress);
      setLocality(match.landmark || '');
      setCity(match.city);
      setState(match.state);
      setLandmark(match.landmark || '');

      if (match.pincode && match.pincode.length === 6) {
        lookupRequestIdRef.current += 1;
        executePostalAndCourierLookup(match.pincode, lookupRequestIdRef.current);
      }
    }
  };

  // Detailed items in order
  const checkoutItems = useMemo(() => {
    const items = cart.map((item) => {
      const prod = products.find((p) => p.id === item.id) || (directProduct?.id === item.id ? directProduct : undefined);
      return {
        ...item,
        product: prod,
        subtotal: (prod?.price || 0) * item.qty,
      };
    }).filter((i) => Boolean(i.product));

    // If cart is empty or pending injection but directProduct is ready, synthesize the direct item immediately!
    if (items.length === 0 && directProduct) {
      return [{
        id: directProduct.id,
        qty: directQtyParam || 1,
        product: directProduct,
        subtotal: (directProduct.price || 0) * (directQtyParam || 1),
      }];
    }

    return items;
  }, [cart, products, directProduct, directQtyParam]);

  // Pricing calculations synchronized with Website Settings
  const itemsSubtotal = checkoutItems.reduce((sum, item) => sum + item.subtotal, 0);

  const [shippingFee, setShippingFee] = useState(0);
  const currencySymbol = websiteSettings?.currencySymbol || '₹';
  const FIXED_PACKAGING_FEE = Number(websiteSettings?.packagingFee ?? 30);
  const FREE_SHIPPING_THRESHOLD = Number(websiteSettings?.freeShippingThreshold ?? 499);
  const STANDARD_SHIPPING_FEE = Number(websiteSettings?.shippingFee ?? 49);
  const isTestCoupon = ['RAZORPAYTEST', 'TEST100', 'FREE100', 'RAZORPAY1', 'TEST1'].includes(appliedCoupon);
  const packagingFee = isTestCoupon || couponWaivesPackaging ? 0 : FIXED_PACKAGING_FEE;
  const isFreeDelivery = itemsSubtotal >= FREE_SHIPPING_THRESHOLD;
  const calculatedShipping = isFreeDelivery ? 0 : (shippingFee > 0 ? shippingFee : STANDARD_SHIPPING_FEE);
  const effectiveShippingFee = isTestCoupon || couponWaivesShipping ? 0 : calculatedShipping;
  const grandTotal = Math.max(0, itemsSubtotal + packagingFee + effectiveShippingFee - couponDiscount);
  const formatINR = (n: number) => `${currencySymbol}${Math.round(n).toLocaleString('en-IN')}`;

  // Dynamic server-backed coupon handling (supports Supabase CMS coupons & fallback test coupons)
  const applyCouponByCode = async (rawCode: string) => {
    const clean = rawCode.trim();
    if (!clean) return;
    const result = await validateCouponCodeAsync(clean, itemsSubtotal);
    if (result.isValid) {
      setAppliedCoupon(result.code);
      setCouponDiscount(result.discountAmount);
      setCouponWaivesPackaging(Boolean((result as any).waivePackaging));
      setCouponWaivesShipping(Boolean((result as any).waiveShipping));
      showToast(result.message, 'tag');
    } else {
      showToast(result.message || 'Invalid coupon code', 'alert-circle');
    }
  };

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    await applyCouponByCode(couponInput);
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon('');
    setCouponDiscount(0);
    setCouponWaivesPackaging(false);
    setCouponWaivesShipping(false);
    setCouponInput('');
    showToast('Coupon removed.', 'tag');
  };

  // Dynamically re-evaluate applied coupon if itemsSubtotal changes
  useEffect(() => {
    let active = true;
    if (appliedCoupon && itemsSubtotal > 0) {
      validateCouponCodeAsync(appliedCoupon, itemsSubtotal)
        .then((result) => {
          if (!active) return;
          if (result.isValid) {
            setCouponDiscount(result.discountAmount);
            setCouponWaivesPackaging(Boolean((result as any).waivePackaging));
            setCouponWaivesShipping(Boolean((result as any).waiveShipping));
          } else {
            setAppliedCoupon('');
            setCouponDiscount(0);
            setCouponWaivesPackaging(false);
            setCouponWaivesShipping(false);
            showToast(result.message || 'Coupon not applicable for current cart subtotal.', 'info');
          }
        })
        .catch(() => {
          if (!active) return;
          const fallback = validateCouponCode(appliedCoupon, itemsSubtotal);
          if (fallback.isValid) setCouponDiscount(fallback.discountAmount);
        });
    } else if (itemsSubtotal === 0) {
      setCouponDiscount(0);
    }
    return () => {
      active = false;
    };
  }, [itemsSubtotal, appliedCoupon]);

  // Order Submission with Server Validation & Pre-payment Database Persistence
  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();

    if (checkoutItems.length === 0) {
      showToast('Your order cart is empty.', 'alert-circle');
      return;
    }

    if (!fullName.trim() || !phone.trim() || !addressLine1.trim() || !pincode.trim()) {
      showToast('Please fill in all required delivery address fields.', 'alert-circle');
      return;
    }

    if (phone.replace(/\D/g, '').length < 10) {
      showToast('Please enter a valid 10-digit mobile number.', 'alert-circle');
      return;
    }

    // Prevent duplicate submission
    if (isProcessing) return;
    setIsProcessing(true);

    try {
      // 1. Validate Order & Prices with trusted server endpoint
      const validateRes = await fetch('/api/checkout/validate-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: checkoutItems.map((ci) => ({
            id: ci.id,
            uuid: ci.product?.uuid,
            productUuid: ci.product?.uuid,
            slug: ci.product?.slug,
            qty: ci.qty,
            title: ci.product?.title,
            price: ci.product?.price,
            maker: ci.product?.maker,
            makerId: ci.product?.makerId,
            imageUrl: ci.product?.image,
            weightKg: ci.product?.weightKg || 0.5,
          })),
          couponCode: appliedCoupon,
          pincode,
          shippingFee: effectiveShippingFee,
          userEmail: currentUser?.email,
          userRole: userRole,
        }),
      });

      const validatedData = await validateRes.json().catch(() => ({}));
      const verifiedTotal = validatedData.totalAmount !== undefined ? validatedData.totalAmount : grandTotal;
      const authoritativePercent = Number(validatedData.makerEarningPercent || makerEarningPercent || 65);

      // 2. Prepare Customer Address object
      const shippingAddressObj: CustomerAddress = {
        id: selectedAddressId !== 'new' ? selectedAddressId : `addr_${Date.now()}`,
        userId: currentUser?.id,
        fullName: fullName.trim(),
        phone: phone.trim(),
        pincode: pincode.trim(),
        buildingHouse: addressLine1.trim(),
        streetAddress: addressLine2.trim() || locality.trim(),
        landmark: landmark.trim(),
        city: city.trim(),
        state: state.trim(),
        country: 'India',
        isDefault: true,
      };

      if (saveAddressForFuture && currentUser?.id) {
        saveCustomerAddress(shippingAddressObj).catch(() => {});
      }

      // 3. Snapshot Order Items with exact 2-decimal maker_share_amount & product UUIDs
      const round2 = (v: number) => Math.round(v * 100) / 100;
      const orderItemSnapshots: OrderItemSnapshot[] = checkoutItems.map((ci) => ({
        productId: ci.product!.id,
        productUuid: ci.product!.uuid,
        uuid: ci.product!.uuid,
        slug: ci.product!.slug,
        title: ci.product!.title,
        imageUrl: ci.product!.image,
        unitPrice: ci.product!.price,
        quantity: ci.qty,
        subtotal: round2(ci.subtotal),
        makerName: ci.product!.maker,
        makerId: ci.product!.makerId,
        makerEarningPercent: authoritativePercent,
        makerShareAmount: round2(ci.subtotal * (authoritativePercent / 100)),
        productionStatus: 'pending',
      }));

      const calculatedMakerShareAmount =
        validatedData.makerShareAmount !== undefined
          ? round2(Number(validatedData.makerShareAmount))
          : round2(orderItemSnapshots.reduce((s, it) => s + Number(it.makerShareAmount || 0), 0));

      const orderNum = `AK-2026-${Math.floor(10000 + Math.random() * 90000)}`;
      const awb = `NP-${Math.floor(100000 + Math.random() * 900000)}`;

      // Zero-Payable / 100% Free Promotional Test Flow (₹0 total)
      if (verifiedTotal === 0) {
        const freeOrderRecord = await createOrderRecord({
          orderNumber: orderNum,
          customerId: currentUser?.id,
          customerName: fullName.trim(),
          customerEmail: email.trim(),
          customerPhone: phone.trim(),
          shippingAddress: shippingAddressObj,
          amount: 0,
          itemsTotal: itemsSubtotal,
          packagingFee: 0,
          shippingFee: 0,
          discountAmount: couponDiscount,
          couponCode: appliedCoupon || undefined,
          makerEarningPercent: authoritativePercent,
          makerShareAmount: calculatedMakerShareAmount,
          makerShares: validatedData.makerShares,
          status: 'awaiting_maker_acceptance',
          paymentStatus: 'paid',
          paymentMethod: 'test_gateway',
          trackingAwb: awb,
          courierName: courierResult?.courierName || (courierResult?.serviceable ? 'NimbusPost Express Partner' : 'Standard Hub Dispatch'),
          items: orderItemSnapshots,
          makerId: checkoutItems[0]?.product?.makerId,
          makerName: checkoutItems[0]?.product?.maker,
          pickupPincode: checkoutItems[0]?.product?.pickupPincode || '110016',
        });

        setCompletedOrderNumber(orderNum);
        setCompletedTrackingAwb(awb);
        setCompletedOrderSnapshot(freeOrderRecord);
        confirmCheckout();
        setIsProcessing(false);
        setOrderComplete(true);
        showToast('100% Test Discount applied! Order confirmed.', 'check-circle');
        navigate(`/order-confirmation/${orderNum}`);
        return;
      }

      // Razorpay Prepaid Payment Flow
      // Pre-persist order in database before launching payment gateway to prevent zombie payments
      const initialPrepaidOrder = await createOrderRecord({
        orderNumber: orderNum,
        customerId: currentUser?.id,
        customerName: fullName.trim(),
        customerEmail: email.trim(),
        customerPhone: phone.trim(),
        shippingAddress: shippingAddressObj,
        amount: verifiedTotal,
        itemsTotal: itemsSubtotal,
        packagingFee,
        shippingFee: effectiveShippingFee,
        discountAmount: couponDiscount,
        couponCode: appliedCoupon || undefined,
        makerEarningPercent: authoritativePercent,
        makerShareAmount: calculatedMakerShareAmount,
        makerShares: validatedData.makerShares,
        status: 'order_placed',
        paymentStatus: 'pending',
        paymentMethod: 'razorpay',
        trackingAwb: awb,
        courierName: courierResult?.courierName || (courierResult?.serviceable ? 'NimbusPost Express Partner' : 'Standard Hub Dispatch'),
        items: orderItemSnapshots,
        makerId: checkoutItems[0]?.product?.makerId,
        makerName: checkoutItems[0]?.product?.maker,
        pickupPincode: checkoutItems[0]?.product?.pickupPincode || '110016',
      });

      await initiateRazorpayPayment({
        amount: verifiedTotal,
        orderNumber: orderNum,
        customerName: fullName.trim(),
        customerEmail: email.trim() || 'customer@artisanskart.in',
        customerPhone: phone.trim() || '9999999999',
        items: checkoutItems.map((ci) => ({
          id: ci.id,
          uuid: ci.product?.uuid,
          productUuid: ci.product?.uuid,
          slug: ci.product?.slug,
          qty: ci.qty,
          title: ci.product?.title,
          price: ci.product?.price,
          maker: ci.product?.maker,
          makerId: ci.product?.makerId,
          imageUrl: ci.product?.image,
          weightKg: ci.product?.weightKg || 0.5,
        })),
        couponCode: appliedCoupon,
        shippingFee: effectiveShippingFee,
        userEmail: currentUser?.email,
        userRole: userRole,
        description: `ArtisansKart Order #${orderNum} for ${checkoutItems.reduce((s, c) => s + c.qty, 0)} handcrafted creations`,
        notes: {
          order_number: orderNum,
        },
        onSuccess: async (payRes) => {
          const updatedAwb = `NP-${payRes.razorpayPaymentId.slice(-6).toUpperCase()}`;

          const confirmedRecord = await createOrderRecord({
            ...initialPrepaidOrder,
            orderNumber: orderNum,
            customerId: currentUser?.id,
            paymentStatus: 'paid',
            paymentGatewayOrderId: payRes.razorpayOrderId,
            paymentGatewayPaymentId: payRes.razorpayPaymentId,
            status: 'awaiting_maker_acceptance',
            trackingAwb: updatedAwb,
          });

          setCompletedOrderNumber(orderNum);
          setCompletedTrackingAwb(updatedAwb);
          setCompletedOrderSnapshot(confirmedRecord);
          confirmCheckout();
          setIsProcessing(false);
          setOrderComplete(true);
          showToast(`Payment verified! Order #${orderNum} placed.`, 'check-circle');
          navigate(`/order-confirmation/${orderNum}`);
        },
        onFailure: (err) => {
          setIsProcessing(false);
          showToast(err?.message || 'Payment was unsuccessful or cancelled.', 'alert-circle');
        },
        onDismiss: () => {
          setIsProcessing(false);
        },
      });
    } catch (err: any) {
      setIsProcessing(false);
      showToast(err?.message || 'Could not place order. Please try again.', 'alert-circle');
    }
  };

  // =========================================================
  // ORDER CONFIRMATION SCREEN
  // =========================================================
  if (orderComplete) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12 md:py-20 space-y-8 animate-in fade-in">
        {/* Success Header */}
        <div className="text-center space-y-3">
          <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-md">
            <CheckCircle2 className="w-9 h-9" />
          </div>
          <span className="badge-sage text-xs px-3 py-1 rounded-full font-semibold uppercase tracking-wider inline-block">
            Order Confirmed &amp; Dispatched to Studio
          </span>
          <h1 className="text-3xl sm:text-4xl font-black text-[#1E293B]">
            Thank You for Supporting Independent Artisans!
          </h1>
          <p className="text-slate-500 text-sm max-w-lg mx-auto">
            Your order has been routed directly to the artisan. Crafting will begin as soon as the studio accepts the order.
          </p>
        </div>

        {/* Order Details Card */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#e7e0d8] shadow-xs space-y-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-6 border-b border-[#e7e0d8]">
            <div>
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Order Reference</span>
              <p className="text-xl font-black text-[#1E293B] font-mono">{completedOrderNumber}</p>
            </div>
            <div className="text-left sm:text-right">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Courier Tracking AWB (NimbusPost)</span>
              <p className="text-sm font-bold text-[#C85A32] font-mono">{completedTrackingAwb}</p>
            </div>
          </div>

          {/* Workflow Status Timeline */}
          <div className="space-y-2">
            <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider">Live Production &amp; Delivery Timeline</h3>
            <OrderTimeline
              order={
                completedOrderSnapshot || {
                  id: Date.now(),
                  orderNumber: completedOrderNumber,
                  status: 'awaiting_maker_acceptance',
                  trackingAwb: completedTrackingAwb,
                  courierName: 'NimbusPost Express Partner',
                  amount: completedOrderSnapshot?.amount || grandTotal,
                  itemsTotal: itemsSubtotal,
                  product: checkoutItems.map((c) => c.product?.title).join(', '),
                  qty: checkoutItems.reduce((s, c) => s + c.qty, 0),
                  city: `${city}, ${state}`,
                  deadline: '3-4 business days',
                  shippingFee: 0,
                  discountAmount: couponDiscount,
                  customerName: fullName,
                  paymentStatus: 'paid',
                  paymentMethod: 'razorpay',
                }
              }
            />
          </div>

          {/* Shipping Address Review */}
          <div className="p-4 rounded-2xl bg-[#FAF9F6] border border-[#e7e0d8] space-y-1">
            <span className="text-[11px] font-bold text-slate-400 uppercase">Delivery Destination</span>
            <p className="text-xs font-bold text-slate-800">{fullName} • {phone}</p>
            <p className="text-xs text-slate-600">
              {addressLine1}, {addressLine2 ? `${addressLine2}, ` : ''}{city}, {state} - {pincode}
            </p>
          </div>

          {/* Actions */}
          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <Link
              to={`/track/${completedOrderNumber}`}
              className="flex-1 py-3.5 px-4 rounded-2xl text-xs sm:text-sm font-bold bg-[#C85A32] text-white hover:bg-[#b04a25] text-center transition shadow-md"
            >
              Track Order Live ({completedOrderNumber})
            </Link>
            <Link
              to="/marketplace"
              className="flex-1 py-3.5 px-4 rounded-2xl text-xs sm:text-sm font-bold bg-[#1E293B] text-white hover:bg-slate-800 text-center transition shadow-md"
            >
              Continue Exploring Creations
            </Link>
            <Link
              to="/"
              className="py-3.5 px-4 rounded-2xl text-xs sm:text-sm font-bold border border-slate-300 text-slate-700 hover:bg-slate-50 text-center transition"
            >
              Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================
  // LOADING / EMPTY CART GUARD
  // =========================================================
  if (isDirectLoading && checkoutItems.length === 0 && !orderComplete) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-6">
        <div className="w-16 h-16 rounded-full bg-[#C85A32]/10 text-[#C85A32] flex items-center justify-center mx-auto">
          <RefreshCw className="w-8 h-8 animate-spin" />
        </div>
        <div className="space-y-2">
          <h2 className="text-2xl font-black text-[#1E293B]">Preparing Your Checkout...</h2>
          <p className="text-sm text-slate-500">
            Fetching product details and calculating live shipping rates for your creation.
          </p>
        </div>
      </div>
    );
  }

  if (checkoutItems.length === 0 && !orderComplete) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 sm:py-24 text-center space-y-6">
        <div className="w-20 h-20 rounded-full bg-amber-50 text-[#C85A32] flex items-center justify-center mx-auto shadow-xs border border-amber-100">
          <Package className="w-10 h-10" />
        </div>
        <div className="space-y-2">
          <h2 className="text-2xl sm:text-3xl font-black text-[#1E293B]">Your Checkout is Empty</h2>
          <p className="text-sm text-slate-600 max-w-md mx-auto">
            You don't have any handcrafted items queued for checkout. Browse our collection of independent artisan creations to begin.
          </p>
        </div>
        <div className="pt-2 flex flex-col sm:flex-row justify-center gap-3">
          <Link
            to="/marketplace"
            className="inline-flex items-center justify-center px-6 py-3.5 rounded-2xl text-xs sm:text-sm font-bold bg-[#C85A32] text-white hover:bg-[#b04a25] transition shadow-md"
          >
            Explore Marketplace
          </Link>
          <Link
            to="/"
            className="inline-flex items-center justify-center px-6 py-3.5 rounded-2xl text-xs sm:text-sm font-bold border border-slate-300 text-slate-700 hover:bg-slate-50 transition"
          >
            Return to Home
          </Link>
        </div>
      </div>
    );
  }

  // =========================================================
  // CHECKOUT PAGE MAIN VIEW
  // =========================================================
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8">
      <SEO
        title="Checkout & Order Placement | ArtisansKart"
        description="Complete your ArtisansKart handmade craft purchase securely via Razorpay."
        canonicalPath="/checkout"
        noIndex
      />
      {/* Header & Back Link */}
      <div className="flex items-center justify-between border-b border-[#e7e0d8] pb-4">
        <div>
          <button
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-[#C85A32] transition cursor-pointer mb-1"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Shop
          </button>
          <h1 className="text-2xl sm:text-3xl font-black text-[#1E293B]">
            Checkout &amp; Order Placement
          </h1>
        </div>

        <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-full border border-emerald-200">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          <span>256-bit Secure Checkout</span>
        </div>
      </div>

      <form onSubmit={handleSubmitOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        {/* =========================================================
            LEFT COLUMN (7 cols): SAVED ADDRESSES & DELIVERY FORM
        ========================================================= */}
        <div className="lg:col-span-7 space-y-8">
          {/* Saved Addresses Selector (if user has any) */}
          {savedAddresses.length > 0 && (
            <div className="bg-white rounded-3xl p-6 border border-[#e7e0d8] shadow-xs space-y-4">
              <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                <Home className="w-4 h-4 text-[#C85A32]" />
                Select a Saved Delivery Address
              </h2>

              <div className="grid sm:grid-cols-2 gap-3">
                {savedAddresses.map((addr) => (
                  <div
                    key={addr.id}
                    onClick={() => handleSelectSavedAddress(addr.id)}
                    className={`p-3.5 rounded-2xl border-2 transition cursor-pointer text-xs space-y-1 ${
                      selectedAddressId === addr.id
                        ? 'border-[#C85A32] bg-[#FAF9F6] shadow-2xs'
                        : 'border-slate-200 hover:border-slate-300 bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between font-bold text-slate-800">
                      <span>{addr.fullName}</span>
                      {selectedAddressId === addr.id && (
                        <Check className="w-4 h-4 text-[#C85A32]" />
                      )}
                    </div>
                    <p className="text-slate-500 truncate">{addr.buildingHouse}, {addr.streetAddress}</p>
                    <p className="text-slate-600 font-medium">{addr.city}, {addr.state} - {addr.pincode}</p>
                  </div>
                ))}

                <div
                  onClick={() => handleSelectSavedAddress('new')}
                  className={`p-3.5 rounded-2xl border-2 border-dashed transition cursor-pointer text-xs flex items-center justify-center gap-2 font-bold ${
                    selectedAddressId === 'new'
                      ? 'border-[#C85A32] text-[#C85A32] bg-[#FAF9F6]'
                      : 'border-slate-300 text-slate-500 hover:border-slate-400'
                  }`}
                >
                  <MapPin className="w-4 h-4" />
                  <span>+ Enter a New Address</span>
                </div>
              </div>
            </div>
          )}

          {/* Delivery Address Input Section */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#e7e0d8] shadow-xs space-y-6">
            <div className="border-b border-[#e7e0d8] pb-3">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#C85A32]" />
                Delivery Address Information
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Ensure phone and PIN code are accurate for verified courier delivery.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              {/* Full Name */}
              <div className="space-y-1 sm:col-span-2">
                <label className="font-bold text-slate-700">Full Name *</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Priya Sharma"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-[#C85A32] bg-white text-xs"
                />
              </div>

              {/* Mobile Phone */}
              <div className="space-y-1">
                <label className="font-bold text-slate-700">10-Digit Mobile Number *</label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-semibold">+91</span>
                  <input
                    type="tel"
                    required
                    maxLength={10}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                    placeholder="9876543210"
                    className="w-full pl-11 pr-3 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-[#C85A32] bg-white text-xs"
                  />
                </div>
              </div>

              {/* Email Address */}
              <div className="space-y-1">
                <label className="font-bold text-slate-700">Email Address (for order receipts)</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="priya@example.com"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-[#C85A32] bg-white text-xs"
                />
              </div>

              {/* PIN Code with Authentic Postal Directory Auto-Lookup */}
              <div className="space-y-1 sm:col-span-2">
                <div className="flex items-center justify-between">
                  <label className="font-bold text-slate-700 flex items-center gap-1.5">
                    <span>6-Digit Indian PIN Code *</span>
                    <span className="text-[10px] text-slate-400 font-normal">(All India supported)</span>
                  </label>
                  {postalLookupStatus === 'loading' && (
                    <span className="text-[11px] text-[#C85A32] flex items-center gap-1 font-semibold animate-pulse">
                      <RefreshCw className="w-3 h-3 animate-spin" /> Verifying postal directory...
                    </span>
                  )}
                </div>

                <div className="relative">
                  <input
                    type="text"
                    required
                    maxLength={6}
                    value={pincode}
                    onChange={(e) => handlePincodeChange(e.target.value)}
                    placeholder="Enter 6-digit PIN code (e.g. 110001, 560034, 400001)"
                    className={`w-full px-3.5 py-2.5 rounded-xl border focus:outline-none bg-white text-xs font-mono font-bold transition ${
                      postalLookupStatus === 'error' && postalErrorCode !== 'LOOKUP_FAILED'
                        ? 'border-red-400 focus:border-red-500 bg-red-50/20'
                        : postalLookupStatus === 'success'
                        ? 'border-emerald-400 focus:border-emerald-500'
                        : 'border-slate-300 focus:border-[#C85A32]'
                    }`}
                  />
                  {postalLookupStatus === 'success' && (
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-emerald-600">
                      <CheckCircle2 className="w-4 h-4" />
                    </span>
                  )}
                </div>

                {/* Honest Error State: Invalid PIN or Not Found */}
                {postalLookupStatus === 'error' && postalErrorCode !== 'LOOKUP_FAILED' && (
                  <div className="mt-1.5 p-3 rounded-xl bg-red-50 border border-red-200 text-red-900 text-xs flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                      <div>
                        <p className="font-bold">{postalErrorMessage}</p>
                        <p className="text-[11px] text-red-700 mt-0.5">
                          {postalErrorCode === 'INVALID_PINCODE'
                            ? 'Please ensure you entered a standard 6-digit numeric Indian postal code.'
                            : 'This PIN code was not found in authentic Indian postal directory records.'}
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Graceful Manual Fallback Info Banner */}
                {postalErrorCode === 'LOOKUP_FAILED' && (
                  <div className="mt-1.5 p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                      <span>Unable to auto-fill address details. Please fill them manually.</span>
                    </div>
                    <button
                      type="button"
                      onClick={handleRetryLookup}
                      className="px-3 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold text-[11px] transition cursor-pointer shrink-0"
                    >
                      Retry
                    </button>
                  </div>
                )}

                {/* Verified Postal Registry Result: Authentic locality, district, state */}
                {postalLookupStatus === 'success' && verifiedPostal && (
                  <div className="mt-1.5 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-950 text-xs space-y-1.5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span className="font-bold text-emerald-900">
                          Verified Postal Location: {verifiedPostal.district}, {verifiedPostal.state}
                        </span>
                      </div>
                      <span className="text-[10px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full font-bold">
                        PIN {verifiedPostal.pincode}
                      </span>
                    </div>

                    {/* Multiple Post Offices / Localities selector */}
                    {availableLocalities.length > 1 && (
                      <div className="pt-2 border-t border-emerald-200/80">
                        <label className="font-bold text-slate-700 block text-[11px] mb-1">
                          Select Delivery Post Office / Locality ({availableLocalities.length} found in this PIN):
                        </label>
                        <select
                          value={locality}
                          onChange={(e) => setLocality(e.target.value)}
                          className="w-full px-3 py-1.5 rounded-lg border border-emerald-300 bg-white text-xs font-semibold text-slate-800 focus:outline-none focus:border-[#C85A32]"
                        >
                          {availableLocalities.map((loc) => (
                            <option key={loc} value={loc}>
                              {loc}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>
                )}

                {/* Separate Courier Delivery Status (NimbusPost) */}
                {courierStatus === 'loading' && (
                  <div className="mt-1 p-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-600 text-[11px] flex items-center gap-1.5">
                    <RefreshCw className="w-3 h-3 animate-spin text-[#C85A32]" />
                    <span>Checking courier serviceability &amp; delivery time for PIN {pincode}...</span>
                  </div>
                )}

                {courierStatus === 'checked' && courierResult && (
                  <div
                    className={`mt-1.5 p-2.5 rounded-xl text-xs flex items-center justify-between gap-2 border ${
                      courierResult.serviceable
                        ? 'bg-blue-50 border-blue-200 text-blue-950'
                        : courierResult.courierAvailable
                        ? 'bg-amber-50 border-amber-200 text-amber-950'
                        : 'bg-slate-50 border-slate-200 text-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <Truck className={`w-4 h-4 shrink-0 ${courierResult.serviceable ? 'text-blue-600' : 'text-slate-500'}`} />
                      <div>
                        {courierResult.serviceable && courierResult.courierName ? (
                          <p className="font-bold text-blue-900">
                            Serviceable via {courierResult.courierName}
                            {courierResult.etd ? ` • ${courierResult.etd}` : ''}
                          </p>
                        ) : courierResult.courierAvailable ? (
                          <p className="font-bold text-amber-900">
                            Courier service currently outside standard zone for this PIN.
                          </p>
                        ) : (
                          <p className="font-medium text-slate-700">
                            Postal location verified. Courier routing under standard dispatch.
                          </p>
                        )}
                      </div>
                    </div>
                    {courierResult.serviceable && (
                      <span className="text-[10px] font-bold bg-white text-blue-800 px-2.5 py-1 rounded-full border border-blue-200 shrink-0">
                        {packagingFee === 0 ? 'Free Packaging' : `₹${packagingFee} Packaging Fee`}
                      </span>
                    )}
                  </div>
                )}
              </div>

              {/* Address Line 1 */}
              <div className="space-y-1 sm:col-span-2">
                <label className="font-bold text-slate-700">Flat / House No. / Building / Floor *</label>
                <input
                  type="text"
                  required
                  value={addressLine1}
                  onChange={(e) => setAddressLine1(e.target.value)}
                  placeholder="e.g. Flat 402, Green Glen Apartments"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-[#C85A32] bg-white text-xs"
                />
              </div>

              {/* Address Line 2 */}
              <div className="space-y-1 sm:col-span-2">
                <label className="font-bold text-slate-700">Street / Area / Sector</label>
                <input
                  type="text"
                  value={addressLine2}
                  onChange={(e) => setAddressLine2(e.target.value)}
                  placeholder="e.g. Outer Ring Road, 4th Cross"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-[#C85A32] bg-white text-xs"
                />
              </div>

              {/* Locality / Sub-area (if user wants to customize) */}
              <div className="space-y-1 sm:col-span-2">
                <label className="font-bold text-slate-700">Locality / Post Office Name *</label>
                <input
                  type="text"
                  required
                  value={locality}
                  onChange={(e) => setLocality(e.target.value)}
                  placeholder="e.g. Connaught Place, Koramangala, etc."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-[#C85A32] bg-white text-xs"
                />
              </div>

              {/* City & State (prefilled from authentic postal directory) */}
              <div className="space-y-1">
                <label className="font-bold text-slate-700 flex items-center justify-between">
                  <span>City / District *</span>
                  {postalLookupStatus === 'success' && (
                    <span className="text-[10px] text-emerald-600 font-semibold">✓ Verified</span>
                  )}
                </label>
                <input
                  type="text"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Auto-filled from postal directory"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-[#C85A32] bg-white text-xs"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700 flex items-center justify-between">
                  <span>State *</span>
                  {postalLookupStatus === 'success' && (
                    <span className="text-[10px] text-emerald-600 font-semibold">✓ Verified</span>
                  )}
                </label>
                <input
                  type="text"
                  required
                  value={state}
                  onChange={(e) => setState(e.target.value)}
                  placeholder="Auto-filled from postal directory"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-[#C85A32] bg-white text-xs"
                />
              </div>

              {/* Landmark */}
              <div className="space-y-1 sm:col-span-2">
                <label className="font-bold text-slate-700">Landmark (Optional)</label>
                <input
                  type="text"
                  value={landmark}
                  onChange={(e) => setLandmark(e.target.value)}
                  placeholder="e.g. Opposite Central Mall"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-[#C85A32] bg-white text-xs"
                />
              </div>
            </div>

            {/* Save Address Toggle */}
            <div className="pt-2 flex items-center gap-2">
              <input
                type="checkbox"
                id="saveAddressCheckbox"
                checked={saveAddressForFuture}
                onChange={(e) => setSaveAddressForFuture(e.target.checked)}
                className="w-4 h-4 rounded text-[#C85A32] focus:ring-[#C85A32] cursor-pointer"
              />
              <label htmlFor="saveAddressCheckbox" className="text-xs text-slate-600 cursor-pointer">
                Save this delivery address to my account for future orders
              </label>
            </div>
          </div>

          {/* Payment Method Selection - Now Pre-paid Only */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#e7e0d8] shadow-xs space-y-4">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-[#C85A32]" />
              Secure Online Payment
            </h2>

            <div className="p-4 rounded-2xl border-2 border-[#C85A32] bg-[#FAF9F6] shadow-xs flex flex-col justify-between space-y-2">
              <div className="flex items-center justify-between font-bold text-slate-900">
                <span className="flex items-center gap-2">
                  <CreditCard className="w-4 h-4 text-blue-600" />
                  Online Payment (Razorpay)
                </span>
                <span className="text-[10px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full font-bold">
                  Enabled
                </span>
              </div>
              <p className="text-slate-500 leading-relaxed text-[11px]">
                Pay securely via UPI (Google Pay, PhonePe, Paytm), Debit/Credit Cards, or NetBanking.
              </p>
            </div>
          </div>
        </div>

        {/* =========================================================
            RIGHT COLUMN (5 cols): ORDER SUMMARY & COST BREAKDOWN
        ========================================================= */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white rounded-3xl p-6 border border-[#e7e0d8] shadow-xs space-y-6">
            <h2 className="text-base font-bold text-slate-900 flex items-center justify-between border-b pb-3">
              <span>Order Summary</span>
              <span className="text-xs font-semibold text-slate-500">{checkoutItems.length} items</span>
            </h2>

            {/* Items List with Live Qty Edit */}
            <div className="space-y-4 max-h-96 overflow-y-auto pr-1">
              {checkoutItems.map((item) => (
                <div key={item.id} className="flex gap-3 items-start pb-3 border-b border-slate-100 last:border-b-0">
                  <img
                    src={item.product?.image}
                    alt={item.product?.title}
                    className="w-16 h-16 rounded-2xl object-cover bg-slate-50 border shrink-0"
                  />
                  <div className="flex-1 min-w-0 space-y-1">
                    <h3 className="text-xs font-bold text-slate-900 leading-tight line-clamp-1">
                      {item.product?.title}
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      Crafted by <strong>{item.product?.maker}</strong>
                    </p>

                    <div className="flex items-center justify-between pt-1">
                      {/* Qty Counter */}
                      <div className="inline-flex items-center border border-slate-200 rounded-lg text-xs">
                        <button
                          type="button"
                          onClick={() => changeQty(item.id, -1)}
                          className="w-6 h-6 flex items-center justify-center hover:bg-slate-100 font-bold"
                        >
                          -
                        </button>
                        <span className="w-7 text-center font-bold">{item.qty}</span>
                        <button
                          type="button"
                          onClick={() => changeQty(item.id, 1)}
                          className="w-6 h-6 flex items-center justify-center hover:bg-slate-100 font-bold"
                        >
                          +
                        </button>
                      </div>

                      <span className="text-xs font-black text-slate-900">{formatINR(item.subtotal)}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Coupon Code Section */}
            <div className="pt-2 border-t border-[#e7e0d8]">
              {appliedCoupon ? (
                <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs flex items-center justify-between text-emerald-900">
                  <div className="flex items-center gap-2">
                    <Tag className="w-4 h-4 text-emerald-600" />
                    <span>Coupon <strong>{appliedCoupon}</strong> (-{formatINR(couponDiscount)})</span>
                  </div>
                  <button
                    type="button"
                    onClick={handleRemoveCoupon}
                    className="text-xs font-bold text-emerald-700 hover:underline cursor-pointer"
                  >
                    Remove
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                      placeholder="Coupon code (e.g. RAZORPAYTEST)"
                      className="flex-1 px-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:border-[#C85A32]"
                    />
                    <button
                      type="button"
                      onClick={handleApplyCoupon}
                      className="px-4 py-2 text-xs font-bold rounded-xl bg-slate-900 text-white hover:bg-slate-800 transition cursor-pointer"
                    >
                      Apply
                    </button>
                  </div>
                  <div className="flex items-center gap-1.5 flex-wrap text-[11px] text-slate-500">
                    <span className="font-semibold text-slate-400">Testing Coupon:</span>
                    <button
                      type="button"
                      onClick={() => {
                        setCouponInput('RAZORPAYTEST');
                        applyCouponByCode('RAZORPAYTEST');
                      }}
                      className="px-2 py-0.5 rounded-md bg-[#C85A32]/10 text-[#C85A32] font-mono font-bold hover:bg-[#C85A32]/20 transition cursor-pointer"
                      title="Apply 100% discount for testing"
                    >
                      RAZORPAYTEST (100% OFF)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setCouponInput('RAZORPAY1');
                        applyCouponByCode('RAZORPAY1');
                      }}
                      className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-mono font-bold hover:bg-slate-200 transition cursor-pointer"
                      title="Apply ₹1 token charge for Razorpay gateway testing"
                    >
                      RAZORPAY1 (₹1 Gateway Test)
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Cost Breakdown */}
            <div className="pt-3 border-t border-[#e7e0d8] space-y-2 text-xs text-slate-600">
              <div className="flex items-center justify-between">
                <span>Items Subtotal</span>
                <span className="font-bold text-slate-900">{formatINR(itemsSubtotal)}</span>
              </div>

              {couponDiscount > 0 && (
                <div className="flex items-center justify-between text-emerald-700 font-semibold">
                  <span>Coupon Savings</span>
                  <span>-{formatINR(couponDiscount)}</span>
                </div>
              )}

              <div className="flex items-center justify-between">
                <span>Packaging Fee</span>
                <span className="font-bold text-slate-900">
                  {packagingFee === 0 ? (
                    <span className="text-emerald-700 font-semibold">FREE</span>
                  ) : (
                    formatINR(packagingFee)
                  )}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span>Delivery &amp; Courier Fee</span>
                <span className="font-bold text-slate-900">
                  {shippingFee === 0 ? (
                    <span className="text-emerald-700 font-semibold">FREE</span>
                  ) : (
                    formatINR(shippingFee)
                  )}
                </span>
              </div>

              <div className="flex items-center justify-between text-slate-500 text-[11px]">
                <span>Taxes &amp; GST</span>
                <span>Included</span>
              </div>

              <div className="pt-3 border-t border-[#e7e0d8] flex items-center justify-between text-base font-black text-slate-900">
                <span>Final Payable</span>
                <span className="text-xl text-[#C85A32]">{formatINR(grandTotal)}</span>
              </div>
            </div>

            {/* Place Order Button */}
            <button
              type="submit"
              disabled={isProcessing || checkoutItems.length === 0}
              className="w-full py-4 rounded-2xl bg-[#C85A32] hover:bg-[#a04321] text-white font-black text-sm shadow-lg shadow-[#C85A32]/25 active:scale-[0.98] transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {isProcessing ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Processing Secure Order...</span>
                </>
              ) : grandTotal === 0 ? (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Confirm 100% Free Test Order (₹0)</span>
                </>
              ) : (
                <>
                  <Lock className="w-4 h-4" />
                  <span>Place Order &amp; Pay {formatINR(grandTotal)}</span>
                </>
              )}
            </button>

            <p className="text-[11px] text-center text-slate-500 leading-relaxed">
              By placing this order, you agree to ArtisansKart&apos;s{' '}
              <Link to="/terms-and-conditions" className="text-[#C85A32] hover:underline font-semibold">Terms &amp; Conditions</Link>,{' '}
              <Link to="/shipping-policy" className="text-[#C85A32] hover:underline font-semibold">Shipping Policy</Link>,{' '}
              <Link to="/returns-refund-policy" className="text-[#C85A32] hover:underline font-semibold">Returns Policy</Link>, and{' '}
              <Link to="/privacy-policy" className="text-[#C85A32] hover:underline font-semibold">Privacy Policy</Link>.
            </p>
          </div>
        </div>
      </form>
    </div>
  );
};
