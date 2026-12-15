import React, { useState, useEffect, useRef } from 'react';
import { formatBRL, formatCurrencyDigits, formatNumberToCurrencyInput, parsePastedCurrency } from '@/shared/utils/currencyMask';

export interface CurrencyInputProps {
  id?: string;
  name?: string;
  value: number | undefined | null;
  onChange: (val: number | undefined) => void;
  placeholder?: string;
  disabled?: boolean;
  required?: boolean;
  className?: string;
  autoFocus?: boolean;
}

export const CurrencyInput: React.FC<CurrencyInputProps> = ({
  id,
  name,
  value,
  onChange,
  placeholder = 'R$ 0,00',
  disabled = false,
  required = false,
  className = '',
  autoFocus = false,
}) => {
  const [displayValue, setDisplayValue] = useState<string>(() => formatNumberToCurrencyInput(value));
  const inputRef = useRef<HTMLInputElement>(null);

  // Sincroniza valor visual se o valor externo mudar (ex: carregamento da API ou reset)
  useEffect(() => {
    const formatted = formatNumberToCurrencyInput(value);
    setDisplayValue(formatted);
  }, [value]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    const { formatted, rawNumber } = formatCurrencyDigits(raw);
    setDisplayValue(formatted);
    onChange(rawNumber);
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const pastedText = e.clipboardData.getData('text');
    if (!pastedText) return;

    const parsed = parsePastedCurrency(pastedText);
    if (parsed !== undefined) {
      e.preventDefault();
      const formatted = formatBRL(parsed);
      setDisplayValue(formatted);
      onChange(parsed);
    }
  };

  return (
    <input
      ref={inputRef}
      id={id}
      name={name}
      type="text"
      inputMode="numeric"
      autoComplete="off"
      autoFocus={autoFocus}
      disabled={disabled}
      required={required}
      placeholder={placeholder}
      value={displayValue}
      onChange={handleChange}
      onPaste={handlePaste}
      className={className}
    />
  );
};
