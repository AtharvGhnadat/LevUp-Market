import { ArrowDownToLine } from "lucide-react";
import { useState } from "react";
import { downloadResourceFile, type ResourceFile } from "@/resources/repository";

export function ResourceFileList({
  files,
  operation,
}: {
  files: ResourceFile[];
  operation: "download-doc" | "download-support";
}) {
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState(false);
  async function download(id: string) {
    if (pending) return;
    setPending(id);
    setError(false);
    try {
      await downloadResourceFile(operation, id);
    } catch {
      setError(true);
    } finally {
      setPending(null);
    }
  }
  return (
    <>
      <ul className="mt-1 divide-y divide-line">
        {files.map((file) => (
          <li key={file.id}>
            <button
              className="inline-flex min-h-11 max-w-full items-center gap-2 text-start text-sm font-semibold text-volt-text hover:underline disabled:opacity-60"
              type="button"
              disabled={pending !== null}
              onClick={() => void download(file.id)}
            >
              <ArrowDownToLine size={16} className="shrink-0" aria-hidden="true" />
              <span className="wrap-anywhere">
                {pending === file.id ? "Preparing download…" : file.file_name}
              </span>
            </button>
          </li>
        ))}
      </ul>
      {error && (
        <p className="text-sm text-volt-text" role="alert">
          Could not download the file. Check your access and try again.
        </p>
      )}
    </>
  );
}
