export default function ErrorMessage({ message, onRetry }) {
  return (
    <div role="alert" className="py-12 text-center">
      <p className="mb-4 text-red-600">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="min-h-11 rounded-lg border border-gray-300 px-5 hover:bg-gray-50"
        >
          다시 시도
        </button>
      )}
    </div>
  );
}
