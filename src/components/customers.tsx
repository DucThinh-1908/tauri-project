"use client";

import { CrudTable, type Field } from "@/components/crud-table";
import { api, type Customer } from "@/lib/api";

const fields: Field<Customer>[] = [
  { name: "name", label: "Tên khách hàng" },
  { name: "phone", label: "Số điện thoại" },
  { name: "email", label: "Email" },
];

export function Customers() {
  return (
    <CrudTable itemLabel="khách hàng" fields={fields} api={api.customers} />
  );
}
