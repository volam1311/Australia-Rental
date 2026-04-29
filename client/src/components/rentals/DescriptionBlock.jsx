function formatDescription(description) {
  if (!description) return "";
  return String(description)
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/?[^>]+>/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export default function DescriptionBlock({ description }) {
  if (!description) return null;
  return (
    <p className="mt-5 whitespace-pre-line text-sm leading-relaxed text-gray-700">
      {formatDescription(description)}
    </p>
  );
}

