export function Table({ columns = [], data = [], keyField = '_id', emptyMessage = 'No records found.' }) {
  return (
    <div
      role="region"
      aria-label="Admin data table. Scroll horizontally to view more columns."
      tabIndex={0}
      className="relative w-full overflow-x-auto rounded-card border border-surface-border bg-surface-base shadow-soft after:pointer-events-none after:absolute after:inset-y-0 after:right-0 after:z-30 after:w-4 after:bg-gradient-to-l after:from-surface-base after:to-transparent after:content-[''] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent sm:after:hidden"
    >
      <table className="w-full min-w-[640px] border-collapse text-left sm:min-w-0">
        <thead>
          <tr className="border-b border-surface-border bg-surface-muted">
            {columns.map((col, index) => (
              <th
                key={col.key}
                className={`px-4 py-3 text-xs font-semibold uppercase tracking-wider text-ink-muted ${
                  index === 0 ? 'sticky left-0 z-30 bg-surface-muted sm:static sm:z-auto' : ''
                } ${
                  col.key === 'actions' || col.key === 'action'
                    ? 'sticky right-0 z-20 bg-surface-muted shadow-md sm:static sm:z-auto sm:shadow-none'
                    : ''
                } ${col.className || ''}`}
              >
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-surface-border">
          {data.length === 0 ? (
            <tr>
              <td colSpan={columns.length} className="px-4 py-10 text-center text-sm text-ink-muted">
                {emptyMessage}
              </td>
            </tr>
          ) : (
            data.map((row, idx) => (
              <tr key={row[keyField] ?? idx} className="group/row transition-colors hover:bg-surface-subtle/40">
                {columns.map((col, index) => (
                  <td
                    key={col.key}
                    className={`px-4 py-3.5 text-sm text-ink-body ${
                      index === 0
                        ? 'sticky left-0 z-10 bg-surface-base group-hover/row:bg-surface-subtle/40 sm:static sm:z-auto'
                        : ''
                    } ${
                      col.key === 'actions' || col.key === 'action'
                        ? 'sticky right-0 z-20 bg-surface-base shadow-md group-hover/row:bg-surface-subtle/40 sm:static sm:z-auto sm:shadow-none'
                        : ''
                    } ${col.cellClassName || ''}`}
                  >
                    {col.render ? col.render(row) : row[col.key]}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
