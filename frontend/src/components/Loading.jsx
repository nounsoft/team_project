export default function Loading() {
  return (
    <div role="status" className="flex justify-center py-16 text-gray-500">
      <span className="mr-2 inline-block size-5 animate-spin rounded-full border-2 border-gray-300 border-t-primary" />
      불러오는 중…
    </div>
  );
}
