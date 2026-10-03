'use client';

export default function CharterError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="bg-sevapremi-khadi flex min-h-[60vh] flex-col items-center justify-center gap-4 px-4 text-center">
      <p className="text-sevapremi-indigoDeep/80">
        Something went wrong loading the SevaPremi Charter.
      </p>
      <button
        type="button"
        onClick={reset}
        className="bg-sevapremi-indigoDeep hover:bg-sevapremi-indigoDeep/90 focus-visible:outline-sevapremi-saffronRule rounded-full px-5 py-2.5 text-sm font-semibold text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
      >
        Try again
      </button>
    </div>
  );
}
