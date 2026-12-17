import { ImagePlus } from "lucide-react";

// A friendlier "choose files" box
function PhotoPicker({ label, hint, files, onChange, required = false }) {
  return (
    <div>
      <span className="label">{label}</span>
      <label className="flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed border-line bg-surface px-4 py-8 text-center transition-colors hover:border-brand/50 hover:bg-mist focus-within:border-brand focus-within:ring-4 focus-within:ring-brand/15">
        <ImagePlus size={28} className="text-brand" aria-hidden="true" />
        <span className="mt-1 text-sm font-semibold text-ink">
          {files.length > 0
            ? `${files.length} ${files.length === 1 ? "photo" : "photos"} selected`
            : "Choose photos"}
        </span>
        <span className="text-[0.8125rem] text-muted">{hint}</span>
        <input
          type="file"
          accept="image/*"
          multiple
          required={required}
          onChange={onChange}
          className="sr-only"
        />
      </label>
      {files.length > 0 && (
        <ul className="mt-3 flex flex-col gap-1 text-[0.8125rem] text-muted">
          {files.map((file) => (
            <li key={`${file.name}-${file.size}`} className="truncate">
              {file.name}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default PhotoPicker;
