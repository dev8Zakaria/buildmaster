import { Order, Component, User } from '../../Config/models.js';
import { toJSON } from '../../Config/helpers.js';

const populateOrder = (query) =>
  query.populate('items.componentId', 'name brand price ImageUrl').populate('userId', 'id firstName lastName email');

// ─── GET /api/orders/me ────────────────────────────────────────────────────────
export const getMyPaidOrders = async (req, res) => {
  try {
    const userId = req.user._id;

    const orders = await Order.find({ userId, status: 'PAID' })
      .sort({ createdAt: -1 })
      .populate('items.componentId', 'name brand price ImageUrl');

    return res.status(200).json(orders.map((o) => toJSON(o)));
  } catch (error) {
    console.error('GET PAID ORDERS ERROR:', error);
    return res.status(500).json({ msg: 'Erreur récupération commandes' });
  }
};

// ─── GET /api/orders/:id ───────────────────────────────────────────────────────
export const getMyPaidOrderById = async (req, res) => {
  try {
    const userId = req.user._id;
    const { id } = req.params;

    const order = await Order.findOne({ _id: id, userId, status: 'PAID' }).populate(
      'items.componentId',
      'name brand price ImageUrl'
    );

    if (!order) return res.status(404).json({ msg: 'Commande introuvable' });
    return res.status(200).json(toJSON(order));
  } catch (error) {
    console.error('GET PAID ORDER ERROR:', error);
    return res.status(500).json({ msg: 'Erreur récupération commande' });
  }
};

// ─── GET /api/orders/admin/all ─────────────────────────────────────────────────
export const getAllOrdersAdmin = async (req, res) => {
  try {
    const orders = await Order.find({ status: 'PAID' })
      .sort({ createdAt: -1 })
      .populate('userId', 'id firstName lastName email')
      .populate('items.componentId', 'name brand price ImageUrl');

    return res.status(200).json(orders.map((o) => toJSON(o)));
  } catch (error) {
    console.error('GET ADMIN ORDERS ERROR:', error);
    return res.status(500).json({ msg: 'Erreur récupération commandes admin' });
  }
};

// ─── GET /api/orders/admin/stats ───────────────────────────────────────────────
export const getAdminStats = async (req, res) => {
  try {
    // 1) Revenue total + nombre de commandes
    const revenueAgg = await Order.aggregate([
      { $match: { status: 'PAID' } },
      {
        $group: {
          _id: null,
          totalRevenue: { $sum: { $toDouble: '$totalAmount' } },
          totalOrders: { $sum: 1 },
        },
      },
    ]);
    const { totalRevenue = 0, totalOrders = 0 } = revenueAgg[0] || {};

    // 2) Total clients
    const totalCustomers = await User.countDocuments({ role: 'Customer' });

    // 3) Total produits
    const totalProducts = await Component.countDocuments();

    // 4) Produits en stock faible (≤ 5)
    const lowStockCount = await Component.countDocuments({ stock: { $lte: 5 } });

    // 5) Top 5 produits vendus
    const topProductsAgg = await Order.aggregate([
      { $match: { status: 'PAID' } },
      { $unwind: '$items' },
      {
        $group: {
          _id: '$items.componentId',
          totalSold: { $sum: '$items.quantity' },
        },
      },
      { $sort: { totalSold: -1 } },
      { $limit: 5 },
      {
        $lookup: {
          from: 'components',
          localField: '_id',
          foreignField: '_id',
          as: 'component',
        },
      },
      { $unwind: '$component' },
      {
        $project: {
          name: '$component.name',
          brand: '$component.brand',
          price: { $toDouble: '$component.price' },
          ImageUrl: '$component.ImageUrl',
          totalSold: 1,
        },
      },
    ]);

    // 6) Revenue par catégorie
    const revenueByCategoryAgg = await Order.aggregate([
      { $match: { status: 'PAID' } },
      { $unwind: '$items' },
      {
        $lookup: {
          from: 'components',
          localField: 'items.componentId',
          foreignField: '_id',
          as: 'comp',
        },
      },
      { $unwind: '$comp' },
      {
        $lookup: {
          from: 'categories',
          localField: 'comp.categoryId',
          foreignField: '_id',
          as: 'cat',
        },
      },
      { $unwind: '$cat' },
      {
        $group: {
          _id: '$cat.name',
          revenue: {
            $sum: { $multiply: [{ $toDouble: '$items.unitPrice' }, '$items.quantity'] },
          },
        },
      },
      { $project: { name: '$_id', revenue: { $round: ['$revenue', 2] }, _id: 0 } },
    ]);

    // 7) Commandes des 30 derniers jours
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const recentOrders = await Order.find({
      status: 'PAID',
      createdAt: { $gte: thirtyDaysAgo },
    })
      .sort({ createdAt: 'asc' })
      .select('createdAt totalAmount');

    return res.status(200).json({
      totalRevenue: parseFloat(totalRevenue.toFixed(2)),
      totalOrders,
      totalCustomers,
      totalProducts,
      lowStockCount,
      topProducts: topProductsAgg,
      revenueByCategory: revenueByCategoryAgg,
      recentOrders: recentOrders.map((o) => ({
        date: o.createdAt.toISOString().split('T')[0],
        amount: parseFloat(o.totalAmount?.toString() || '0'),
      })),
    });
  } catch (error) {
    console.error('GET ADMIN STATS ERROR:', error);
    return res.status(500).json({ msg: 'Erreur statistiques admin' });
  }
};
