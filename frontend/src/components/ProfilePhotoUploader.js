import React, { useState, useRef, useCallback } from 'react';
import { uploadAvatar, removeAvatar } from '../utils/api';
import { useAuth } from '../context/AuthContext';

export default function ProfilePhotoUploader({ onClose }) {
  const { user, updateUser } = useAuth();
  const [preview, setPreview] = useState(null);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const fileRef = useRef();

  const initials = user?.name
    ? user.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
    : 'U';

  const processFile = useCallback((file) => {
    setError('');
    if (!file) return;

    // Validate type
    if (!file.type.startsWith('image/')) {
      setError('Please select an image file (JPG, PNG, GIF, WebP).');
      return;
    }

    // Validate size (2MB)
    if (file.size > 2 * 1024 * 1024) {
      setError('Image must be under 2MB. Please compress and try again.');
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      // Resize to max 400x400 using canvas
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const MAX = 400;
        let w = img.width, h = img.height;
        if (w > h) { if (w > MAX) { h = (h * MAX) / w; w = MAX; } }
        else        { if (h > MAX) { w = (w * MAX) / h; h = MAX; } }
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        const resized = canvas.toDataURL('image/jpeg', 0.85);
        setPreview(resized);
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  }, []);

  const handleFileChange = (e) => processFile(e.target.files[0]);

  const handleDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    processFile(e.dataTransfer.files[0]);
  };

  const handleUpload = async () => {
    if (!preview) return;
    setUploading(true);
    setError('');
    try {
      const res = await uploadAvatar({ avatar: preview });
      updateUser({ avatar: res.data.avatar });
      setSuccess('Profile photo updated!');
      setTimeout(() => { setSuccess(''); onClose(); }, 1500);
    } catch (err) {
      setError(err.response?.data?.message || 'Upload failed. Try again.');
    } finally {
      setUploading(false);
    }
  };

  const handleRemove = async () => {
    setRemoving(true);
    setError('');
    try {
      await removeAvatar();
      updateUser({ avatar: null });
      setSuccess('Photo removed.');
      setTimeout(() => { setSuccess(''); onClose(); }, 1200);
    } catch (err) {
      setError('Failed to remove photo.');
    } finally {
      setRemoving(false);
    }
  };

  const currentPhoto = preview || user?.avatar;

  return (
    <div className="photo-modal-overlay" onClick={onClose}>
      <div className="photo-modal" onClick={e => e.stopPropagation()}>

        {/* Header */}
        <div className="photo-modal-header">
          <h2>Profile Photo</h2>
          <button className="photo-modal-close" onClick={onClose}>✕</button>
        </div>

        {/* Current / Preview */}
        <div className="photo-preview-ring">
          {currentPhoto ? (
            <img src={currentPhoto} alt="Profile" className="photo-preview-img" />
          ) : (
            <div className="photo-preview-initials">{initials}</div>
          )}
          {preview && (
            <div className="photo-preview-badge">Preview</div>
          )}
        </div>

        {/* Drop zone */}
        <div
          className={`photo-dropzone ${dragging ? 'dragging' : ''}`}
          onDragOver={e => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          onClick={() => fileRef.current?.click()}
        >
          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/gif,image/webp"
            style={{ display: 'none' }}
            onChange={handleFileChange}
          />
          <div className="dz-icon">{dragging ? '📂' : '🖼️'}</div>
          <div className="dz-title">{dragging ? 'Drop it!' : 'Click or drag photo here'}</div>
          <div className="dz-sub">JPG, PNG, GIF, WebP · Max 2MB</div>
        </div>

        {/* Messages */}
        {error   && <div className="alert alert-error"  style={{ margin: '12px 0 0' }}>⚠ {error}</div>}
        {success && <div className="alert alert-success" style={{ margin: '12px 0 0' }}>✓ {success}</div>}

        {/* Actions */}
        <div className="photo-actions">
          {preview && (
            <button className="btn btn-primary" onClick={handleUpload} disabled={uploading}
              style={{ flex: 1 }}>
              {uploading
                ? <><span className="spinner" style={{ width: 16, height: 16, borderWidth: 2 }} /> Saving...</>
                : '✓ Save Photo'}
            </button>
          )}
          {preview && (
            <button className="btn btn-outline" onClick={() => { setPreview(null); setError(''); }}
              style={{ flex: 1 }}>
              ✕ Discard
            </button>
          )}
          {!preview && user?.avatar && (
            <button className="photo-remove-btn" onClick={handleRemove} disabled={removing}>
              {removing ? 'Removing...' : '🗑 Remove Photo'}
            </button>
          )}
          {!preview && !user?.avatar && (
            <p style={{ color: 'var(--text-dim)', fontSize: 13, textAlign: 'center', width: '100%', margin: 0 }}>
              No profile photo set. Upload one above.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}