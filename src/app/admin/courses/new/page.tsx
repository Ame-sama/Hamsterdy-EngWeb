import type { Metadata } from "next";
import Link from "next/link";
import { CourseForm } from "@/components/admin/CourseForm";
import { requireAdminPage } from "@/lib/admin";

// Admin pages block on fresh, per-request data.
export const instant = false;

export const metadata: Metadata = { title: "Thêm khóa học" };

export default async function NewCoursePage() {
  await requireAdminPage("/admin/courses/new");
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8">
      <Link href="/admin/courses" className="text-sm text-blue-600 hover:underline">
        ← Khóa học
      </Link>
      <h1 className="mt-2 mb-5 text-2xl font-semibold text-gray-900">Thêm khóa học</h1>
      <CourseForm />
    </main>
  );
}
