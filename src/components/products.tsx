"use client";

import { CrudTable, type Field } from "@/components/crud-table";
import { api, type Product } from "@/lib/api";

const fields: Field<Product>[] = [
  { name: "name", label: "Tên sản phẩm" },
  {
    name: "price",
    label: "Giá (đồng)",
    type: "number",
    format: (product) => product.price.toLocaleString("vi-VN"),
  },
  {
    name: "stock",
    label: "Tồn kho",
    type: "number",
    format: (product) => product.stock.toLocaleString("vi-VN"),
  },
];

export function Products() {
  return <CrudTable itemLabel="sản phẩm" fields={fields} api={api.products} />;
}
