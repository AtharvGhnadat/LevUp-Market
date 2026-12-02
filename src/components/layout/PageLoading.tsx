type LoadingLayout = "page" | "catalog" | "split" | "form";

const block = "loading-placeholder rounded-md";

export function PageLoading({ layout = "page" }: { layout?: LoadingLayout }) {
  return (
    <div className="mx-auto min-h-svh w-full max-w-337 px-4 py-8 sm:px-8 sm:py-12" role="status">
      <p className="sr-only">Loading page content…</p>
      <div aria-hidden="true">
        {layout !== "form" && (
          <div className="mb-6 space-y-3">
            <div className={block + " h-7 w-2/3 max-w-sm"} />
            <div className={block + " h-4 w-4/5 max-w-lg"} />
          </div>
        )}
        {layout === "catalog" ? (
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {Array.from({ length: 4 }, (_, index) => (
              <div key={index} className="overflow-hidden rounded-lg border border-line bg-white">
                <div className="loading-placeholder aspect-4/3" />
                <div className="space-y-3 p-3">
                  <div className={block + " h-4 w-4/5"} />
                  <div className={block + " h-4 w-1/2"} />
                </div>
              </div>
            ))}
          </div>
        ) : layout === "split" ? (
          <div className="grid items-start gap-6 lg:grid-cols-2">
            <div className={block + " aspect-4/3"} />
            <div className="space-y-4 rounded-lg border border-line bg-white p-5">
              <div className={block + " h-6 w-3/4"} />
              <div className={block + " h-4 w-full"} />
              <div className={block + " h-4 w-2/3"} />
              <div className={block + " h-11 w-full"} />
            </div>
          </div>
        ) : layout === "form" ? (
          <div className="mx-auto flex max-w-lg flex-col gap-4 rounded-lg border border-line bg-white p-5 sm:p-8">
            <div className={block + " h-7 w-2/3"} />
            <div className={block + " h-4 w-4/5"} />
            <div className={block + " mt-4 h-11"} />
            <div className={block + " h-11"} />
            <div className={block + " mt-2 h-11"} />
          </div>
        ) : (
          <div className="space-y-3">
            <div className={block + " h-32 w-full"} />
            <div className={block + " h-20 w-full"} />
          </div>
        )}
      </div>
    </div>
  );
}
