import { Products } from "@/components/products";

export default function ProductsPage() {
  return (
    <main className="mx-auto flex w-full max-w-4xl flex-col gap-6 p-6">
      <h1 className="text-3xl font-bold">Sản phẩm</h1>
      <Products />
    </main>
  );
}
