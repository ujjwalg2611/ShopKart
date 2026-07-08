const mongoose = require('mongoose');

const orderItemSchema = new mongoose.Schema({
  product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  name: String,
  image: String,
  brand: String,
  price: Number,
  mrp: Number,
  quantity: { type: Number, required: true },
  variant: { type: String, default: '' },
}, { _id: false });

// NOTE: this must be an explicit Schema (not a plain nested object) because
// it has a field literally named "type" (home/work/other). Mongoose treats a
// nested object's "type" key as a type declarator — if we passed a raw object
// here, Mongoose would read `type: String` and think the WHOLE shippingAddress
// field's type is String, discarding name/phone/address/etc. Wrapping it in
// `new mongoose.Schema({...})` makes the intent unambiguous.
const shippingAddressSchema = new mongoose.Schema({
  name: { type: String },
  phone: { type: String },
  address: { type: String },
  city: { type: String },
  state: { type: String },
  pincode: { type: String },
  type: { type: String },
}, { _id: false });

const orderSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  items: [orderItemSchema],
  shippingAddress: shippingAddressSchema,
  paymentMethod: {
    type: String,
    enum: ['UPI', 'Card', 'NetBanking', 'COD'],
    required: true,
  },
  paymentStatus: {
    type: String,
    enum: ['Pending', 'Paid', 'Failed', 'Refunded'],
    default: 'Pending',
  },
  paymentResult: {
    id: String,
    status: String,
    updateTime: String,
    email: String,
  },
  itemsPrice: { type: Number, required: true },
  discountAmount: { type: Number, default: 0 },
  shippingPrice: { type: Number, default: 0 },
  totalAmount: { type: Number, required: true },
  couponCode: { type: String, default: '' },
  status: {
    type: String,
    enum: ['Processing', 'Confirmed', 'Shipped', 'Out for Delivery', 'Delivered', 'Cancelled', 'Returned'],
    default: 'Processing',
  },
  statusHistory: [{
    status: String,
    updatedAt: { type: Date, default: Date.now },
    note: String,
  }],
  expectedDelivery: { type: Date },
  deliveredAt: { type: Date },
}, { timestamps: true });

module.exports = mongoose.model('Order', orderSchema);
