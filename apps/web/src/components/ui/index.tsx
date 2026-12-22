import React from 'react';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'default' | 'outline' | 'ghost' | 'danger';
  size?: 'xs' | 'sm' | 'md' | 'lg';
  shape?: 'default' | 'pill';
}

export const Button: React.FC<ButtonProps> = ({
  children,
  className = '',
  ...props
}) => (
  <button className={`ch-btn ${className}`} {...props}>
    {children}
  </button>
);

export interface IconButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'default' | 'outline' | 'ghost';
  size?: 'xs' | 'sm' | 'md';
}

export const IconButton: React.FC<IconButtonProps> = ({
  children,
  className = '',
  ...props
}) => (
  <button className={`ch-icon-btn ${className}`} {...props}>
    {children}
  </button>
);

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'theme' | 'blue' | 'violet' | 'amber' | 'success' | 'danger';
  size?: 'xs' | 'sm';
}

export const Badge: React.FC<BadgeProps> = ({
  children,
  className = '',
  ...props
}) => (
  <span className={`ch-badge ${className}`} {...props}>
    {children}
  </span>
);

export const Card: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({
  children,
  className = '',
  ...props
}) => (
  <div className={`ch-card ${className}`} {...props}>
    {children}
  </div>
);

export const Input: React.FC<React.InputHTMLAttributes<HTMLInputElement>> = ({
  className = '',
  ...props
}) => <input className={`ch-input ${className}`} {...props} />;

export const Textarea: React.FC<React.TextareaHTMLAttributes<HTMLTextAreaElement>> = ({
  className = '',
  ...props
}) => <textarea className={`ch-textarea ${className}`} {...props} />;

export interface SelectOption {
  value: string;
  label: string;
}

export interface SelectProps {
  value: string;
  onValueChange: (value: string) => void;
  options: SelectOption[];
  className?: string;
}

export const Select: React.FC<SelectProps> = ({
  value,
  onValueChange,
  options,
  className = '',
}) => (
  <select
    value={value}
    onChange={(e) => onValueChange(e.target.value)}
    className={`ch-select ${className}`}
  >
    {options.map((opt) => (
      <option key={opt.value} value={opt.value}>
        {opt.label}
      </option>
    ))}
  </select>
);

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  className?: string;
  children?: React.ReactNode;
}

export const Modal: React.FC<ModalProps> = ({
  open,
  onClose,
  className = '',
  children,
}) => {
  if (!open) return null;
  return (
    <div className="ch-modal-backdrop" onClick={onClose}>
      <div className={`ch-modal ${className}`} onClick={(e) => e.stopPropagation()}>
        {children}
      </div>
    </div>
  );
};

export const ModalCloseButton: React.FC<{ onClick: () => void }> = ({ onClick }) => (
  <button type="button" className="ch-modal-close" onClick={onClick}>
    ×
  </button>
);

export const PageHeader: React.FC<{
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  actions?: React.ReactNode;
}> = ({ title, subtitle, actions }) => (
  <header className="ch-page-header">
    <div>
      <div className="ch-page-title">{title}</div>
      {subtitle && <div className="ch-page-subtitle">{subtitle}</div>}
    </div>
    {actions && <div>{actions}</div>}
  </header>
);

export const ShimmerListSkeleton: React.FC = () => (
  <div className="ch-skeleton">加载中...</div>
);

export interface SwitchOption<T extends string> {
  value: T;
  label: React.ReactNode;
}

export const Switch = <T extends string>({
  value,
  onChange,
  options,
}: {
  value: T;
  onChange: (value: T) => void;
  options: Array<SwitchOption<T>>;
  size?: 'sm' | 'md';
}) => (
  <div className="ch-switch">
    {options.map((opt) => (
      <button
        key={opt.value}
        type="button"
        onClick={() => onChange(opt.value)}
        className={value === opt.value ? 'active' : ''}
      >
        {opt.label}
      </button>
    ))}
  </div>
);
