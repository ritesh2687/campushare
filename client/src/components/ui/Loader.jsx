/**
 * Accessible loading spinner with optional label and size variants.
 */
export default function Loader({ label = 'Loading...', size = 'md', fullPage = false }) {
  const sizeClasses = {
    sm: 'h-4 w-4 border-2',
    md: 'h-8 w-8 border-3',
    lg: 'h-12 w-12 border-4',
  };

  const spinner = (
    <div
      role="status"
      aria-label={label}
      className="inline-flex flex-col items-center justify-center gap-2"
    >
      <div
        className={`${sizeClasses[size] || sizeClasses.md} animate-spin rounded-full border-indigo-200 border-t-indigo-600`}
      />
      <span className="sr-only">{label}</span>
      {label && size !== 'sm' && (
        <span aria-hidden="true" className="text-sm font-medium text-slate-600">
          {label}
        </span>
      )}
    </div>
  );

  if (fullPage) {
    return (
      <div className="flex min-h-[50vh] w-full items-center justify-center p-8">
        {spinner}
      </div>
    );
  }

  return spinner;
}
