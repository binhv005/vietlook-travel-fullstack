export default function FormStatus({ error, className = '' }) {
  if (!error) return null
  return (
    <p role="alert" className={`rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-medium text-red-700 ${className}`}>
      {error}
    </p>
  )
}
