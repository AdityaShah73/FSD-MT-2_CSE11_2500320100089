const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema(
  {
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Customer',
      required: [true, 'customerId is required']
    },
    roomId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Room',
      required: [true, 'roomId is required']
    },
    checkInDate: {
      type: Date,
      required: [true, 'checkInDate is required']
    },
    checkOutDate: {
      type: Date,
      required: [true, 'checkOutDate is required']
    },
    numberOfGuests: {
      type: Number,
      required: [true, 'numberOfGuests is required'],
      validate: {
        validator: (value) => Number.isInteger(value) && value > 0,
        message: 'numberOfGuests must be a positive integer'
      }
    },
    totalAmount: {
      type: Number,
      required: [true, 'totalAmount is required'],
      validate: {
        validator: (value) => typeof value === 'number' && !Number.isNaN(value) && value > 0,
        message: 'totalAmount must be a positive number'
      }
    },
    bookingStatus: {
      type: String,
      default: 'Confirmed',
      enum: {
        values: ['Confirmed', 'Cancelled'],
        message: 'bookingStatus must be Confirmed or Cancelled'
      }
    },
    bookingDate: {
      type: Date,
      default: Date.now,
      immutable: true
    }
  },
  {
    versionKey: false,
    strict: 'throw'
  }
);

module.exports = mongoose.model('Booking', bookingSchema);
