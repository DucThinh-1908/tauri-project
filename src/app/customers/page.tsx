import { Customers } from "@/components/customers";

export default function CustomersPage() {
  return (
    <main className="mx-auto flex w-full max-w-4xl flex-col gap-6 p-6">
      <h1 className="text-3xl font-bold">Khách hàng</h1>
      <Customers />
    </main>
  );
}
