import React from 'react';

export const HighlightText = ({ text, query }) => {
  if (!query || !text) {
    return <span>{text}</span>;
  }

  // Escape special regex characters in query
  const escapedQuery = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex = new RegExp(`(${escapedQuery})`, 'gi');
  const parts = text.split(regex);

  return (
    <span>
      {parts.map((part, index) =>
        regex.test(part) ? (
          <mark 
            key={index} 
            style={{ 
              backgroundColor: '#fef08a',
              color: '#92400e',
              padding: '2px 4px',
              borderRadius: '3px',
              fontWeight: 600,
            }}
          >
            {part}
          </mark>
        ) : (
          <span key={index}>{part}</span>
        )
      )}
    </span>
  );
};

