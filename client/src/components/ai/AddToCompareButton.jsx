import { addToCompare, MAX_COMPARE, removeFromCompare, useCompareList } from "./compareStore";

// Toggles a rental in the compare selection. `rental` needs { id, title }.
function AddToCompareButton({ rental }) {
  const list = useCompareList();
  const id = Number(rental?.id);
  const selected = list.some((r) => r.id === id);
  const full = !selected && list.length >= MAX_COMPARE;

  return (
    <button
      type="button"
      disabled={full}
      onClick={() => (selected ? removeFromCompare(id) : addToCompare(rental))}
      title={full ? `You can compare up to ${MAX_COMPARE} listings.` : undefined}
      className={[
        "rounded-md border px-3 py-1.5 text-xs font-medium disabled:opacity-60",
        selected
          ? "border-blue-600 bg-blue-50 text-blue-700 hover:bg-blue-100"
          : "border-gray-300 bg-white text-gray-700 hover:bg-gray-50",
      ].join(" ")}
    >
      {selected ? "Remove from compare" : full ? `Compare list full (${MAX_COMPARE})` : "Add to compare"}
    </button>
  );
}

export default AddToCompareButton;
