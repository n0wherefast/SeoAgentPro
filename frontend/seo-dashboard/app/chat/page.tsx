"use client";

import ChatPanel from "../components/ChatPanel";

export default function ChatPage() {
  // Header (3.5rem) + main vertical padding (3rem) leave this much room
  return (
    <div className="h-[calc(100vh-6.5rem)] min-h-[480px]">
      <ChatPanel conversationId="main-chat" />
    </div>
  );
}
