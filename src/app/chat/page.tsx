import { Suspense } from "react";
import { ChatWorkspace } from "@/components/chat/ChatWorkspace";

export default function ChatPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl rounded-2xl border border-blue-100 bg-white p-8 text-sm text-slate-500">
          Loading AI chat workspace...
        </div>
      }
    >
      <ChatWorkspace />
    </Suspense>
  );
}
