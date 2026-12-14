"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/", label: "Trang chủ" },
  { href: "/products", label: "Sản phẩm" },
  { href: "/customers", label: "Khách hàng" },
  { href: "/notes", label: "Ghi chú" },
];

export function Nav() {
  const pathname = usePathname();

  return (
    <nav className="flex gap-6 border-b border-zinc-400/30 px-6 py-3">
      {links.map(({ href, label }) => {
        const active = pathname === href;
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={active ? "font-semibold text-blue-500" : ""}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
