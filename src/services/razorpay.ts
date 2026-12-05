/**
 * ArtisansKart - Razorpay Client Checkout Integration Helper
 *
 * Strictly enforces server-side order creation (/api/payment/create-order),
 * real Razorpay Checkout SDK execution, and cryptographic HMAC-SHA256 verification (/api/payment/verify).
 * No simulated modals or free-order bypasses are permitted.
 */

declare global {
  interface Window {
    Razorpay?: any;
  }
}

export interface RazorpayPaymentOptions {
  amount: number; // in INR
  orderNumber?: string;
  customerName?: string;
  customerEmail?: string;
  customerPhone?: string;
  description?: string;
  notes?: Record<string, string>;
  items?: any[];
  couponCode?: string;
  shippingFee?: number;
  userEmail?: string;
  userRole?: string;
  onSuccess: (paymentResult: {
    razorpayOrderId: string;
    razorpayPaymentId: string;
    razorpaySignature: string;
    order?: any;
  }) => void;
  onFailure?: (error: any) => void;
  onDismiss?: () => void;
}

export async function initiateRazorpayPayment(options: RazorpayPaymentOptions): Promise<void> {
  if (!Number.isFinite(options.amount) || options.amount < 1) {
    throw new Error('Invalid payable amount. Verified online payment of at least ₹1 is required.');
  }

  // 1. Create order on the server
  let response: Response;
  try {
    response = await fetch('/api/payment/create-order', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        amount: options.amount,
        orderNumber: options.orderNumber,
        receipt: options.orderNumber || `rcpt_${Date.now()}`,
        items: options.items,
        couponCode: options.couponCode,
        shippingFee: options.shippingFee,
        userEmail: options.userEmail || options.customerEmail,
        userRole: options.userRole,
        notes: {
          order_number: options.orderNumber || '',
          ...(options.notes || {}),
        },
      }),
    });
  } catch (netErr: any) {
    console.error('[Razorpay Network Error] Failed to reach /api/payment/create-order endpoint:', netErr);
    throw new Error(`Network error connecting to payment gateway: ${netErr?.message || 'Check API route'}`);
  }

  if (!response.ok) {
    const errData = await response.json().catch(() => ({
      error: `Payment server returned HTTP ${response.status}.`,
    }));

    const errorMessage =
      typeof errData.error === 'string'
        ? errData.error
        : errData.error?.description || errData.message || 'Failed to initiate payment gateway order.';
    throw new Error(errorMessage);
  }

  const orderData = await response.json();
  if (orderData.success === false) {
    const errMsg =
      typeof orderData.error === 'string'
        ? orderData.error
        : orderData.error?.description || orderData.message || 'Failed to initiate payment gateway order.';
    throw new Error(errMsg);
  }

  const orderId = orderData.orderId || orderData.id;
  const { amount, currency, keyId: serverKeyId, gateway } = orderData;

  const rawKey =
    serverKeyId ||
    (import.meta as any).env?.VITE_RAZORPAY_KEY_ID ||
    (import.meta as any).env?.NEXT_PUBLIC_RAZORPAY_KEY_ID ||
    '';
  const effectiveKeyId = String(rawKey).replace(/^["']|["']$/g, '').trim();

  if (gateway !== 'razorpay' || !orderId || !effectiveKeyId || !Number.isInteger(amount) || amount < 100) {
    throw new Error('Payment gateway could not initialize a verified Razorpay order. Please contact support.');
  }

  // 2. Load official Razorpay Checkout script
  if (typeof window.Razorpay === 'undefined') {
    await new Promise<void>((resolve, reject) => {
      const existingScript = document.querySelector('script[src*="checkout.razorpay.com"]');
      if (existingScript) {
        existingScript.addEventListener('load', () => resolve());
        existingScript.addEventListener('error', () => reject(new Error('Razorpay SDK failed to load')));
        return;
      }
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.async = true;
      script.onload = () => resolve();
      script.onerror = () => reject(new Error('Razorpay SDK could not be loaded'));
      document.body.appendChild(script);
    });
  }

  // 3. Configure and open Razorpay checkout modal
  const rzpOptions = {
    key: effectiveKeyId,
    amount,
    currency: currency || 'INR',
    name: 'ArtisansKart',
    description: options.description || 'Handcrafted Artisan Crafts Purchase',
    image: '/assets/aistudio/Elegant_Copper_Ribbon_Monogram_A_be868c52.png',
    order_id: orderId,
    prefill: {
      name: options.customerName || '',
      email: options.customerEmail || '',
      contact: options.customerPhone || '',
    },
    theme: {
      color: '#C86D51',
    },
    modal: {
      ondismiss: () => {
        if (options.onDismiss) {
          options.onDismiss();
        }
      },
    },
    handler: async (paymentResponse: any) => {
      try {
        const verifyRes = await fetch('/api/payment/verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            razorpayOrderId: paymentResponse.razorpay_order_id,
            razorpayPaymentId: paymentResponse.razorpay_payment_id,
            razorpaySignature: paymentResponse.razorpay_signature,
            orderNumber: options.orderNumber,
            items: options.items,
            customerName: options.customerName,
            customerEmail: options.customerEmail,
            customerPhone: options.customerPhone,
            shippingFee: options.shippingFee,
            couponCode: options.couponCode,
          }),
        });

        const verifyData = await verifyRes.json().catch(() => ({}));
        if (verifyRes.ok && verifyData.verified) {
          options.onSuccess({
            razorpayOrderId: paymentResponse.razorpay_order_id,
            razorpayPaymentId: paymentResponse.razorpay_payment_id,
            razorpaySignature: paymentResponse.razorpay_signature,
            order: verifyData.order,
          });
        } else {
          throw new Error(verifyData.error || 'Payment signature verification failed.');
        }
      } catch (err) {
        if (options.onFailure) {
          options.onFailure(err);
        }
      }
    },
  };

  const rzpInstance = new window.Razorpay(rzpOptions);
  rzpInstance.on('payment.failed', function (resp: any) {
    fetch('/api/payment/record-failure', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        orderNumber: options.orderNumber,
        error: resp.error,
      }),
    }).catch(() => {});

    if (options.onFailure) {
      options.onFailure(resp.error || new Error('Payment attempt failed.'));
    }
  });
  rzpInstance.open();
}
