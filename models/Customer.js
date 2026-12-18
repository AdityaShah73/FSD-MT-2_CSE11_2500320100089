const mongoose = require('mongoose');

const customerSchema = new mongoose.Schema(
  {
    customerName: {
      type: String,
      required: [true, 'customerName is required'],
      trim: true
    },
    email: {
      type: String,
      required: [true, 'email is required'],
      unique: true,
      trim: true,
      lowercase: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Please provide a valid email address']
    },
    phone: {
      type: String,
      required: [true, 'phone is required'],
      trim: true
    },
    address: {
      type: String,
      required: [true, 'address is required'],
      trim: true
    },
    idProofType: {
      type: String,
      required: [true, 'idProofType is required'],
      enum: {
        values: ['Aadhaar', 'Passport', 'Driving Licence'],
        message: 'idProofType must be Aadhaar, Passport or Driving Licence'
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

module.exports = mongoose.model('Customer', customerSchema);
