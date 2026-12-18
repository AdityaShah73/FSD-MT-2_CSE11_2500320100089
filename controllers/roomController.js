const mongoose = require('mongoose');
const Room = require('../models/Room');

const ALLOWED_FIELDS = [
  'roomNumber',
  'roomType',
  'pricePerNight',
  'capacity',
  'amenities',
  'status'
];

const ROOM_TYPES = ['Single', 'Double', 'Deluxe'];
const ROOM_STATUSES = ['Available', 'Maintenance'];

/**
 * Validates request body fields for creating or updating a room.
 * Returns an error message string if invalid, or null if valid.
 */
const validateRoomInput = (body, isUpdate = false) => {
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

  if (!isUpdate || body.roomNumber !== undefined) {
    if (typeof body.roomNumber !== 'string' || body.roomNumber.trim() === '') {
      return 'roomNumber must be a non-empty string';
    }
  }

  if (!isUpdate || body.roomType !== undefined) {
    if (!ROOM_TYPES.includes(body.roomType)) {
      return 'roomType must be Single, Double or Deluxe';
    }
  }

  if (!isUpdate || body.pricePerNight !== undefined) {
    if (
      typeof body.pricePerNight !== 'number' ||
      Number.isNaN(body.pricePerNight) ||
      body.pricePerNight <= 0
    ) {
      return 'pricePerNight must be a positive number';
    }
  }

  if (!isUpdate || body.capacity !== undefined) {
    if (!Number.isInteger(body.capacity) || body.capacity <= 0) {
      return 'capacity must be a positive integer';
    }
  }

  if (!isUpdate || body.amenities !== undefined) {
    if (
      !Array.isArray(body.amenities) ||
      !body.amenities.every((item) => typeof item === 'string' && item.trim() !== '')
    ) {
      return 'amenities must be an array of non-empty strings';
    }
  }

  if (body.status !== undefined && !ROOM_STATUSES.includes(body.status)) {
    return 'status must be Available or Maintenance';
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
      message: 'Room number already exists'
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
      message: 'Invalid room ID format'
    });
  }

  return res.status(500).json({
    success: false,
    message: 'Internal server error',
    error: error.message
  });
};

// POST /api/rooms - Add a new room
const createRoom = async (req, res) => {
  try {
    const validationError = validateRoomInput(req.body, false);
    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError
      });
    }

    const roomData = {
      roomNumber: req.body.roomNumber.trim(),
      roomType: req.body.roomType,
      pricePerNight: req.body.pricePerNight,
      capacity: req.body.capacity,
      amenities: req.body.amenities.map((item) => item.trim()),
      status: req.body.status || 'Available'
    };

    const room = await Room.create(roomData);

    return res.status(201).json({
      success: true,
      message: 'Room created successfully',
      data: room
    });
  } catch (error) {
    return handleControllerError(res, error);
  }
};

// GET /api/rooms - Retrieve all rooms
const getAllRooms = async (req, res) => {
  try {
    const rooms = await Room.find().sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: rooms.length,
      data: rooms
    });
  } catch (error) {
    return handleControllerError(res, error);
  }
};

// GET /api/rooms/:id - Retrieve a room by ID
const getRoomById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid room ID format'
      });
    }

    const room = await Room.findById(id);

    if (!room) {
      return res.status(404).json({
        success: false,
        message: 'Room not found'
      });
    }

    return res.status(200).json({
      success: true,
      data: room
    });
  } catch (error) {
    return handleControllerError(res, error);
  }
};

// PUT /api/rooms/:id - Update room details
const updateRoom = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid room ID format'
      });
    }

    const validationError = validateRoomInput(req.body, true);
    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError
      });
    }

    const updateData = {};
    if (req.body.roomNumber !== undefined) {
      updateData.roomNumber = req.body.roomNumber.trim();
    }
    if (req.body.roomType !== undefined) {
      updateData.roomType = req.body.roomType;
    }
    if (req.body.pricePerNight !== undefined) {
      updateData.pricePerNight = req.body.pricePerNight;
    }
    if (req.body.capacity !== undefined) {
      updateData.capacity = req.body.capacity;
    }
    if (req.body.amenities !== undefined) {
      updateData.amenities = req.body.amenities.map((item) => item.trim());
    }
    if (req.body.status !== undefined) {
      updateData.status = req.body.status;
    }

    const updatedRoom = await Room.findByIdAndUpdate(id, updateData, {
      new: true,
      runValidators: true
    });

    if (!updatedRoom) {
      return res.status(404).json({
        success: false,
        message: 'Room not found'
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Room updated successfully',
      data: updatedRoom
    });
  } catch (error) {
    return handleControllerError(res, error);
  }
};

// DELETE /api/rooms/:id - Delete a room
const deleteRoom = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid room ID format'
      });
    }

    const deletedRoom = await Room.findByIdAndDelete(id);

    if (!deletedRoom) {
      return res.status(404).json({
        success: false,
        message: 'Room not found'
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Room deleted successfully',
      data: deletedRoom
    });
  } catch (error) {
    return handleControllerError(res, error);
  }
};

module.exports = {
  createRoom,
  getAllRooms,
  getRoomById,
  updateRoom,
  deleteRoom
};
