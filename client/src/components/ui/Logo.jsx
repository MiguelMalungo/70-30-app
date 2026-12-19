import React from 'react';
import { Link } from 'react-router-dom';

/* The wordmark of the marketing site: 70.30 over its split bar, with the two-hands glyph. */
const Logo = ({ to = '/', className = '', label = '70.30', onClick }) => (
  <Link to={to} className={`logo ${className}`.trim()} aria-label={label} onClick={onClick}>
    <span className="logo__word">70.30</span>
    <span className="logo__bar" aria-hidden="true" />
    <span className="logo__glyph" aria-hidden="true" />
  </Link>
);

export default Logo;
