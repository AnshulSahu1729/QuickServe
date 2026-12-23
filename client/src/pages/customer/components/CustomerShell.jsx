export default function CustomerShell({ children, className = '' }) {
  return (
    <div className="min-h-dvh bg-outer text-ink flex justify-center transition-colors duration-300 lg:px-6 lg:py-6">
      <div
        className={`relative w-full max-w-[480px] sm:max-w-[640px] lg:max-w-[1220px] min-h-dvh lg:min-h-[calc(100dvh-3rem)] bg-bg sm:border-x lg:border sm:border-line lg:rounded-3xl lg:overflow-x-clip lg:shadow-xl flex flex-col transition-colors duration-300 ${className}`}
      >
        {children}
      </div>
    </div>
  )
}
