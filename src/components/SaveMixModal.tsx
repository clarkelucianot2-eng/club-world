import React, { useState } from 'react';
import { Globe2, Lock, Save, X } from 'lucide-react';
import type { User } from 'firebase/auth';

interface SaveMixModalProps {
  initialTitle: string;
  initialIsPublic: boolean;
  isEditingExisting: boolean;
  user: User | null;
  onClose: () => void;
  onConfirmSave: (title: string, isPublic: boolean, saveAsNew: boolean) => Promise<void>;
}

export const SaveMixModal: React.FC<SaveMixModalProps> = ({
  initialTitle,
  initialIsPublic,
  isEditingExisting,
  user,
  onClose,
  onConfirmSave,
}) => {
  const [title, setTitle] = useState(initialTitle);
  const [isPublic, setIsPublic] = useState(initialIsPublic);
  const [saving, setSaving] = useState(false);

  const submit = async (saveAsNew: boolean) => {
    setSaving(true);
    try {
      await onConfirmSave(title.trim() || 'Untitled Club Groove', isPublic, saveAsNew);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="save-modal-title">
      <div className="modal-card">
        <div className="panel-header">
          <div className="panel-title" id="save-modal-title">
            <Save size={15} />
            Save Mix to Club World
          </div>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Close">
            <X size={15} />
          </button>
        </div>

        <div className="modal-body">
          {!user && (
            <div
              style={{
                padding: '10px 12px',
                borderRadius: 8,
                background: 'rgba(245, 158, 11, 0.12)',
                border: '1px solid rgba(245, 158, 11, 0.35)',
                fontSize: '0.82rem',
                color: 'var(--text-primary)',
              }}
            >
              Clicking Save will prompt you to <strong>Sign in with Google</strong> so your mix is stored securely under your DJ account.
            </div>
          )}

          <div className="field-group">
            <label htmlFor="save-mix-title-input">Track Title</label>
            <input
              id="save-mix-title-input"
              type="text"
              className="text-input"
              maxLength={80}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Jozi Midnight Log Groove"
              autoFocus
            />
          </div>

          <div className="toggle-row">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              {isPublic ? (
                <Globe2 size={18} color="var(--accent-emerald)" />
              ) : (
                <Lock size={18} color="var(--text-secondary)" />
              )}
              <div>
                <div style={{ fontSize: '0.86rem', fontWeight: 600 }}>
                  {isPublic ? 'Publish to Global Charts' : 'Keep Private in My Vault'}
                </div>
                <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)' }}>
                  {isPublic
                    ? 'Anyone can stream, like, and remix your arrangement.'
                    : 'Only visible to you in My Vault.'}
                </div>
              </div>
            </div>
            <input
              id="save-mix-public-toggle"
              type="checkbox"
              checked={isPublic}
              onChange={(e) => setIsPublic(e.target.checked)}
              style={{ width: 18, height: 18, accentColor: 'var(--accent-emerald)' }}
            />
          </div>
        </div>

        <div className="modal-footer">
          <button type="button" className="btn btn-ghost" onClick={onClose} disabled={saving}>
            Cancel
          </button>
          {isEditingExisting && (
            <button
              type="button"
              className="btn"
              onClick={() => void submit(true)}
              disabled={saving}
            >
              Save as New
            </button>
          )}
          <button
            id="confirm-save-mix-btn"
            type="button"
            className="btn btn-primary"
            onClick={() => void submit(false)}
            disabled={saving}
          >
            <Save size={14} />
            {saving ? 'Saving...' : isEditingExisting ? 'Update Mix' : 'Save Mix'}
          </button>
        </div>
      </div>
    </div>
  );
};
