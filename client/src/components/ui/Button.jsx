import React from 'react';

const Arrow = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);

/**
 * The two-part button: a green label (the 70) and an orange arrow block (the 30).
 * It is the one primary action of a screen. Quieter actions use the one-piece
 * classes in styles/ui.css (btn-ghost, btn-solid, btn-danger, textbtn).
 *
 * `as` renders another element or component in its place (a router Link, an anchor).
 * `go` replaces the arrow, for a spinner while something is being sent.
 */
const Button = ({ as: Tag = 'button', className = '', size, block = false, tone, go, children, ...rest }) => {
  const cls = [
    'btn',
    size === 'sm' && 'btn--sm',
    block && 'btn--block',
    tone === 'paper' && 'btn--paper',
    tone === 'deep' && 'btn--deep',
    className,
  ].filter(Boolean).join(' ');
  const props = Tag === 'button' ? { type: 'button', ...rest } : rest;

  return (
    <Tag className={cls} {...props}>
      <span className="btn__label">{children}</span>
      <span className="btn__go" aria-hidden="true">{go || <Arrow />}</span>
    </Tag>
  );
};

export default Button;
