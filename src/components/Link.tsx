import React from 'react';

interface LinkProps {
  to: string;
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
  title?: string;
  'aria-label'?: string;
}

export function Link({ to, children, className = '', onClick, title, 'aria-label': ariaLabel }: LinkProps) {
  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault();

    if (onClick) {
      onClick();
    }

    window.history.pushState({}, '', to);
    window.scrollTo(0, 0);
    window.dispatchEvent(new PopStateEvent('popstate'));
  };

  return (
    <a
      href={to}
      onClick={handleClick}
      className={className}
      title={title}
      aria-label={ariaLabel}
    >
      {children}
    </a>
  );
}
