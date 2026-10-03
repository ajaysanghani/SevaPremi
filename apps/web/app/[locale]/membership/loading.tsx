export default function Loading() {
  return (
    <div className="mx-auto max-w-2xl animate-pulse px-6 py-12">
      <div className="bg-surface-sunken h-8 w-1/2 rounded-md" />
      <div className="bg-surface-sunken mt-4 h-4 w-full rounded-md" />
      <div className="bg-surface-sunken mt-8 h-48 w-full rounded-2xl" />
    </div>
  );
}
