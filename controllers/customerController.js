const mongoose = require('mongoose');
const Customer = require('../models/Customer');

const ALLOWED_FIELDS = [
  'customerName',
  'email',
  'phone',
  'address',
  'idProofType'
];

const ID_PROOF_TYPES = ['Aadhaar', 'Passport', 'Driving Licence'];
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Validates request body fields for registering or updating a customer.
 */
const validateCustomerInput = (body, isUpdate = false) => {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return 'Request body must be a valid JSON object';
  }

  const keys = Object.keys(body);

  if (isUpdate && keys.length === 0) {
    return 'Please provide at least one field to update';
  }

  const extraFields = keys.filter((key) => !ALLOWED_FIELDS.includes(key));
  if (extraFields.length > 0) {
    return `Additional fields are not allowed: ${extraFields.join(', ')}`;
  }

  if (!isUpdate || body.customerName !== undefined) {
    if (typeof body.customerName !== 'string' || body.customerName.trim() === '') {
      return 'customerName must be a non-empty string';
    }
  }

  if (!isUpdate || body.email !== undefined) {
    if (typeof body.email !== 'string' || !EMAIL_REGEX.test(body.email.trim())) {
      return 'Please provide a valid email address';
    }
  }

  if (!isUpdate || body.phone !== undefined) {
    if (typeof body.phone !== 'string' || body.phone.trim() === '') {
      return 'phone must be a non-empty string';
    }
  }

  if (!isUpdate || body.address !== undefined) {
    if (typeof body.address !== 'string' || body.address.trim() === '') {
      return 'address must be a non-empty string';
    }
  }

  if (!isUpdate || body.idProofType !== undefined) {
    if (!ID_PROOF_TYPES.includes(body.idProofType)) {
      return 'idProofType must be Aadhaar, Passport or Driving Licence';
    }
  }

  return null;
};

/**
 * Handles Mongoose and MongoDB errors with appropriate HTTP status codes.
 */
const handleControllerError = (res, error) => {
  if (error.code === 11000) {
    return res.status(409).json({
      success: false,
      message: 'Customer email already exists'
    });
  }

  if (error.name === 'ValidationError' || error.name === 'StrictModeError') {
    return res.status(400).json({
      success: false,
      message: error.message
    });
  }

  if (error.name === 'CastError') {
    return res.status(400).json({
      success: false,
      message: 'Invalid customer ID format'
    });
  }

  return res.status(500).json({
    success: false,
    message: 'Internal server error',
    error: error.message
  });
};

// POST /api/customers - Register a customer
const createCustomer = async (req, res) => {
  try {
    const validationError = validateCustomerInput(req.body, false);
    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError
      });
    }

    const customerData = {
      customerName: req.body.customerName.trim(),
      email: req.body.email.trim().toLowerCase(),
      phone: req.body.phone.trim(),
      address: req.body.address.trim(),
      idProofType: req.body.idProofType
    };

    const customer = await Customer.create(customerData);

    return res.status(201).json({
      success: true,
      message: 'Customer registered successfully',
      data: customer
    });
  } catch (error) {
    return handleControllerError(res, error);
  }
};

// GET /api/customers - Retrieve all customers
const getAllCustomers = async (req, res) => {
  try {
    const customers = await Customer.find().sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: customers.length,
      data: customers
    });
  } catch (error) {
    return handleControllerError(res, error);
  }
};

// GET /api/customers/:id - Retrieve customer by ID
const getCustomerById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid customer ID format'
      });
    }

    const customer = await Customer.findById(id);

    if (!customer) {
      return res.status(404).json({
        success: false,
        message: 'Customer not found'
      });
    }

    return res.status(200).json({
      success: true,
      data: customer
    });
  } catch (error) {
    return handleControllerError(res, error);
  }
};

// PUT /api/customers/:id - Update customer details
const updateCustomer = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid customer ID format'
      });
    }

    const validationError = validateCustomerInput(req.body, true);
    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError
      });
    }

    const updateData = {};
    if (req.body.customerName !== undefined) {
      updateData.customerName = req.body.customerName.trim();
    }
    if (req.body.email !== undefined) {
      updateData.email = req.body.email.trim().toLowerCase();
    }
    if (req.body.phone !== undefined) {
      updateData.phone = req.body.phone.trim();
    }
    if (req.body.address !== undefined) {
      updateData.address = req.body.address.trim();
    }
    if (req.body.idProofType !== undefined) {
      updateData.idProofType = req.body.idProofType;
    }

    const updatedCustomer = await Customer.findByIdAndUpdate(id, updateData, {
      new: true,
      runValidators: true
    });

    if (!updatedCustomer) {
      return res.status(404).json({
        success: false,
        message: 'Customer not found'
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Customer updated successfully',
      data: updatedCustomer
    });
  } catch (error) {
    return handleControllerError(res, error);
  }
};

// DELETE /api/customers/:id - Delete customer
const deleteCustomer = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid customer ID format'
      });
    }

    const deletedCustomer = await Customer.findByIdAndDelete(id);

    if (!deletedCustomer) {
      return res.status(404).json({
        success: false,
        message: 'Customer not found'
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Customer deleted successfully',
      data: deletedCustomer
    });
  } catch (error) {
    return handleControllerError(res, error);
  }
};

module.exports = {
  createCustomer,
  getAllCustomers,
  getCustomerById,
  updateCustomer,
  deleteCustomer
};
