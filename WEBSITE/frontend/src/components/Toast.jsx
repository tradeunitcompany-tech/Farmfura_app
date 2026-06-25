export default function Toast({ message, visible, isError, children }) {
  return (
    <div
      className={`fixed bottom-24 left-1/2 -translate-x-1/2 p-4 rounded-lg shadow-xl text-white transition-opacity duration-300 z-[60] flex items-center justify-between gap-4 max-w-xs sm:max-w-md ${
        visible ? 'opacity-100' : 'opacity-0 pointer-events-none'
      } ${isError ? 'bg-red-600' : 'bg-green-600'}`}
    >
      {children || message}
    </div>
  );
}
