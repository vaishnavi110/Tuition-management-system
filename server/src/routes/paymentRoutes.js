const express = require('express');
const router = express.Router();
const https = require('https');
const crypto = require('crypto');
const { verifyToken } = require('../middleware/authMiddleware');
const { markInvoicePaid, resetDemoInvoicePayment } = require('../controllers/billingController');

const IS_PROD = process.env.NODE_ENV === 'production';
const SANDBOX_ORDERS = new Map();

const hasConfiguredRazorpayKeys = () => {
  const keyId = process.env.RAZORPAY_KEY_ID || '';
  const keySecret = process.env.RAZORPAY_KEY_SECRET || '';
  return Boolean(
    keyId &&
    keySecret &&
    !keyId.includes('placeholder') &&
    !keySecret.includes('placeholder')
  );
};

const safeHexEqual = (expectedHex, receivedHex) => {
  const a = Buffer.from(String(expectedHex || ''), 'utf8');
  const b = Buffer.from(String(receivedHex || ''), 'utf8');
  return a.length > 0 && a.length === b.length && crypto.timingSafeEqual(a, b);
};

/**
 * Helper to call Razorpay REST API
 */
const createRazorpayLiveOrder = (keyId, keySecret, amountInPaise, receiptId) => {
  return new Promise((resolve, reject) => {
    const auth = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
    const payload = JSON.stringify({
      amount: amountInPaise,
      currency: 'INR',
      receipt: receiptId || `rec_${Date.now()}`
    });

    const req = https.request(
      {
        hostname: 'api.razorpay.com',
        port: 443,
        path: '/v1/orders',
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(payload),
          'Authorization': `Basic ${auth}`
        }
      },
      (res) => {
        let data = '';
        res.on('data', (chunk) => (data += chunk));
        res.on('end', () => {
          try {
            const parsed = JSON.parse(data);
            if (res.statusCode >= 200 && res.statusCode < 300) {
              resolve(parsed);
            } else {
              reject(new Error(parsed.error?.description || 'Razorpay order creation rejected'));
            }
          } catch (e) {
            reject(e);
          }
        });
      }
    );

    req.on('error', reject);
    req.write(payload);
    req.end();
  });
};

/**
 * GET /api/payment/config
 * Provides client with Razorpay configuration (gracefully reports whether live/test API keys are active)
 */
router.get('/config', (req, res) => {
  const configured = hasConfiguredRazorpayKeys();
  const keyId = configured ? process.env.RAZORPAY_KEY_ID : null;
  res.json({
    success: true,
    keyId,
    hasValidKeys: configured,
    isTestMode: !keyId || keyId.startsWith('rzp_test_'),
    currency: 'INR',
    merchantName: 'TuitionHub Coaching Academy'
  });
});

/**
 * POST /api/payment/create-order
 * Generates official Razorpay order when keys are configured, or a deterministic sandbox order otherwise
 */
router.post('/create-order', verifyToken, async (req, res) => {
  try {
    const now = new Date();
    const { amount, receiptId, studentName, studentId, month = now.getMonth() + 1, year = now.getFullYear() } = req.body;

    if (!amount || Number(amount) <= 0) {
      return res.status(400).json({
        success: false,
        message: 'A valid billing amount greater than 0 is required'
      });
    }

    const amountInPaise = Math.round(Number(amount) * 100);
    // Students can only initiate payment orders for their own authenticated account
    const resolvedStudentId = req.user.role === 'STUDENT' ? req.user.id : (studentId || req.user.id);
    const resolvedStudentName = req.user.role === 'STUDENT' ? req.user.name : (studentName || req.user.name || 'Student');

    if (hasConfiguredRazorpayKeys()) {
      const keyId = process.env.RAZORPAY_KEY_ID;
      const keySecret = process.env.RAZORPAY_KEY_SECRET;
      try {
        const razorpayOrder = await createRazorpayLiveOrder(keyId, keySecret, amountInPaise, receiptId);
        SANDBOX_ORDERS.set(razorpayOrder.id, {
          studentId: resolvedStudentId,
          studentName: resolvedStudentName,
          month: Number(month),
          year: Number(year),
          amount: Number(amount)
        });
        return res.status(201).json({
          success: true,
          order: {
            id: razorpayOrder.id,
            amount: razorpayOrder.amount,
            currency: razorpayOrder.currency,
            receipt: razorpayOrder.receipt,
            status: razorpayOrder.status,
            studentName: resolvedStudentName,
            createdAt: new Date().toISOString()
          }
        });
      } catch (apiErr) {
        console.warn('Razorpay Live Order API failed, using sandbox fallback:', apiErr.message);
      }
    }

    // Built-in sandbox order when Razorpay API keys are not yet configured
    const fallbackOrderId = `order_test_${Date.now().toString(36)}_${Math.random().toString(36).substring(2, 7)}`;
    SANDBOX_ORDERS.set(fallbackOrderId, {
      studentId: resolvedStudentId,
      studentName: resolvedStudentName,
      month: Number(month),
      year: Number(year),
      amount: Number(amount)
    });

    res.status(201).json({
      success: true,
      order: {
        id: fallbackOrderId,
        amount: amountInPaise,
        currency: 'INR',
        receipt: receiptId || `rec_${Date.now()}`,
        status: 'created',
        studentName: resolvedStudentName,
        isSandbox: true,
        createdAt: new Date().toISOString()
      }
    });
  } catch (error) {
    console.error('Create order error:', error);
    res.status(500).json({ success: false, message: 'Failed to create payment order' });
  }
});

/**
 * POST /api/payment/verify
 * Verifies Razorpay signature (when live/keyed) and persists PAID status on the student's monthly invoice
 */
router.post('/verify', verifyToken, async (req, res) => {
  try {
    const now = new Date();
    const {
      orderId,
      paymentId,
      signature,
      amount,
      paymentMethod,
      studentId,
      studentName,
      month = now.getMonth() + 1,
      year = now.getFullYear()
    } = req.body;

    const keyId = process.env.RAZORPAY_KEY_ID || '';
    const keySecret = process.env.RAZORPAY_KEY_SECRET || '';
    const isLiveMode = Boolean(keyId.startsWith('rzp_live_') && keySecret && !keySecret.includes('placeholder'));
    const allowStagingTestPayments = process.env.ALLOW_TEST_PAYMENTS === 'true' && !hasConfiguredRazorpayKeys();
    const isSandboxOrder = !orderId || String(orderId).startsWith('order_test_');
    let isSignatureValid = false;

    if (signature && keySecret && !keySecret.includes('placeholder') && !isSandboxOrder) {
      // Cryptographically verify whenever Razorpay SDK returns a signature
      const expectedSignature = crypto
        .createHmac('sha256', keySecret)
        .update(`${orderId}|${paymentId}`)
        .digest('hex');
      isSignatureValid = safeHexEqual(expectedSignature, signature);
      if (!isSignatureValid) {
        return res.status(400).json({ success: false, message: 'Invalid Razorpay payment signature' });
      }
    } else if (isLiveMode || (IS_PROD && !allowStagingTestPayments)) {
      // Strictly reject unsigned verifications in production / live mode unless staging test payments are explicitly opted in without real keys
      return res.status(400).json({ success: false, message: 'Missing Razorpay signature or payment ID' });
    } else {
      // In local Sandbox / Staging Test mode without configured keys, allow simulated checkout verification
      isSignatureValid = true;
    }

    const orderMeta = orderId ? SANDBOX_ORDERS.get(orderId) : null;
    if (orderMeta && req.user.role === 'STUDENT' && orderMeta.studentId && orderMeta.studentId !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Access forbidden: order belongs to another student' });
    }
    const resolvedStudentId = req.user.role === 'STUDENT'
      ? req.user.id
      : (studentId || orderMeta?.studentId || req.user.id);
    const resolvedStudentName = req.user.role === 'STUDENT'
      ? req.user.name
      : (studentName || orderMeta?.studentName || req.user.name || null);
    const curMonth = new Date().getMonth() + 1;
    const curYear = new Date().getFullYear();
    const resolvedMonth = Number(month || orderMeta?.month || curMonth);
    const resolvedYear = Number(year || orderMeta?.year || curYear);

    const verifiedPaymentId = paymentId || `pay_test_${Date.now().toString(36).toUpperCase()}`;
    const resolvedOrderId = orderId || `order_test_${Date.now().toString(36)}`;
    const resolvedMethod = paymentMethod || 'RAZORPAY_SANDBOX';

    const updatedInvoice = await markInvoicePaid({
      studentId: resolvedStudentId,
      studentName: resolvedStudentName,
      month: resolvedMonth,
      year: resolvedYear,
      orderId: resolvedOrderId,
      paymentId: verifiedPaymentId,
      paymentMethod: resolvedMethod,
      amount: Number(amount || orderMeta?.amount || 0)
    });

    res.json({
      success: true,
      payment: {
        paymentId: verifiedPaymentId,
        orderId: resolvedOrderId,
        amount: Number(amount || orderMeta?.amount || 0),
        currency: 'INR',
        status: 'PAID',
        method: resolvedMethod,
        signatureVerified: isSignatureValid,
        paidAt: updatedInvoice?.paidAt || new Date().toISOString(),
        verified: true,
        message: 'Payment verified and invoice marked as PAID'
      },
      invoice: updatedInvoice
    });
  } catch (error) {
    console.error('Payment verification error:', error);
    res.status(500).json({ success: false, message: 'Payment verification failed' });
  }
});

/**
 * POST /api/payment/webhook
 * Razorpay webhook listener for automatic invoice settlement (payment.captured / order.paid)
 */
router.post('/webhook', async (req, res) => {
  try {
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
    const receivedSignature = req.headers['x-razorpay-signature'];

    if (IS_PROD && (!webhookSecret || webhookSecret.includes('placeholder'))) {
      return res.status(500).json({ success: false, message: 'Webhook secret not configured for production' });
    }

    if (webhookSecret && !webhookSecret.includes('placeholder')) {
      if (!receivedSignature) {
        return res.status(400).json({ success: false, message: 'Missing x-razorpay-signature header' });
      }
      const rawPayload = req.rawBody ? req.rawBody : Buffer.from(JSON.stringify(req.body), 'utf8');
      const expectedSig = crypto
        .createHmac('sha256', webhookSecret)
        .update(rawPayload)
        .digest('hex');

      if (!safeHexEqual(expectedSig, receivedSignature)) {
        return res.status(400).json({ success: false, message: 'Invalid Razorpay webhook signature' });
      }
    }

    const event = req.body?.event;
    if (event === 'payment.captured' || event === 'order.paid') {
      const paymentEntity = req.body?.payload?.payment?.entity || {};
      const orderEntity = req.body?.payload?.order?.entity || {};
      const orderId = paymentEntity.order_id || orderEntity.id || null;
      const paymentId = paymentEntity.id || `pay_wh_${Date.now().toString(36)}`;
      const orderMeta = orderId ? SANDBOX_ORDERS.get(orderId) : null;
      const notes = paymentEntity.notes || orderEntity.notes || {};

      const curMonth = new Date().getMonth() + 1;
      const curYear = new Date().getFullYear();
      const updatedInvoice = await markInvoicePaid({
        studentId: notes.studentId || orderMeta?.studentId || null,
        studentName: notes.studentName || orderMeta?.studentName || null,
        month: Number(notes.month || orderMeta?.month || curMonth),
        year: Number(notes.year || orderMeta?.year || curYear),
        orderId,
        paymentId,
        paymentMethod: paymentEntity.method || 'RAZORPAY_WEBHOOK',
        amount: paymentEntity.amount ? Math.round(paymentEntity.amount / 100) : (orderMeta?.amount || 0)
      });

      return res.json({
        success: true,
        handled: true,
        event,
        invoiceStatus: updatedInvoice?.status || 'PAID',
        paymentId
      });
    }

    res.json({ success: true, handled: false, event: event || 'ignored' });
  } catch (error) {
    console.error('Webhook processing error:', error);
    res.status(500).json({ success: false, message: 'Webhook processing failed' });
  }
});

/**
 * POST /api/payment/reset-demo
 * Resets a student's test invoice back to UNPAID during walkthroughs
 */
router.post('/reset-demo', verifyToken, async (req, res) => {
  if (IS_PROD) {
    return res.status(403).json({ success: false, message: 'Demo invoice reset is disabled in production' });
  }
  try {
    const now = new Date();
    await resetDemoInvoicePayment({
      studentId: req.user.role === 'STUDENT' ? req.user.id : (req.body?.studentId || req.user.id),
      studentName: req.user.role === 'STUDENT' ? req.user.name : (req.body?.studentName || req.user.name),
      month: Number(req.body?.month || (now.getMonth() + 1)),
      year: Number(req.body?.year || now.getFullYear())
    });
    res.json({ success: true, message: 'Demo invoice reset to UNPAID' });
  } catch (error) {
    console.error('reset-demo error:', error);
    res.status(500).json({ success: false, message: 'Failed to reset demo bill' });
  }
});

module.exports = router;
