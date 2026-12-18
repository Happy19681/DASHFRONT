import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router";
import { ArrowUp, Check, MessageCircle, Pencil, Search, Send, Trash2, X } from "lucide-react";
import { apiRequest } from "@/lib/api";

function initials(name = "") {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0] ?? "").join("").toUpperCase() || "?";
}

function formatTime(value) {
  if (!value) return "";
  return new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" }).format(new Date(value));
}

function MessagesPage() {
  const [conversations, setConversations] = useState([]);
  const [selectedId, setSelectedId] = useState("");
  const [customer, setCustomer] = useState(null);
  const [messages, setMessages] = useState([]);
  const [search, setSearch] = useState("");
  const [draft, setDraft] = useState("");
  const [editingId, setEditingId] = useState("");
  const [editingBody, setEditingBody] = useState("");
  const [loadingConversations, setLoadingConversations] = useState(true);
  const [loadingThread, setLoadingThread] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  async function refreshConversations() {
    const result = await apiRequest("/messages/conversations");
    setConversations(result.conversations);
    return result.conversations;
  }

  useEffect(() => {
    let active = true;
    apiRequest("/messages/conversations")
      .then((result) => {
        if (!active) return;
        setConversations(result.conversations);
        const firstCustomerId = result.conversations[0]?.customerId ?? "";
        if (firstCustomerId) setLoadingThread(true);
        setSelectedId((current) => current || firstCustomerId);
      })
      .catch((requestError) => { if (active) setError(requestError.message); })
      .finally(() => { if (active) setLoadingConversations(false); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!selectedId) return undefined;
    let active = true;
    apiRequest(`/messages/${selectedId}`)
      .then((result) => {
        if (!active) return;
        setCustomer(result.customer);
        setMessages(result.messages);
        setConversations((current) => current.map((conversation) =>
          conversation.customerId === selectedId ? { ...conversation, unreadCount: 0 } : conversation,
        ));
        setError("");
      })
      .catch((requestError) => { if (active) setError(requestError.message); })
      .finally(() => { if (active) setLoadingThread(false); });
    return () => { active = false; };
  }, [selectedId]);

  const visibleConversations = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return conversations;
    return conversations.filter((conversation) =>
      `${conversation.name} ${conversation.email} ${conversation.lastMessage}`.toLowerCase().includes(query),
    );
  }, [conversations, search]);

  async function sendMessage(event) {
    event.preventDefault();
    if (!selectedId || !draft.trim() || sending) return;
    setSending(true);
    setError("");
    try {
      const result = await apiRequest(`/messages/${selectedId}`, {
        method: "POST",
        body: JSON.stringify({ body: draft.trim() }),
      });
      setMessages((current) => [...current, result.message]);
      setDraft("");
      setConversations((current) => current.map((conversation) => conversation.customerId === selectedId
        ? { ...conversation, lastMessage: result.message.body, lastSender: "admin", updatedAt: result.message.createdAt }
        : conversation,
      ).sort((first, second) => second.updatedAt.localeCompare(first.updatedAt)));
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSending(false);
    }
  }

  async function saveMessageEdit(messageId) {
    if (!editingBody.trim()) return;
    try {
      const result = await apiRequest(`/messages/${selectedId}/${messageId}`, {
        method: "PATCH",
        body: JSON.stringify({ body: editingBody.trim() }),
      });
      setMessages((current) => current.map((message) => message.id === messageId ? result.message : message));
      setEditingId("");
      setEditingBody("");
      await refreshConversations();
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  async function deleteMessage(messageId) {
    if (!window.confirm("Delete this message?")) return;
    try {
      await apiRequest(`/messages/${selectedId}/${messageId}`, { method: "DELETE" });
      setMessages((current) => current.filter((message) => message.id !== messageId));
      await refreshConversations();
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  return (
    <main className="w-full p-4 md:p-6">
      <div className="mb-4">
        <p className="mb-1 text-xs text-muted-foreground">Inbox</p>
        <h1 className="text-2xl font-semibold tracking-tight">Messages</h1>
        <p className="mt-1 text-sm text-muted-foreground">Customer conversations in one place.</p>
      </div>
      {error && <p className="mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{error}</p>}
      <section className="grid h-[min(720px,calc(100svh-190px))] min-h-[480px] overflow-hidden rounded-2xl border border-border bg-card shadow-sm md:grid-cols-[300px_minmax(0,1fr)]">
        <aside aria-label="Customer conversations" className="flex min-h-0 flex-col border-b border-border md:border-r md:border-b-0">
          <div className="border-b border-border p-4">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold">Inbox</h2>
              <span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">{conversations.length}</span>
            </div>
            <label className="flex h-9 items-center gap-2 rounded-lg border border-border bg-background px-3 text-muted-foreground">
              <Search aria-hidden="true" size={15} />
              <input aria-label="Search conversations" className="min-w-0 flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground" onChange={(event) => setSearch(event.target.value)} placeholder="Search customers" value={search} />
            </label>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto">
            {loadingConversations && <p className="p-5 text-sm text-muted-foreground">Loading conversations…</p>}
            {!loadingConversations && conversations.length === 0 && (
              <div className="p-5 text-sm text-muted-foreground">
                Add a customer profile to start a conversation. <Link className="font-medium text-foreground underline" to="/customers">Open customers</Link>
              </div>
            )}
            {visibleConversations.map((conversation) => (
              <button aria-current={selectedId === conversation.customerId ? "true" : undefined} className={`flex w-full items-center gap-3 border-b border-border px-4 py-3 text-left transition-colors hover:bg-muted/70 ${selectedId === conversation.customerId ? "bg-muted" : ""}`} key={conversation.customerId} onClick={() => { if (selectedId === conversation.customerId) return; setCustomer(null); setMessages([]); setLoadingThread(true); setSelectedId(conversation.customerId); }} type="button">
                <span className="grid size-11 shrink-0 place-items-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">{initials(conversation.name)}</span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center justify-between gap-2">
                    <span className="truncate text-sm font-medium">{conversation.name}</span>
                    <span className="shrink-0 text-[10px] text-muted-foreground">{formatTime(conversation.updatedAt)}</span>
                  </span>
                  <span className="mt-1 flex items-center gap-1 truncate text-xs text-muted-foreground">
                    {conversation.lastSender === "admin" && <span>You:</span>}{conversation.lastMessage}
                  </span>
                </span>
                {conversation.unreadCount > 0 && <span className="grid size-5 shrink-0 place-items-center rounded-full bg-blue-600 text-[10px] font-semibold text-white">{conversation.unreadCount}</span>}
              </button>
            ))}
            {!loadingConversations && conversations.length > 0 && visibleConversations.length === 0 && <p className="p-5 text-sm text-muted-foreground">No customers match that search.</p>}
          </div>
        </aside>

        <section aria-label={customer ? `Conversation with ${customer.name}` : "Conversation"} className="flex min-h-0 flex-col">
          {customer ? (
            <>
              <header className="flex items-center gap-3 border-b border-border px-4 py-3 md:px-6">
                <span className="grid size-10 place-items-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">{initials(customer.name)}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold">{customer.name}</span>
                  <span className="block truncate text-xs text-muted-foreground">{customer.email || customer.phone || "Customer"}</span>
                </span>
                <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-700">{customer.status ?? "Active"}</span>
              </header>
              <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto bg-muted/30 px-4 py-5 md:px-8">
                {loadingThread && <p className="text-center text-xs text-muted-foreground">Loading messages…</p>}
                {!loadingThread && messages.length === 0 && (
                  <div className="m-auto max-w-sm text-center">
                    <span className="mx-auto mb-3 grid size-12 place-items-center rounded-full bg-card text-muted-foreground shadow-sm"><MessageCircle size={20} /></span>
                    <h3 className="text-sm font-semibold">Start a conversation</h3>
                    <p className="mt-1 text-xs leading-5 text-muted-foreground">Send {customer.name.split(" ")[0]} a message to begin this thread.</p>
                  </div>
                )}
                {messages.map((message) => {
                  const isAdmin = message.sender === "admin";
                  const isEditing = editingId === message.id;
                  return (
                    <article className={`group flex max-w-[88%] items-end gap-2 ${isAdmin ? "ml-auto flex-row-reverse" : ""}`} key={message.id}>
                      {!isAdmin && <span aria-hidden="true" className="grid size-7 shrink-0 place-items-center rounded-full bg-primary text-[9px] font-semibold text-primary-foreground">{initials(customer.name)}</span>}
                      <div className={`min-w-0 rounded-2xl px-3.5 py-2.5 shadow-sm ${isAdmin ? "rounded-br-md bg-primary text-primary-foreground" : "rounded-bl-md border border-border bg-card"}`}>
                        {isEditing ? (
                          <div className="min-w-[220px]">
                            <textarea aria-label="Edit message" className="min-h-20 w-full resize-y rounded-lg border border-border bg-background p-2 text-sm text-foreground outline-none" onChange={(event) => setEditingBody(event.target.value)} value={editingBody} />
                            <div className="mt-2 flex justify-end gap-2">
                              <button aria-label="Cancel edit" className="rounded p-1 text-current opacity-70 hover:opacity-100" onClick={() => setEditingId("")} type="button"><X size={15} /></button>
                              <button aria-label="Save edit" className="rounded p-1 text-current hover:opacity-80" onClick={() => saveMessageEdit(message.id)} type="button"><Check size={15} /></button>
                            </div>
                          </div>
                        ) : (
                          <>
                            <p className="whitespace-pre-wrap break-words text-sm leading-5">{message.body}</p>
                            <div className={`mt-1 flex items-center gap-1 text-[10px] ${isAdmin ? "justify-end text-primary-foreground/70" : "text-muted-foreground"}`}>
                              {formatTime(message.createdAt)}{isAdmin && <Check aria-label="Sent" size={12} />}
                            </div>
                          </>
                        )}
                      </div>
                      {isAdmin && !isEditing && (
                        <div className="mb-1 flex opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
                          <button aria-label="Edit message" className="grid size-7 place-items-center rounded-md text-muted-foreground hover:bg-muted" onClick={() => { setEditingId(message.id); setEditingBody(message.body); }} type="button"><Pencil size={13} /></button>
                          <button aria-label="Delete message" className="grid size-7 place-items-center rounded-md text-muted-foreground hover:bg-red-50 hover:text-red-600" onClick={() => deleteMessage(message.id)} type="button"><Trash2 size={13} /></button>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
              <form className="border-t border-border p-3 md:px-5 md:py-4" onSubmit={sendMessage}>
                <label className="sr-only" htmlFor="message-compose">Write a message</label>
                <div className="flex items-end gap-2 rounded-2xl border border-border bg-background p-2">
                  <textarea className="max-h-32 min-h-10 flex-1 resize-y bg-transparent px-2 py-2 text-sm text-foreground outline-none placeholder:text-muted-foreground" id="message-compose" onChange={(event) => setDraft(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); event.currentTarget.form?.requestSubmit(); } }} placeholder="Write a message…" value={draft} />
                  <button aria-label="Send message" className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground transition-opacity hover:opacity-80 disabled:cursor-not-allowed disabled:opacity-40" disabled={!draft.trim() || sending} type="submit">{sending ? <ArrowUp className="animate-pulse" size={17} /> : <Send size={16} />}</button>
                </div>
                <p className="mt-1.5 px-2 text-[10px] text-muted-foreground">Press Enter to send · Shift + Enter for a new line</p>
              </form>
            </>
          ) : (
            <div className="grid flex-1 place-items-center p-8 text-center">
              <div><span className="mx-auto mb-3 grid size-14 place-items-center rounded-full bg-muted text-muted-foreground"><MessageCircle size={23} /></span><h2 className="text-base font-semibold">Your messages</h2><p className="mt-1 max-w-xs text-sm text-muted-foreground">Choose a customer conversation to read and reply.</p></div>
            </div>
          )}
        </section>
      </section>
    </main>
  );
}

export default MessagesPage;
