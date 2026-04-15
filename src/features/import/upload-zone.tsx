export function UploadZone() {
  return (
    <div className="col-span-8 bg-surface-container-low p-8 border-l-4 border-primary animate-wipe-in-v">
      <div className="border-2 border-dashed border-outline-variant/50 p-12 flex flex-col items-center justify-center group cursor-pointer hover:border-primary/50 transition-colors">
        <span className="material-symbols-outlined text-5xl text-outline group-hover:text-primary transition-colors">
          cloud_upload
        </span>
        <p className="mt-4 font-headline font-bold text-on-surface tracking-widest">
          DRAG &amp; DROP ASSET MANIFEST
        </p>
        <p className="text-[10px] text-outline mt-2">
          SUPPORTED FORMATS: .XLSX, .CSV, .JSON (MAX 50MB)
        </p>
        <button className="mt-8 bg-primary text-on-primary px-8 py-3 font-headline font-bold text-xs tracking-widest hover:brightness-110 transition-all">
          BROWSE LOCAL FILES
        </button>
      </div>
    </div>
  )
}
