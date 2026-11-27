import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdminSession } from "@/lib/auth/session";
import { createAdminClient } from "@/lib/supabase/admin";
import { ProductEditForm } from "@/components/admin/product-edit-form";

export default async function AdminEditProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdminSession();
  const { id } = await params;
  const admin = createAdminClient();

  const { data: product } = await admin
    .from("products")
    .select("*")
    .eq("id", id)
    .is("deleted_at", null)
    .maybeSingle();

  if (!product) {
    notFound();
  }

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <Link
          href="/admin/products"
          className="text-xs font-semibold text-[#658B73] hover:underline"
        >
          ← Back to Products
        </Link>
        <h1 className="mt-1 font-display text-2xl font-bold text-[#101B19]">
          Edit Product — {product.name}
        </h1>
      </div>
      <ProductEditForm product={product} />
    </div>
  );
}
