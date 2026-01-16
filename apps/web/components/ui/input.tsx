import * as React from 'react';
import { cn } from '@/lib/utils';
import { getEmailValidationError } from '@specorchestrator/shared';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  error?: string;
  label?: string;
  validateEmail?: boolean;
}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, error, label, id, validateEmail, ...props }, ref) => {
    const inputId = id || label?.toLowerCase().replace(/\s+/g, '-');
    const [internalError, setInternalError] = React.useState<string | null>(null);
    const [touched, setTouched] = React.useState(false);

    const displayError = error || internalError;

    const handleBlur = (e: React.FocusEvent<HTMLInputElement>) => {
      setTouched(true);

      // Validate email on blur if type is email or validateEmail is true
      if ((type === 'email' || validateEmail) && e.target.value) {
        const emailError = getEmailValidationError(e.target.value);
        setInternalError(emailError);
      }

      // Call original onBlur if provided
      props.onBlur?.(e);
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      // Clear internal error on change if touched
      if (touched && internalError) {
        setInternalError(null);
      }

      // Call original onChange if provided
      props.onChange?.(e);
    };

    return (
      <div className="w-full">
        {label && (
          <label
            htmlFor={inputId}
            className="block text-sm font-medium text-gray-700 mb-1"
          >
            {label}
            {props.required && <span className="text-red-500 ml-1">*</span>}
          </label>
        )}
        <input
          id={inputId}
          type={type}
          className={cn(
            'flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50',
            displayError && 'border-red-500 focus-visible:ring-red-500',
            className
          )}
          ref={ref}
          onBlur={handleBlur}
          onChange={handleChange}
          {...props}
        />
        {displayError && <p className="mt-1 text-sm text-red-500">{displayError}</p>}
      </div>
    );
  }
);
Input.displayName = 'Input';

export { Input };
