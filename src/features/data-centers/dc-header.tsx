export function DcHeader() {
  return (
    <div className="flex justify-between items-end mb-16">
      <div>
        <h2 className="text-5xl font-headline font-bold tracking-tighter text-white mb-2">
          Facility Directory
        </h2>
        <p className="text-outline font-body tracking-wide uppercase text-xs">
          Global Infrastructure Asset Management
        </p>
      </div>
      <button className="bg-primary text-on-primary font-headline font-bold py-4 px-8 flex items-center space-x-3 transition-all duration-300 hover:bg-primary-container active:scale-95">
        <span className="material-symbols-outlined">add</span>
        <span className="uppercase text-sm tracking-widest">New Data Center</span>
      </button>
    </div>
  )
}
