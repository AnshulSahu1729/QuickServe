export default function DietaryMark({ type = 'veg' }) {
  const isVeg = type === 'veg'
  const label = isVeg ? 'Vegetarian' : 'Non-vegetarian'
  return (
    <span
      title={label}
      aria-label={label}
      className={`inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-[3px] border ${
        isVeg ? 'border-veg' : 'border-nonveg'
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${isVeg ? 'bg-veg' : 'bg-nonveg'}`}
      />
    </span>
  )
}
