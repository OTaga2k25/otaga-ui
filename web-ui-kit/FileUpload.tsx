'use client';
import { CSSProperties, useRef, useState } from 'react';

export interface FileUploadProps {
  accept?: string;
  multiple?: boolean;
  onFileChange?: (files: FileList | null) => void;
  style?: CSSProperties;
}

/** Does `file` match an `accept` string such as "image/*,.pdf"? */
function matchesAccept(file: File, accept?: string) {
  if (!accept) return true;
  const name = file.name.toLowerCase();
  const type = file.type.toLowerCase();
  return accept
    .split(',')
    .map(a => a.trim().toLowerCase())
    .filter(Boolean)
    .some(rule => {
      if (rule.startsWith('.')) return name.endsWith(rule);
      if (rule.endsWith('/*')) return type.startsWith(rule.slice(0, -1));
      return type === rule;
    });
}

/** Builds a FileList from an array (FileList has no public constructor). */
function toFileList(files: File[]): FileList | null {
  if (typeof DataTransfer === 'undefined') return null;
  const dt = new DataTransfer();
  files.forEach(f => dt.items.add(f));
  return dt.files;
}

// Hidden from view but still focusable, so keyboard users can open the file picker
const visuallyHidden: CSSProperties = {
  position: 'absolute',
  width: 1,
  height: 1,
  padding: 0,
  margin: -1,
  overflow: 'hidden',
  clip: 'rect(0 0 0 0)',
  whiteSpace: 'nowrap',
  border: 0,
};

export function FileUpload({
  accept,
  multiple,
  onFileChange,
  style,
}: FileUploadProps) {
  const [browseHover, setBrowseHover] = useState(false);
  const [dragging,    setDragging]    = useState(false);
  const [focused,     setFocused]     = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    // Dropped files skip the input's `accept` and `multiple`, so apply them here
    let files = Array.from(e.dataTransfer.files).filter(f => matchesAccept(f, accept));
    if (!multiple) files = files.slice(0, 1);
    if (files.length === 0) return;
    onFileChange?.(toFileList(files) ?? e.dataTransfer.files);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLLabelElement>) => {
    // Moving over the label's own children also fires dragleave; ignore those
    if (e.currentTarget.contains(e.relatedTarget as Node)) return;
    setDragging(false);
  };

  return (
    <div style={{ width: 'fit-content', height: 'fit-content', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: '#1e1e1e', ...style }}>
      <label
        onDragOver={e => { e.preventDefault(); setDragging(true); }}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        style={{
          position: 'relative',
          cursor: 'pointer',
          backgroundColor: dragging ? '#444' : '#333',
          padding: '30px 70px',
          borderRadius: 40,
          border: `2px dashed ${dragging || focused ? '#aaa' : '#666'}`,
          outline: focused ? '2px solid #aaa' : 'none',
          outlineOffset: 4,
          boxShadow: '0 0 200px -50px rgba(0,0,0,0.5)',
          color: '#eee',
          display: 'block',
          transition: 'background-color 0.2s ease, border-color 0.2s ease',
        }}
      >
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          multiple={multiple}
          style={visuallyHidden}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onChange={e => {
            onFileChange?.(e.target.files);
            // Reset so choosing the same file again still fires onChange
            e.target.value = '';
          }}
        />

        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 5 }}>
          <svg aria-hidden="true" viewBox="0 0 640 512" style={{ height: 50, fill: '#666', marginBottom: 20 }}>
            <path d="M144 480C64.5 480 0 415.5 0 336c0-62.8 40.2-116.2 96.2-135.9c-.1-2.7-.2-5.4-.2-8.1c0-88.4 71.6-160 160-160c59.3 0 111 32.2 138.7 80.2C409.9 102 428.3 96 448 96c53 0 96 43 96 96c0 12.2-2.3 23.8-6.4 34.6C596 238.4 640 290.1 640 352c0 70.7-57.3 128-128 128H144zm79-217c-9.4 9.4-9.4 24.6 0 33.9s24.6 9.4 33.9 0l39-39V392c0 13.3 10.7 24 24 24s24-10.7 24-24V257.9l39 39c9.4 9.4 24.6 9.4 33.9 0s9.4-24.6 0-33.9l-80-80c-9.4-9.4-24.6-9.4-33.9 0l-80 80z" />
          </svg>

          <p style={{ margin: 0, fontSize: 14, color: '#eee' }}>Drag and Drop</p>
          <p style={{ margin: 0, fontSize: 13, color: '#aaa' }}>or</p>

          <span
            onMouseEnter={() => setBrowseHover(true)}
            onMouseLeave={() => setBrowseHover(false)}
            style={{
              backgroundColor: browseHover || focused ? '#888' : '#666',
              padding: '5px 15px',
              borderRadius: 10,
              color: browseHover || focused ? '#fff' : '#eee',
              transition: 'all 0.3s ease',
              fontSize: 13,
            }}
          >
            Browse file
          </span>
        </div>
      </label>
    </div>
  );
}
