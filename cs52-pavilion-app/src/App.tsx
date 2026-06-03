import { useState } from "react";
import VendorDetailPage from "./components/VendorDetailPage";
import MessagingPage from "./chat/MessagingPage";
import FloatingChatWidget from "./components/FloatingChatWidget";
import LandingPage from "./components/LandingPage";
import type { Id } from "../convex/_generated/dataModel";

type SelectedUser = {
  _id: Id<"users">;
  name: string;
  email: string;
  avatarUrl?: string;
  username?: string;
  userRole?: "vendor" | "buyer";
};

function UserBadge({
  user,
  onSwitch,
}: {
  user: SelectedUser;
  onSwitch: () => void;
}) {
  return (
    <div
      style={{
        position: "fixed",
        top: 14,
        right: 16,
        zIndex: 500,
        display: "flex",
        alignItems: "center",
        gap: 12,
        background: "#fff",
        border: "1.5px solid #e5e7eb",
        borderRadius: 12,
        padding: "9px 12px",
        boxShadow: "0 2px 12px rgba(0,0,0,0.09)",
      }}
    >
      <div style={{ display: "flex", alignItems: "baseline", gap: 6 }}>
        <span style={{ fontSize: 12, fontWeight: 600, color: "#6b7280" }}>
          Current user:
        </span>
        <span style={{ fontSize: 14, fontWeight: 700, color: "#111827" }}>
          {user.name}
        </span>
      </div>

      <div style={{ width: 1, height: 22, background: "#e5e7eb" }} />

      <button
        type="button"
        onClick={onSwitch}
        title="Switch user"
        style={{
          border: "none",
          background: "transparent",
          cursor: "pointer",
          padding: "4px 6px",
          borderRadius: 6,
          color: "#6366f1",
          fontSize: 13,
          fontWeight: 600,
          transition: "color 0.12s",
        }}
        onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.color = "#4f46e5"; }}
        onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.color = "#6366f1"; }}
      >
        Switch
      </button>
    </div>
  );
}

function App() {
  const [selectedUser, setSelectedUser] = useState<SelectedUser | null>(null);
  const [screen, setScreen] = useState<"vendor" | "chat">("vendor");
  const [activeChatConversationId, setActiveChatConversationId] = useState<Id<"conversations"> | null>(null);
  const [pendingChatUserId, setPendingChatUserId] = useState<Id<"users"> | null>(null);
  const [widgetConvId, setWidgetConvId] = useState<Id<"conversations"> | null>(null);
  const [chatWidgetOpen, setChatWidgetOpen] = useState(false);

  const handleSelectUser = (user: SelectedUser) => {
    setSelectedUser(user);
    setScreen("vendor");
    setActiveChatConversationId(null);
    setPendingChatUserId(null);
    setWidgetConvId(null);
    setChatWidgetOpen(false);
  };

  const handleSwitchUser = () => {
    setSelectedUser(null);
    setScreen("vendor");
    setActiveChatConversationId(null);
    setPendingChatUserId(null);
    setWidgetConvId(null);
    setChatWidgetOpen(false);
  };

  const handleCollapseToMain = (convId: Id<"conversations">) => {
    setActiveChatConversationId(convId);
    setPendingChatUserId(null);
    setWidgetConvId(convId);
    setChatWidgetOpen(true);
    setScreen("vendor");
  };

  const handleOpenVendorChat = (otherUserId: Id<"users">) => {
    if (!selectedUser) return;
    setActiveChatConversationId(null);
    setPendingChatUserId(otherUserId);
    setWidgetConvId(null);
    setChatWidgetOpen(false);
    setScreen("chat");
  };

  const handleChatConversationCreated = (conversationId: Id<"conversations">) => {
    setActiveChatConversationId(conversationId);
    setPendingChatUserId(null);
  };

  if (!selectedUser) {
    return <LandingPage onSelectUser={handleSelectUser} />;
  }

  if (screen === "chat") {
    return (
      <div className="app-chat-screen">
        <header className="app-chat-header">
          <button
            type="button"
            className="app-back-button"
            onClick={() => setScreen("vendor")}
          >
            ← Back to vendor
          </button>
        </header>
        <UserBadge user={selectedUser} onSwitch={handleSwitchUser} />
        <MessagingPage
          onCollapseToMain={handleCollapseToMain}
          currentUserId={selectedUser._id}
          initialConversationId={activeChatConversationId}
          pendingRecipientId={pendingChatUserId}
          onConversationCreated={handleChatConversationCreated}
        />
      </div>
    );
  }

  return (
    <>
      <VendorDetailPage onOpenChat={handleOpenVendorChat} />
      <UserBadge user={selectedUser} onSwitch={handleSwitchUser} />
      <FloatingChatWidget
        isOpen={chatWidgetOpen}
        onToggle={() => setChatWidgetOpen((o) => !o)}
        onOpenFullChat={() => {
          setChatWidgetOpen(false);
          setPendingChatUserId(null);
          setActiveChatConversationId(widgetConvId);
          setScreen("chat");
        }}
        initialConvId={widgetConvId}
        currentUserId={selectedUser._id}
      />
    </>
  );
}

export default App;
