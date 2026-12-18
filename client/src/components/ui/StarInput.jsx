import React, { useState } from 'react';
import { Star } from 'lucide-react';

/** Five stars to press. The one pressed is announced as "n/5". */
const StarInput = ({ value, onChange, label, className = '', btnClassName = '' }) => {
  const [hover, setHover] = useState(0);
  const lit = hover || value;
  return (
    <div
      className={`stars-input ${className}`}
      role="group"
      aria-label={label}
      onMouseLeave={() => setHover(0)}
    >
      {[1, 2, 3, 4, 5].map(n => (
        <button
          key={n}
          type="button"
          className={`stars-input__btn ${btnClassName} ${n <= lit ? 'lit filled' : ''}`}
          aria-pressed={n === value}
          aria-label={`${n}/5`}
          onMouseEnter={() => setHover(n)}
          onClick={() => onChange(n)}
        >
          <Star size={30} fill={n <= lit ? 'currentColor' : 'none'} aria-hidden="true" />
        </button>
      ))}
    </div>
  );
};

export default StarInput;
