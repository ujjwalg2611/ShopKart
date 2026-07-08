const express = require('express');
const router = express.Router();
const Order = require('../models/Order');
const { Cart } = require('../models/Cart');
const Product = require('../models/Product');
const { Coupon } = require('../models/Cart');
const { protect, adminOnly } = require('../middleware/auth');

// @POST /api/orders
router.post('/', protect, async (req, res) => {
  try {
    const { items, shippingAddress, paymentMethod, couponCode } = req.body;
    if (!items || items.length === 0) return res.status(400).json({ success: false, message: 'No order items' });

    let itemsPrice = items.reduce((acc, i) => acc + i.price * i.quantity, 0);
    let discountAmount = 0;

    if (couponCode) {
      const coupon = await Coupon.findOne({ code: couponCode.toUpperCase(), isActive: true, expiry: { $gt: new Date() } });
      if (coupon && itemsPrice >= coupon.minOrderValue) {
        discountAmount = coupon.discountType === 'percentage'
          ? Math.min((itemsPrice * coupon.discountValue) / 100, coupon.maxDiscount)
          : Math.min(coupon.discountValue, coupon.maxDiscount);
        coupon.usedCount += 1;
        await coupon.save();
      }
    }

    const shippingPrice = itemsPrice - discountAmount > 499 ? 0 : 49;
    const totalAmount = itemsPrice - discountAmount + shippingPrice;

    const deliveryDays = paymentMethod === 'COD' ? 7 : 5;
    const expectedDelivery = new Date();
    expectedDelivery.setDate(expectedDelivery.getDate() + deliveryDays);

    const order = await Order.create({
      user: req.user._id,
      items,
      shippingAddress,
      paymentMethod,
      paymentStatus: paymentMethod === 'COD' ? 'Pending' : 'Paid',
      itemsPrice,
      discountAmount,
      shippingPrice,
      totalAmount,
      couponCode: couponCode || '',
      expectedDelivery,
      statusHistory: [{ status: 'Processing', note: 'Order placed successfully' }],
    });

    // Update stock
    for (const item of items) {
      await Product.findByIdAndUpdate(item.product, { $inc: { stock: -item.quantity } });
    }

    // Clear cart
    await Cart.findOneAndUpdate({ user: req.user._id }, { items: [] });

    // Emit real-time
    for (const item of items) {
      const prod = await Product.findById(item.product);
      if (prod) req.io.emit('stockUpdate', { productId: prod._id, stock: prod.stock });
    }

    res.status(201).json({ success: true, order });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// @GET /api/orders/my
router.get('/my', protect, async (req, res) => {
  try {
    const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 });
    res.json({ success: true, orders });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// @GET /api/orders/:id
router.get('/:id', protect, async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ success: false, message: 'Order not found' });
    if (order.user.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }
    res.json({ success: true, order });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// @PUT /api/orders/:id/cancel
router.put('/:id/cancel', protect, async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ success: false, message: 'Order not found' });
    if (order.user.toString() !== req.user._id.toString()) return res.status(403).json({ success: false, message: 'Not authorized' });
    if (['Delivered', 'Cancelled'].includes(order.status)) return res.status(400).json({ success: false, message: 'Cannot cancel this order' });
    order.status = 'Cancelled';
    order.statusHistory.push({ status: 'Cancelled', note: 'Cancelled by user' });
    for (const item of order.items) {
      await Product.findByIdAndUpdate(item.product, { $inc: { stock: item.quantity } });
    }
    await order.save();
    res.json({ success: true, order });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
