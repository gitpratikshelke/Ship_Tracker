const Shipment = require('../models/Shipment');
const { validationResult } = require('express-validator');

// @desc    Create new shipment
// @route   POST /api/shipments
// @access  Private
const createShipment = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { companyName, originPort, destinationPort, status } = req.body;

    const shipment = await Shipment.create({
      companyName,
      originPort,
      destinationPort,
      status: status || 'Pending',
      user: req.user._id,
    });

    res.status(201).json(shipment);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get all shipments for logged in user
// @route   GET /api/shipments
// @access  Private
const getShipments = async (req, res) => {
  try {
    const { search, status, page = 1, limit = 10 } = req.query;

    const filter = { user: req.user._id };

    if (status && ['Pending', 'In Transit', 'Delivered'].includes(status)) {
      filter.status = status;
    }

    if (search) {
      filter.$or = [
        { shipmentId: { $regex: search, $options: 'i' } },
        { companyName: { $regex: search, $options: 'i' } },
        { originPort: { $regex: search, $options: 'i' } },
        { destinationPort: { $regex: search, $options: 'i' } },
      ];
    }

    const total = await Shipment.countDocuments(filter);
    const shipments = await Shipment.find(filter)
      .sort({ createdAt: -1 })
      .limit(Number(limit))
      .skip((Number(page) - 1) * Number(limit));

    res.json({
      shipments,
      page: Number(page),
      pages: Math.ceil(total / Number(limit)),
      total,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getShipmentById = async (req, res) => {
  try {
    const shipment = await Shipment.findOne({
      _id: req.params.id,
      user: req.user._id,
    });

    if (shipment) {
      res.json(shipment);
    } else {
      res.status(404).json({ message: 'Shipment not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const updateShipment = async (req, res) => {
  try {
    const shipment = await Shipment.findOne({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!shipment) {
      return res.status(404).json({ message: 'Shipment not found' });
    }

    const { companyName, originPort, destinationPort, status } = req.body;

    shipment.companyName = companyName || shipment.companyName;
    shipment.originPort = originPort || shipment.originPort;
    shipment.destinationPort = destinationPort || shipment.destinationPort;
    shipment.status = status || shipment.status;

    const updatedShipment = await shipment.save();
    res.json(updatedShipment);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const deleteShipment = async (req, res) => {
  try {
    const shipment = await Shipment.findOne({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!shipment) {
      return res.status(404).json({ message: 'Shipment not found' });
    }

    await Shipment.deleteOne({ _id: req.params.id });
    res.json({ message: 'Shipment removed' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  createShipment,
  getShipments,
  getShipmentById,
  updateShipment,
  deleteShipment,
};
