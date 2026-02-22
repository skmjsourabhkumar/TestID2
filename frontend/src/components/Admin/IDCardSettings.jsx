import React, { useState, useEffect, useRef } from 'react';
import '../../styles/IDCardSettings.css';

const IDCardSettings = () => {
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [actionLoading, setActionLoading] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [colorValue, setColorValue] = useState('#000000');
  const [colorSaving, setColorSaving] = useState(false);
  const debounceRef = useRef(null);

  // Layout controls (local state for instant preview)
  const [photoWidth, setPhotoWidth] = useState(70);
  const [photoHeight, setPhotoHeight] = useState(80);
  const [photoTop, setPhotoTop] = useState(-25);
  const [photoLeft, setPhotoLeft] = useState(0);
  const [nameTextSize, setNameTextSize] = useState(0.65);
  const [fieldTextSize, setFieldTextSize] = useState(0.5);
  const [layoutSaving, setLayoutSaving] = useState(false);

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      setLoading(true);
      const apiUrl = process.env.REACT_APP_API_URL || 'http://localhost:4000/api';
      const token = localStorage.getItem('adminToken');
      
      const response = await fetch(`${apiUrl}/admin/id-card-settings`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          setSettings(data.data);
          setColorValue(data.data.textColor || '#000000');
          setPhotoWidth(data.data.photoWidth ?? 70);
          setPhotoHeight(data.data.photoHeight ?? 80);
          setPhotoTop(data.data.photoTop ?? -25);
          setPhotoLeft(data.data.photoLeft ?? 0);
          setNameTextSize(data.data.nameTextSize ?? 0.65);
          setFieldTextSize(data.data.fieldTextSize ?? 0.5);
        }
      }
    } catch (err) {
      console.error('Error fetching settings:', err);
      setError('Failed to load settings');
    } finally {
      setLoading(false);
    }
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    const fileInput = document.getElementById('bgImageInput');
    const file = fileInput?.files[0];
    
    if (!file) {
      setError('Please select an image file');
      return;
    }

    // Validate file type
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      setError('Please upload a JPG, PNG, or WebP image');
      return;
    }

    // Validate file size (5MB max)
    if (file.size > 5 * 1024 * 1024) {
      setError('Image size should be less than 5MB');
      return;
    }

    setUploading(true);
    setError('');
    setSuccess('');

    try {
      const apiUrl = process.env.REACT_APP_API_URL || 'http://localhost:4000/api';
      const token = localStorage.getItem('adminToken');
      
      const formData = new FormData();
      formData.append('backgroundImage', file);

      const response = await fetch(`${apiUrl}/admin/id-card-settings/background`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      });

      const data = await response.json();
      
      if (data.success) {
        setSettings(data.data);
        setSuccess('Background image uploaded successfully!');
        fileInput.value = '';
      } else {
        setError(data.message || 'Failed to upload image');
      }
    } catch (err) {
      console.error('Upload error:', err);
      setError('Failed to upload image: ' + err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleApplyBackground = async (imageId) => {
    setActionLoading(imageId);
    setError('');
    setSuccess('');

    try {
      const apiUrl = process.env.REACT_APP_API_URL || 'http://localhost:4000/api';
      const token = localStorage.getItem('adminToken');

      const response = await fetch(`${apiUrl}/admin/id-card-settings/background/${imageId}/activate`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      const data = await response.json();
      
      if (data.success) {
        setSettings(data.data);
        setSuccess('Background applied to all ID cards!');
      } else {
        setError(data.message || 'Failed to apply background');
      }
    } catch (err) {
      console.error('Apply error:', err);
      setError('Failed to apply background: ' + err.message);
    } finally {
      setActionLoading(null);
    }
  };

  const handleDeleteBackground = async (imageId) => {
    if (!window.confirm('Are you sure you want to delete this background image?')) {
      return;
    }

    setActionLoading(imageId);
    setError('');
    setSuccess('');

    try {
      const apiUrl = process.env.REACT_APP_API_URL || 'http://localhost:4000/api';
      const token = localStorage.getItem('adminToken');

      const response = await fetch(`${apiUrl}/admin/id-card-settings/background/${imageId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      const data = await response.json();
      
      if (data.success) {
        setSettings(data.data);
        setSuccess('Background image deleted successfully!');
      } else {
        setError(data.message || 'Failed to delete image');
      }
    } catch (err) {
      console.error('Delete error:', err);
      setError('Failed to delete image: ' + err.message);
    } finally {
      setActionLoading(null);
    }
  };

  const handleTextColorChange = async (color) => {
    setColorValue(color);
    // Debounce: only save after user stops picking for 500ms
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      saveTextColor(color);
    }, 500);
  };

  const saveTextColor = async (color) => {
    setColorSaving(true);
    setError('');
    setSuccess('');
    try {
      const apiUrl = process.env.REACT_APP_API_URL || 'http://localhost:4000/api';
      const token = localStorage.getItem('adminToken');

      const response = await fetch(`${apiUrl}/admin/id-card-settings/text-color`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ textColor: color })
      });

      const data = await response.json();
      if (data.success) {
        setSettings(data.data);
        setSuccess('Text color updated successfully!');
      } else {
        setError(data.message || 'Failed to update text color');
      }
    } catch (err) {
      console.error('Error updating text color:', err);
      setError('Failed to update text color');
    } finally {
      setColorSaving(false);
    }
  };

  const handleClearActive = async () => {
    if (!window.confirm('Remove background from all ID cards?')) {
      return;
    }

    setActionLoading('clear');
    setError('');
    setSuccess('');

    try {
      const apiUrl = process.env.REACT_APP_API_URL || 'http://localhost:4000/api';
      const token = localStorage.getItem('adminToken');

      const response = await fetch(`${apiUrl}/admin/id-card-settings/background/active/clear`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      const data = await response.json();
      
      if (data.success) {
        setSettings(data.data);
        setSuccess('Background removed from ID cards');
      } else {
        setError(data.message || 'Failed to clear background');
      }
    } catch (err) {
      console.error('Clear error:', err);
      setError('Failed to clear background: ' + err.message);
    } finally {
      setActionLoading(null);
    }
  };

  // Get the active background image
  const getActiveBackground = () => {
    if (!settings?.activeBackgroundId || !settings?.backgroundImages?.length) return null;
    return settings.backgroundImages.find(img => img._id === settings.activeBackgroundId);
  };

  // Update local state only — saved explicitly via Save button
  const handleLayoutChange = (setter, value) => {
    setter(value);
  };

  const saveAllLayoutSettings = async () => {
    setLayoutSaving(true);
    setError('');
    setSuccess('');
    try {
      const apiUrl = process.env.REACT_APP_API_URL || 'http://localhost:4000/api';
      const token = localStorage.getItem('adminToken');
      const response = await fetch(`${apiUrl}/admin/id-card-settings/layout`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ photoWidth, photoHeight, photoTop, photoLeft, nameTextSize, fieldTextSize })
      });
      const data = await response.json();
      if (data.success) {
        setSettings(data.data);
        setSuccess('Layout settings saved successfully!');
      } else {
        setError(data.message || 'Failed to save layout');
      }
    } catch (err) {
      console.error('Error saving layout:', err);
      setError('Failed to save layout settings');
    } finally {
      setLayoutSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="id-card-settings">
        <div className="loading-state">
          <div className="spinner"></div>
          <p>Loading settings...</p>
        </div>
      </div>
    );
  }

  const activeBackground = getActiveBackground();
  const backgroundImages = settings?.backgroundImages || [];

  // Preview card data
  const previewBg = activeBackground?.url || null;

  return (
    <div className="id-card-settings">
      <div className="settings-header">
        <h1>🎨 ID Card Settings</h1>
        <p className="subtitle">Manage background, text color, photo size, and text sizes for ID cards</p>
      </div>

      {error && <div className="error-message">{error}</div>}
      {success && <div className="success-message">{success}</div>}

      {/* ===== Preview + Controls Side-by-Side ===== */}
      <div className="preview-controls-layout">
        {/* Live Preview Card */}
        <div className="preview-section-card">
          <h3>👁️ Live Preview</h3>
          <div
            className="settings-preview-id-card"
            style={{
              ...(previewBg ? { backgroundImage: `url(${previewBg})`, backgroundSize: '100% 100%', backgroundPosition: '0 0', backgroundRepeat: 'no-repeat' } : {}),
              color: colorValue
            }}
          >
            <div className="preview-header-spacer"></div>
            <div className="preview-photo-row">
              <div className="preview-left-info">
                <span style={{ color: colorValue, fontSize: `${fieldTextSize}rem` }}>Science</span>
              </div>
              <div className="preview-photo-container" style={{ marginTop: `${photoTop}px`, position: 'relative', left: `${photoLeft}px` }}>
                <div
                  className="preview-photo-placeholder"
                  style={{ width: `${photoWidth}px`, height: `${photoHeight}px` }}
                >
                  📷
                </div>
              </div>
              <div className="preview-right-info">
                <span style={{ color: colorValue, fontSize: `${fieldTextSize}rem` }}>A+</span>
                <span style={{ color: colorValue, fontSize: `${fieldTextSize}rem`, marginTop: '10px' }}>2024-25</span>
              </div>
            </div>
            <div className="preview-name-section">
              <h3 style={{ color: colorValue, fontSize: `${nameTextSize}rem`, margin: 0, fontWeight: 800, textTransform: 'uppercase' }}>
                Student Name
              </h3>
            </div>
            <div className="preview-details-section">
              <div className="preview-detail-row">
                <span style={{ color: colorValue, fontSize: `${fieldTextSize}rem` }}>Class:</span>
                <span style={{ color: colorValue, fontSize: `${fieldTextSize + 0.05}rem`, fontWeight: 700 }}>10/A</span>
                <span style={{ color: colorValue, fontSize: `${fieldTextSize}rem`, marginLeft: '8px' }}>Roll:</span>
                <span style={{ color: colorValue, fontSize: `${fieldTextSize + 0.05}rem`, fontWeight: 700 }}>15</span>
              </div>
              <div className="preview-detail-row">
                <span style={{ color: colorValue, fontSize: `${fieldTextSize}rem` }}>Father's Name</span>
                <span style={{ color: colorValue, fontSize: `${fieldTextSize}rem` }}>:-</span>
                <span style={{ color: colorValue, fontSize: `${fieldTextSize}rem`, fontWeight: 600 }}>Father Name</span>
              </div>
              <div className="preview-detail-row">
                <span style={{ color: colorValue, fontSize: `${fieldTextSize}rem` }}>Mother's Name</span>
                <span style={{ color: colorValue, fontSize: `${fieldTextSize}rem` }}>:-</span>
                <span style={{ color: colorValue, fontSize: `${fieldTextSize}rem`, fontWeight: 600 }}>Mother Name</span>
              </div>
              <div className="preview-detail-row">
                <span style={{ color: colorValue, fontSize: `${fieldTextSize}rem` }}>DOB</span>
                <span style={{ color: colorValue, fontSize: `${fieldTextSize}rem` }}>:-</span>
                <span style={{ color: colorValue, fontSize: `${fieldTextSize}rem`, fontWeight: 600 }}>01/01/2010</span>
              </div>
              <div className="preview-detail-row">
                <span style={{ color: colorValue, fontSize: `${fieldTextSize}rem` }}>Contact No.</span>
                <span style={{ color: colorValue, fontSize: `${fieldTextSize}rem` }}>:-</span>
                <span style={{ color: colorValue, fontSize: `${fieldTextSize}rem`, fontWeight: 600 }}>9876543210</span>
              </div>
            </div>
          </div>
          {layoutSaving && <span className="layout-saving-indicator">Saving...</span>}
        </div>

        {/* Controls Panel */}
        <div className="layout-controls-panel">
          {/* Text Color */}
          <div className="control-group">
            <h3>🎨 Text Color</h3>
            <div className="color-input-group">
              <label htmlFor="textColorPicker">Color:</label>
              <input
                type="color"
                id="textColorPicker"
                value={colorValue}
                onChange={(e) => handleTextColorChange(e.target.value)}
                className="color-picker-input"
              />
              <span className="color-hex-value">{colorValue}</span>
              {colorSaving && <span className="color-saving-indicator">Saving...</span>}
            </div>
          </div>

          {/* Photo Size Controls */}
          <div className="control-group">
            <h3>📷 Photo Size & Position</h3>
            <div className="slider-row">
              <label>Width: <strong>{photoWidth}px</strong></label>
              <input
                type="range"
                min="40"
                max="120"
                value={photoWidth}
                onChange={(e) => handleLayoutChange(setPhotoWidth, Number(e.target.value))}
              />
            </div>
            <div className="slider-row">
              <label>Height: <strong>{photoHeight}px</strong></label>
              <input
                type="range"
                min="50"
                max="140"
                value={photoHeight}
                onChange={(e) => handleLayoutChange(setPhotoHeight, Number(e.target.value))}
              />
            </div>
            <div className="slider-row">
              <label>Vertical Position: <strong>{photoTop}px</strong></label>
              <input
                type="range"
                min="-50"
                max="20"
                value={photoTop}
                onChange={(e) => handleLayoutChange(setPhotoTop, Number(e.target.value))}
              />
            </div>
            <div className="slider-row">
              <label>Horizontal Position: <strong>{photoLeft}px</strong></label>
              <input
                type="range"
                min="-30"
                max="30"
                value={photoLeft}
                onChange={(e) => handleLayoutChange(setPhotoLeft, Number(e.target.value))}
              />
            </div>
          </div>

          {/* Text Size Controls */}
          <div className="control-group">
            <h3>🔤 Text Sizes</h3>
            <div className="slider-row">
              <label>Name Size: <strong>{nameTextSize.toFixed(2)}rem</strong></label>
              <input
                type="range"
                min="0.4"
                max="1.5"
                step="0.05"
                value={nameTextSize}
                onChange={(e) => handleLayoutChange(setNameTextSize, Number(e.target.value))}
              />
            </div>
            <div className="slider-row">
              <label>Field Size: <strong>{fieldTextSize.toFixed(2)}rem</strong></label>
              <input
                type="range"
                min="0.3"
                max="1.2"
                step="0.05"
                value={fieldTextSize}
                onChange={(e) => handleLayoutChange(setFieldTextSize, Number(e.target.value))}
              />
            </div>
          </div>

          {/* Save Button */}
          <button
            className="save-layout-btn"
            onClick={saveAllLayoutSettings}
            disabled={layoutSaving}
          >
            {layoutSaving ? '⏳ Saving...' : '💾 Save Settings'}
          </button>
        </div>
      </div>

      <div className="settings-layout">
        {/* Upload Section */}
        <div className="upload-section">
          <h3>📤 Upload New Background</h3>
          <p className="upload-info">
            Recommended size: 340 x 220 pixels<br/>
            Formats: JPG, PNG, WebP | Max: 5MB
          </p>
          
          <form onSubmit={handleUpload} className="upload-form">
            <div className="file-input-wrapper">
              <input
                type="file"
                id="bgImageInput"
                accept="image/jpeg,image/png,image/webp"
                disabled={uploading}
              />
              <label htmlFor="bgImageInput" className="file-input-label">
                📁 Choose Image
              </label>
            </div>
            
            <button 
              type="submit" 
              className="upload-btn"
              disabled={uploading}
            >
              {uploading ? '⏳ Uploading...' : '📤 Upload'}
            </button>
          </form>
        </div>

        {/* Active Background Preview */}
        <div className="active-preview-section">
          <h3>✅ Currently Active Background</h3>
          
          <div className="active-preview">
            {activeBackground ? (
              <>
               <div 
                      className="preview-card"
                      style={{
                        backgroundImage: `url(${activeBackground.url})`,
                        backgroundSize: 'contain',
                        backgroundPosition: 'center',
                        backgroundRepeat: 'no-repeat'
                      }}
                    >

                  <div className="preview-overlay">
                    <span className="active-badge">ACTIVE</span>
                  </div>
                </div>
                <p className="active-filename">{activeBackground.filename || 'Background Image'}</p>
                <button 
                  className="clear-active-btn"
                  onClick={handleClearActive}
                  disabled={actionLoading === 'clear'}
                >
                  {actionLoading === 'clear' ? '⏳ Removing...' : '🚫 Remove from ID Cards'}
                </button>
              </>
            ) : (
              <div className="no-active-bg">
                <div className="preview-card empty-preview">
                  <span>No background applied</span>
                </div>
                <p>Select a background from the gallery below to apply</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Background Gallery */}
      <div className="gallery-section">
        <h3>🖼️ Background Gallery ({backgroundImages.length} images)</h3>
        
        {backgroundImages.length === 0 ? (
          <div className="empty-gallery">
            <p>No background images uploaded yet</p>
            <p>Upload your first background image above</p>
          </div>
        ) : (
          <div className="background-gallery">
            {backgroundImages.map((image) => {
              const isActive = settings.activeBackgroundId === image._id;
              const isProcessing = actionLoading === image._id;
              
              return (
                <div 
                  key={image._id} 
                  className={`gallery-item ${isActive ? 'active' : ''}`}
                >
                    <div 
                      className="gallery-image"
                      style={{
                        backgroundImage: `url(${image.url})`,
                        backgroundSize: 'contain',
                        backgroundPosition: 'center',
                        backgroundRepeat: 'no-repeat'
                      }}
                    >

                    {isActive && <span className="active-indicator">✓ Active</span>}
                  </div>
                  
                  <div className="gallery-item-info">
                    <p className="image-name">{image.filename || 'Background'}</p>
                    <p className="image-date">
                      {new Date(image.uploadedAt).toLocaleDateString()}
                    </p>
                  </div>
                  
                  <div className="gallery-item-actions">
                    {!isActive && (
                      <button 
                        className="apply-btn"
                        onClick={() => handleApplyBackground(image._id)}
                        disabled={isProcessing}
                      >
                        {isProcessing ? '⏳' : '✓ Apply'}
                      </button>
                    )}
                    <button 
                      className="delete-btn"
                      onClick={() => handleDeleteBackground(image._id)}
                      disabled={isProcessing}
                    >
                      {isProcessing ? '⏳' : '🗑️'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default IDCardSettings;
