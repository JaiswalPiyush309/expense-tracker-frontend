import Link from "next/link";
import { usePathname } from "next/navigation";
import { SidebarNavItemProps } from "../../types";

export default function SidebarNavItem({
  item,
  collapsed,
  onNavigate,
}: SidebarNavItemProps) {
  const pathname = usePathname();
  const Icon = item.icon;

  const isActive =
    pathname === item.href ||
    (item.href !== "/dashboard" && pathname.startsWith(`${item.href}/`));

  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      title={collapsed ? item.label : undefined}
      aria-label={collapsed ? item.label : undefined}
      aria-current={isActive ? "page" : undefined}
      className={`group flex min-h-9 items-center gap-2.5 rounded-md border-l-2 px-2.5 text-xs font-semibold transition-colors ${
        isActive
          ? "border-indigo-500 bg-indigo-500/15 text-indigo-700 dark:border-[#6366f1] dark:bg-indigo-500/15 dark:text-indigo-200"
          : "border-transparent text-slate-600 hover:bg-indigo-50 hover:text-indigo-700 dark:text-slate-300 dark:hover:bg-slate-800/70 dark:hover:text-white"
      } ${collapsed ? "justify-center px-0" : ""}`}
    >
      <Icon
        size={16}
        strokeWidth={1.8}
        className="shrink-0"
        aria-hidden="true"
      />

      {!collapsed && <span className="truncate">{item.label}</span>}
    </Link>
  );
}
