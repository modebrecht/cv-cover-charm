const manualOptions = [0.25, 0.5, 0.65, 0.8, 0.9, 1, 1.25, 1.5, 1.75, 2, 3, 4];

export function EditorPreviewZoom({
  choice,
  automatic,
  onChange,
}: {
  choice: string;
  automatic: number;
  onChange: (value: string) => void;
}) {
  return (
    <label className="hidden shrink-0 items-center md:inline-flex">
      <span className="sr-only">Zoom der Vorschau</span>
      <select
        value={choice}
        onChange={(event) => onChange(event.target.value)}
        title="Zoom der Vorschau"
        className="rounded-md border border-input bg-background px-2 py-2 text-sm hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <option value="auto">Auto · {Math.round(automatic * 100)} %</option>
        {manualOptions.map((scale) => (
          <option key={scale} value={scale}>
            {Math.round(scale * 100)} %
          </option>
        ))}
      </select>
    </label>
  );
}
