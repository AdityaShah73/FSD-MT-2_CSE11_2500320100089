const mongoose = require('mongoose');
const Booking = require('../models/Booking');
const Customer = require('../models/Customer');
const Room = require('../models/Room');

const ALLOWED_FIELDS = [
  'customerId',
  'roomId',
  'checkInDate',
  'checkOutDate',
  'numberOfGuests',
  'totalAmount'
];

/**
 * Handles Mongoose and MongoDB errors with appropriate HTTP status codes.
 */
const handleControllerError = (res, error) => {
  if (error.name === 'ValidationError' || error.name === 'StrictModeError') {
    return res.status(400).json({
      success: false,
      message: error.message
    });
  }

  if (error.name === 'CastError') {
    return res.status(400).json({
      success: false,
      message: 'Invalid ID format'
    });
  }

  return res.status(500).json({
    success: false,
    message: 'Internal server error',
    error: error.message
  });
};

// POST /api/bookings - Create a room booking
const createBooking = async (req, res) => {
  try {
    if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
      return res.status(400).json({
        success: false,
        message: 'Request body must be a valid JSON object'
      });
    }

    const extraFields = Object.keys(req.body).filter((key) => !ALLOWED_FIELDS.includes(key));
    if (extraFields.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Additional fields are not allowed: ${extraFields.join(', ')}`
      });
    }

    const { customerId, roomId, checkInDate, checkOutDate, numberOfGuests, totalAmount } = req.body;

    if (!customerId || !mongoose.Types.ObjectId.isValid(customerId)) {
      return res.status(400).json({
        success: false,
        message: 'Valid customerId is required'
      });
    }

    if (!roomId || !mongoose.Types.ObjectId.isValid(roomId)) {
      return res.status(400).json({
        success: false,
        message: 'Valid roomId is required'
      });
    }

    const checkIn = new Date(checkInDate);
    const checkOut = new Date(checkOutDate);

    if (!checkInDate || Number.isNaN(checkIn.getTime())) {
      return res.status(400).json({
        success: false,
        message: 'Valid checkInDate is required'
      });
    }

    if (!checkOutDate || Number.isNaN(checkOut.getTime())) {
      return res.status(400).json({
        success: false,
        message: 'Valid checkOutDate is required'
      });
    }

    if (checkOut <= checkIn) {
      return res.status(400).json({
        success: false,
        message: 'checkOutDate must be after checkInDate'
      });
    }

    if (!Number.isInteger(numberOfGuests) || numberOfGuests <= 0) {
      return res.status(400).json({
        success: false,
        message: 'numberOfGuests must be a positive integer'
      });
    }

    // Verify customer and room exist
    const customer = await Customer.findById(customerId);
    if (!customer) {
      return res.status(404).json({
        success: false,
        message: 'Customer not found'
      });
    }

    const room = await Room.findById(roomId);
    if (!room) {
      return res.status(404).json({
        success: false,
        message: 'Room not found'
      });
    }

    // Check room availability status and capacity
    if (room.status !== 'Available') {
      return res.status(400).json({
        success: false,
        message: 'Room is currently under Maintenance and cannot be booked'
      });
    }

    if (numberOfGuests > room.capacity) {
      return res.status(400).json({
        success: false,
        message: `numberOfGuests exceeds room capacity (${room.capacity})`
      });
    }

    // Prevent overlapping confirmed bookings for the same room
    const conflictingBooking = await Booking.findOne({
      roomId,
      bookingStatus: 'Confirmed',
      checkInDate: { $lt: checkOut },
      checkOutDate: { $gt: checkIn }
    });

    if (conflictingBooking) {
      return res.status(409).json({
        success: false,
        message: 'Room is already booked for the selected dates'
      });
    }

    // Calculate totalAmount automatically if not provided
    let calculatedAmount = totalAmount;
    if (calculatedAmount === undefined) {
      const nights = Math.ceil((checkOut - checkIn) / (1000 * 60 * 60 * 24));
      calculatedAmount = nights * room.pricePerNight;
    } else if (
      typeof calculatedAmount !== 'number' ||
      Number.isNaN(calculatedAmount) ||
      calculatedAmount <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: 'totalAmount must be a positive number'
      });
    }

    const booking = await Booking.create({
      customerId,
      roomId,
      checkInDate: checkIn,
      checkOutDate: checkOut,
      numberOfGuests,
      totalAmount: calculatedAmount,
      bookingStatus: 'Confirmed'
    });

    return res.status(201).json({
      success: true,
      message: 'Booking created successfully',
      data: booking
    });
  } catch (error) {
    return handleControllerError(res, error);
  }
};

// GET /api/bookings - Retrieve all bookings
const getAllBookings = async (req, res) => {
  try {
    const bookings = await Booking.find()
      .populate('customerId', 'customerName email phone')
      .populate('roomId', 'roomNumber roomType pricePerNight')
      .sort({ bookingDate: -1 });

    return res.status(200).json({
      success: true,
      count: bookings.length,
      data: bookings
    });
  } catch (error) {
    return handleControllerError(res, error);
  }
};

// GET /api/bookings/:id - Retrieve booking by ID
const getBookingById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid booking ID format'
      });
    }

    const booking = await Booking.findById(id)
      .populate('customerId', 'customerName email phone')
      .populate('roomId', 'roomNumber roomType pricePerNight');

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found'
      });
    }

    return res.status(200).json({
      success: true,
      data: booking
    });
  } catch (error) {
    return handleControllerError(res, error);
  }
};

// GET /api/bookings/customer/:customerId - Retrieve bookings by customer ID
const getBookingsByCustomer = async (req, res) => {
  try {
    const { customerId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(customerId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid customer ID format'
      });
    }

    const customer = await Customer.findById(customerId);
    if (!customer) {
      return res.status(404).json({
        success: false,
        message: 'Customer not found'
      });
    }

    const bookings = await Booking.find({ customerId })
      .populate('customerId', 'customerName email phone')
      .populate('roomId', 'roomNumber roomType pricePerNight')
      .sort({ bookingDate: -1 });

    return res.status(200).json({
      success: true,
      count: bookings.length,
      data: bookings
    });
  } catch (error) {
    return handleControllerError(res, error);
  }
};

// PUT /api/bookings/:id/cancel - Cancel a booking
const cancelBooking = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid booking ID format'
      });
    }

    const booking = await Booking.findById(id);

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found'
      });
    }

    if (booking.bookingStatus === 'Cancelled') {
      return res.status(400).json({
        success: false,
        message: 'Booking is already cancelled'
      });
    }

    booking.bookingStatus = 'Cancelled';
    await booking.save();

    return res.status(200).json({
      success: true,
      message: 'Booking cancelled successfully',
      data: booking
    });
  } catch (error) {
    return handleControllerError(res, error);
  }
};

module.exports = {
  createBooking,
  getAllBookings,
  getBookingById,
  getBookingsByCustomer,
  cancelBooking
};
