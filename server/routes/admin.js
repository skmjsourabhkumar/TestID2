const express = require('express');
const router = express.Router();
const multer = require('multer');
const cloudinary = require('cloudinary').v2;
const { CloudinaryStorage } = require('multer-storage-cloudinary');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const FormConfig = require('../model/FormConfig');
const IDCardSettings = require('../model/IDCardSettings');
const fieldDefinitions = require('../config/fieldDefinitions');

// Configure Cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

// Configure multer with Cloudinary storage for background images
const bgStorage = new CloudinaryStorage({
  cloudinary: cloudinary,
  params: {
    folder: 'id_card_backgrounds',
    allowed_formats: ['jpg', 'jpeg', 'png', 'webp'],
    resource_type: 'image'
  }
});

const uploadBg = multer({
  storage: bgStorage,
  limits: { fileSize: 5 * 1024 * 1024 } // 5MB limit
});

// JWT secret
const JWT_SECRET = process.env.JWT_SECRET || 'change-this-secret-in-production';

// Admin credentials from environment variables
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'admin@gmail.com';
// Pre-hashed password (bcrypt hash of '1234')
const ADMIN_PASSWORD_HASH = process.env.ADMIN_PASSWORD_HASH || bcrypt.hashSync('1234', 10);

// Auth middleware — verifies JWT token
const authMiddleware = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ success: false, message: 'No token provided' });
    }
    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, JWT_SECRET);
    req.adminUser = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ success: false, message: 'Invalid or expired token' });
  }
};

// Admin Login Route
router.post('/login', (req, res) => {
  try {
    const { email, password } = req.body;

    // Validate input
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required'
      });
    }

    // Check credentials
    if (email === ADMIN_EMAIL && bcrypt.compareSync(password, ADMIN_PASSWORD_HASH)) {
      // Generate proper JWT token
      const token = jwt.sign(
        { email, role: 'admin' },
        JWT_SECRET,
        { expiresIn: '24h' }
      );
      
      res.json({
        success: true,
        message: 'Login successful',
        data: {
          token,
          user: {
            email,
            role: 'admin'
          }
        }
      });
    } else {
      res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// Create new form configuration
router.post('/forms', authMiddleware, async (req, res) => {
  try {
    const { formName, schoolName, schoolAddress, selectedFields } = req.body;
    
    // Validate selected fields
    const validFields = selectedFields.filter(field => 
      fieldDefinitions.hasOwnProperty(field.fieldName)
    );
    
    const formConfig = new FormConfig({
      formName,
      schoolName,
      schoolAddress: schoolAddress || '',
      selectedFields: validFields
    });
    
    await formConfig.save();
    res.status(201).json({ 
      success: true, 
      message: 'Form created successfully', 
      data: formConfig 
    });
  } catch (error) {
    res.status(400).json({ 
      success: false, 
      message: error.message 
    });
  }
});

// Get all form configurations
router.get('/forms', authMiddleware, async (req, res) => {
  try {
    const forms = await FormConfig.find();
    res.json({ success: true, data: forms });
  } catch (error) {
    res.status(500).json({ 
      success: false, 
      message: error.message 
    });
  }
});

// Get single form configuration
router.get('/forms/:id', authMiddleware, async (req, res) => {
  try {
    const form = await FormConfig.findById(req.params.id);
    if (!form) {
      return res.status(404).json({ 
        success: false, 
        message: 'Form not found' 
      });
    }
    res.json({ success: true, data: form });
  } catch (error) {
    res.status(500).json({ 
      success: false, 
      message: error.message 
    });
  }
});

// Update form configuration
router.put('/forms/:id', authMiddleware, async (req, res) => {
  try {
    const { formName, schoolName, schoolAddress, selectedFields } = req.body;
    
    const validFields = selectedFields.filter(field => 
      fieldDefinitions.hasOwnProperty(field.fieldName)
    );
    
    const updatedForm = await FormConfig.findByIdAndUpdate(
      req.params.id,
      { formName, schoolName, schoolAddress: schoolAddress || '', selectedFields: validFields },
      { new: true, runValidators: true }
    );
    
    if (!updatedForm) {
      return res.status(404).json({ 
        success: false, 
        message: 'Form not found' 
      });
    }
    
    res.json({ 
      success: true, 
      message: 'Form updated successfully', 
      data: updatedForm 
    });
  } catch (error) {
    res.status(400).json({ 
      success: false, 
      message: error.message 
    });
  }
});

// Delete form configuration
router.delete('/forms/:id', authMiddleware, async (req, res) => {
  try {
    const form = await FormConfig.findByIdAndDelete(req.params.id);
    
    if (!form) {
      return res.status(404).json({ 
        success: false, 
        message: 'Form not found' 
      });
    }
    
    res.json({ 
      success: true, 
      message: 'Form deleted successfully' 
    });
  } catch (error) {
    res.status(500).json({ 
      success: false, 
      message: error.message 
    });
  }
});

// Get available field definitions
router.get('/fields/available', authMiddleware, (req, res) => {
  res.json({ 
    success: true, 
    data: fieldDefinitions 
  });
});

// ==================== ID Card Settings Routes ====================

// Get ID Card settings (all background images and active one)
router.get('/id-card-settings', authMiddleware, async (req, res) => {
  try {
    const settings = await IDCardSettings.getSettings();
    res.json({ success: true, data: settings });
  } catch (error) {
    res.status(500).json({ 
      success: false, 
      message: error.message 
    });
  }
});

// Upload a new background image (adds to collection)
router.post('/id-card-settings/background', authMiddleware, uploadBg.single('backgroundImage'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No image file provided'
      });
    }

    let settings = await IDCardSettings.getSettings();

    // Add new image to the array
    const newImage = {
      url: req.file.path,
      publicId: req.file.filename,
      filename: req.file.originalname || 'Background Image',
      uploadedAt: new Date()
    };

    settings.backgroundImages.push(newImage);
    settings.updatedAt = new Date();

    // If this is the first image, set it as active
    if (settings.backgroundImages.length === 1) {
      settings.activeBackgroundId = settings.backgroundImages[0]._id;
    }

    await settings.save();

    res.json({
      success: true,
      message: 'Background image uploaded successfully',
      data: settings
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// Set active background image
router.put('/id-card-settings/background/:imageId/activate', authMiddleware, async (req, res) => {
  try {
    const { imageId } = req.params;
    const settings = await IDCardSettings.getSettings();
    
    // Check if image exists
    const imageExists = settings.backgroundImages.some(img => img._id.toString() === imageId);
    if (!imageExists) {
      return res.status(404).json({
        success: false,
        message: 'Background image not found'
      });
    }

    settings.activeBackgroundId = imageId;
    settings.updatedAt = new Date();
    await settings.save();

    res.json({
      success: true,
      message: 'Background image activated successfully',
      data: settings
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// Delete a specific background image
router.delete('/id-card-settings/background/:imageId', authMiddleware, async (req, res) => {
  try {
    const { imageId } = req.params;
    const settings = await IDCardSettings.getSettings();
    
    // Find the image to delete
    const imageToDelete = settings.backgroundImages.find(img => img._id.toString() === imageId);
    
    if (!imageToDelete) {
      return res.status(404).json({
        success: false,
        message: 'Background image not found'
      });
    }

    // Delete from Cloudinary
    if (imageToDelete.publicId) {
      try {
        await cloudinary.uploader.destroy(imageToDelete.publicId);
      } catch (e) {
        console.log('Could not delete image from Cloudinary:', e.message);
      }
    }

    // Remove from array
    settings.backgroundImages = settings.backgroundImages.filter(img => img._id.toString() !== imageId);
    
    // If deleted image was active, set new active or clear
    if (settings.activeBackgroundId && settings.activeBackgroundId.toString() === imageId) {
      settings.activeBackgroundId = settings.backgroundImages.length > 0 
        ? settings.backgroundImages[0]._id 
        : null;
    }
    
    settings.updatedAt = new Date();
    await settings.save();

    res.json({
      success: true,
      message: 'Background image deleted successfully',
      data: settings
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// Update text color for ID cards
router.put('/id-card-settings/text-color', authMiddleware, async (req, res) => {
  try {
    const { textColor } = req.body;
    if (!textColor || !/^#[0-9A-Fa-f]{6}$/.test(textColor)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid color format. Use hex color like #000000'
      });
    }

    const settings = await IDCardSettings.getSettings();
    settings.textColor = textColor;
    settings.updatedAt = new Date();
    await settings.save();

    res.json({
      success: true,
      message: 'Text color updated successfully',
      data: settings
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// Update card layout settings (photo size/position, text sizes)
router.put('/id-card-settings/layout', authMiddleware, async (req, res) => {
  try {
    const { photoWidth, photoHeight, photoTop, photoLeft, nameTextSize, fieldTextSize } = req.body;
    const settings = await IDCardSettings.getSettings();

    if (photoWidth != null) settings.photoWidth = Math.min(Math.max(Number(photoWidth), 40), 120);
    if (photoHeight != null) settings.photoHeight = Math.min(Math.max(Number(photoHeight), 50), 140);
    if (photoTop != null) settings.photoTop = Math.min(Math.max(Number(photoTop), -50), 20);
    if (photoLeft != null) settings.photoLeft = Math.min(Math.max(Number(photoLeft), -30), 30);
    if (nameTextSize != null) settings.nameTextSize = Math.min(Math.max(Number(nameTextSize), 0.4), 1.5);
    if (fieldTextSize != null) settings.fieldTextSize = Math.min(Math.max(Number(fieldTextSize), 0.3), 1.2);

    settings.updatedAt = new Date();
    await settings.save();

    res.json({
      success: true,
      message: 'Layout settings updated successfully',
      data: settings
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// Clear active background (no background applied)
router.delete('/id-card-settings/background/active/clear', authMiddleware, async (req, res) => {
  try {
    const settings = await IDCardSettings.getSettings();
    settings.activeBackgroundId = null;
    settings.updatedAt = new Date();
    await settings.save();

    res.json({
      success: true,
      message: 'Active background cleared',
      data: settings
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

module.exports = router;
