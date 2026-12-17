import { Suspense } from "react";
import { MemoryExplorer } from "@/components/memory/MemoryExplorer";

export default function MemoryPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl rounded-2xl border border-blue-100 bg-white p-8 text-sm text-slate-500">
          Loading customer memory explorer...
        </div>
      }
    >
      <MemoryExplorer />
    </Suspense>
  );
}
