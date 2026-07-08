const express = require('express');
const router = express.Router();
const Product = require('../models/Product');
const { protect } = require('../middleware/auth');

// @POST /api/reviews
router.post('/', protect, async (req, res) => {
  try {
    const { productId, rating, comment } = req.body;
    const product = await Product.findById(productId);
    if (!product) return res.status(404).json({ success: false, message: 'Product not found' });

    const alreadyReviewed = product.reviews.find(r => r.user.toString() === req.user._id.toString());
    if (alreadyReviewed) return res.status(400).json({ success: false, message: 'Already reviewed this product' });

    product.reviews.push({ user: req.user._id, name: req.user.name, avatar: req.user.avatar, rating: Number(rating), comment });
    product.updateRating();
    await product.save();
    res.status(201).json({ success: true, message: 'Review added', rating: product.rating, numReviews: product.numReviews });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// @GET /api/reviews/:productId
router.get('/:productId', async (req, res) => {
  try {
    const product = await Product.findById(req.params.productId).populate('reviews.user', 'name avatar');
    if (!product) return res.status(404).json({ success: false, message: 'Product not found' });
    res.json({ success: true, reviews: product.reviews, rating: product.rating, numReviews: product.numReviews });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// @POST /api/reviews/:productId/:reviewId/helpful
router.post('/:productId/:reviewId/helpful', protect, async (req, res) => {
  try {
    const product = await Product.findById(req.params.productId);
    if (!product) return res.status(404).json({ success: false, message: 'Product not found' });
    const review = product.reviews.id(req.params.reviewId);
    if (!review) return res.status(404).json({ success: false, message: 'Review not found' });
    if (review.helpfulBy.includes(req.user._id)) return res.status(400).json({ success: false, message: 'Already marked helpful' });
    review.helpful += 1;
    review.helpfulBy.push(req.user._id);
    await product.save();
    res.json({ success: true, helpful: review.helpful });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
