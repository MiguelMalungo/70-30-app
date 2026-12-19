import React from 'react';

/**
 * One picture shown through two panels, 70 and 30, with the seam between them
 * (the site's "duo" photo). The second image is the same file, so it costs no extra request.
 */
const Duo = ({ src, alt = '', rev = false, className = '', eager = false }) => (
  <figure className={['duo', rev && 'duo--rev', className].filter(Boolean).join(' ')}>
    <img className="duo__a" src={src} alt={alt} loading={eager ? 'eager' : 'lazy'} decoding="async" />
    <img className="duo__b" src={src} alt="" aria-hidden="true" loading={eager ? 'eager' : 'lazy'} decoding="async" />
  </figure>
);

export default Duo;
