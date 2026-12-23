"use client";

import ChatPanel from "../components/ChatPanel";

export default function ChatPage() {
  return (
    <div className="h-[calc(100vh-80px)] md:h-[88vh] ">
      <ChatPanel conversationId="main-chat" />
    </div>
  );
}
