const mongoose = require('mongoose');

const roomSchema = new mongoose.Schema(
  {
    roomNumber: {
      type: String,
      required: [true, 'roomNumber is required'],
      unique: true,
      trim: true
    },
    roomType: {
      type: String,
      required: [true, 'roomType is required'],
      enum: {
        values: ['Single', 'Double', 'Deluxe'],
        message: 'roomType must be Single, Double or Deluxe'
      }
    },
    pricePerNight: {
      type: Number,
      required: [true, 'pricePerNight is required'],
      validate: {
        validator: (value) => typeof value === 'number' && !Number.isNaN(value) && value > 0,
        message: 'pricePerNight must be a positive number'
      }
    },
    capacity: {
      type: Number,
      required: [true, 'capacity is required'],
      validate: {
        validator: (value) => Number.isInteger(value) && value > 0,
        message: 'capacity must be a positive integer'
      }
    },
    amenities: {
      type: [String],
      required: [true, 'amenities is required'],
      validate: {
        validator: (arr) =>
          Array.isArray(arr) &&
          arr.every((item) => typeof item === 'string' && item.trim().length > 0),
        message: 'amenities must be an array of non-empty strings'
      }
    },
    status: {
      type: String,
      default: 'Available',
      enum: {
        values: ['Available', 'Maintenance'],
        message: 'status must be Available or Maintenance'
      }
    },
    createdAt: {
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

module.exports = mongoose.model('Room', roomSchema);
