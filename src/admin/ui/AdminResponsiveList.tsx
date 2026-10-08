import Link from "next/link";
import { cn } from "@/lib/cn";

export type AdminListColumn<T> = {
  id: string;
  header: string;
  cell: (row: T) => React.ReactNode;
  /**
   * When set, this field appears on the mobile card under the title.
   * Omit to keep the column desktop-only.
   */
  mobileLabel?: string;
  className?: string;
};

export function AdminLink({
  href,
  children,
  className,
}: {
  href: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex min-h-11 items-center text-white underline-offset-2 hover:underline",
        className,
      )}
    >
      {children}
    </Link>
  );
}

export function AdminTextAction({
  onClick,
  children,
  disabled,
  danger,
}: {
  onClick: () => void;
  children: React.ReactNode;
  disabled?: boolean;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "inline-flex min-h-11 min-w-11 items-center justify-center px-2 text-[13px] font-medium disabled:opacity-40",
        danger ? "text-red-300 hover:text-red-200" : "text-[#93c5fd] hover:text-white",
      )}
    >
      {children}
    </button>
  );
}

/**
 * Desktop table + mobile stacked cards. Avoids horizontal scroll on phones.
 */
export function AdminResponsiveList<T>({
  rows,
  rowKey,
  columns,
  mobileTitle,
  mobileHref,
  mobileAside,
  actions,
  emptyActionsLabel = "Actions",
  rowClassName,
  onRowClick,
}: {
  /** Desktop only: makes the table row clickable (mobile cards use mobileTitle/mobileHref). */
  onRowClick?: (row: T) => void;
  rows: T[];
  rowKey: (row: T) => string;
  rowClassName?: (row: T) => string | undefined;
  columns: AdminListColumn<T>[];
  mobileTitle: (row: T) => React.ReactNode;
  mobileHref?: (row: T) => string | undefined;
  mobileAside?: (row: T) => React.ReactNode;
  actions?: (row: T) => React.ReactNode;
  emptyActionsLabel?: string;
}) {
  const mobileFields = columns.filter((column) => column.mobileLabel);

  return (
    <>
      {/* Mobile cards */}
      <ul className="space-y-3 md:hidden">
        {rows.map((row) => {
          const href = mobileHref?.(row);
          const title = mobileTitle(row);
          return (
            <li
              key={rowKey(row)}
              className={cn(
                "rounded-xl border border-white/8 bg-graphite px-4 py-4",
                rowClassName?.(row),
              )}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  {href ? (
                    <Link
                      href={href}
                      className="block min-h-11 font-medium text-white underline-offset-2 hover:underline"
                    >
                      {title}
                    </Link>
                  ) : (
                    <div className="font-medium text-white">{title}</div>
                  )}
                </div>
                {mobileAside ? <div className="shrink-0 pt-1">{mobileAside(row)}</div> : null}
              </div>

              {mobileFields.length ? (
                <dl className="mt-3 space-y-2 border-t border-white/[0.06] pt-3">
                  {mobileFields.map((column) => (
                    <div
                      key={column.id}
                      className="grid grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] gap-3 text-sm"
                    >
                      <dt className="text-[11px] uppercase tracking-[0.12em] text-white/40">
                        {column.mobileLabel}
                      </dt>
                      <dd className="min-w-0 break-words text-right text-white/75">{column.cell(row)}</dd>
                    </div>
                  ))}
                </dl>
              ) : null}

              {actions ? (
                <div className="mt-3 flex flex-wrap items-center gap-1 border-t border-white/[0.06] pt-2">
                  <span className="sr-only">{emptyActionsLabel}</span>
                  {actions(row)}
                </div>
              ) : null}
            </li>
          );
        })}
      </ul>

      {/* Desktop table */}
      <div className="hidden overflow-x-auto rounded-xl border border-white/8 md:block">
        <table className="min-w-full text-left text-sm">
          <thead className="bg-elevated text-[12px] uppercase tracking-wide text-white/40">
            <tr>
              {columns.map((column) => (
                <th key={column.id} className={cn("px-4 py-3 font-medium", column.className)}>
                  {column.header}
                </th>
              ))}
              {actions ? <th className="px-4 py-3 font-medium">{emptyActionsLabel}</th> : null}
            </tr>
          </thead>
          <tbody className="divide-y divide-white/6 bg-graphite">
            {rows.map((row) => (
              <tr
                key={rowKey(row)}
                className={cn(
                  "align-top hover:bg-white/[0.02]",
                  onRowClick && "cursor-pointer",
                  rowClassName?.(row),
                )}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
              >
                {columns.map((column) => (
                  <td key={column.id} className={cn("px-4 py-3", column.className)}>
                    {column.cell(row)}
                  </td>
                ))}
                {actions ? (
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap items-center gap-1">{actions(row)}</div>
                  </td>
                ) : null}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
