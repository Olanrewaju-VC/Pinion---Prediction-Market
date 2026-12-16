"use client";
import { SignInButton } from "@clerk/nextjs";
import { useConvexAuth, useMutation, useQuery } from "convex/react";
import { useState } from "react";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";

const ago = (ms: number) => {
  const s = Math.max(1, Math.round((Date.now() - ms) / 1000));
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)}m`;
  if (s < 86400) return `${Math.floor(s / 3600)}h`;
  return `${Math.floor(s / 86400)}d`;
};
const field = "w-full min-h-[40px] rounded-md bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant/60 dark:border-dark-outline-variant/60 px-gutter-md py-gutter-sm font-body text-body-md resize-none";

function Composer({ eventSymbol, parentId, onDone, autoFocus }: { eventSymbol: string; parentId?: Id<"comments">; onDone?: () => void; autoFocus?: boolean }) {
  const post = useMutation(api.comments.post);
  const [text, setText] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  async function send() {
    setBusy(true);
    setErr(null);
    try {
      await post({ eventSymbol, body: text, parentId });
      setText("");
      onDone?.();
    } catch (e) {
      setErr(e instanceof Error ? e.message.split("\n")[0]!.replace(/^.*Error: /, "") : "Could not post");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="flex flex-col gap-gutter-xs">
      <textarea autoFocus={autoFocus} rows={parentId ? 2 : 3} maxLength={500} value={text} onChange={(e) => setText(e.target.value)} placeholder={parentId ? "Write a reply" : "Add a comment"} aria-label={parentId ? "Reply" : "Comment"} className={field} />
      <div className="flex items-center justify-between gap-gutter-md">
        <span role="alert" className="font-label text-label-md text-light-error dark:text-dark-error">{err}</span>
        <div className="flex items-center gap-gutter-sm">
          <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">{text.length}/500</span>
          {onDone && <button onClick={onDone} className="min-h-[32px] px-gutter-md font-label text-label-md">Cancel</button>}
          <button disabled={busy || text.trim().length === 0} onClick={send} className="press min-h-[32px] px-gutter-lg rounded-md bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-md disabled:opacity-50">{parentId ? "Reply" : "Post"}</button>
        </div>
      </div>
    </div>
  );
}

export function Comments({ eventSymbol }: { eventSymbol: string }) {
  const { isAuthenticated } = useConvexAuth();
  const rows = useQuery(api.comments.list, { eventSymbol });
  const remove = useMutation(api.comments.remove);
  const [replyTo, setReplyTo] = useState<Id<"comments"> | null>(null);
  const tops = (rows ?? []).filter((c) => !c.parentId);
  const repliesOf = (id: Id<"comments">) => (rows ?? []).filter((c) => c.parentId === id).reverse();

  const Item = ({ c, reply = false }: { c: NonNullable<typeof rows>[number]; reply?: boolean }) => (
    <li className={`flex flex-col gap-gutter-xs ${reply ? "" : ""}`}>
      <div className="flex items-baseline gap-gutter-sm">
        <span className="font-label text-label-lg">{c.author}</span>
        <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">{ago(c.createdAt)}</span>
      </div>
      <p className="font-body text-body-md whitespace-pre-wrap break-words">{c.body}</p>
      <div className="flex gap-gutter-md font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
        {isAuthenticated && <button onClick={() => setReplyTo(replyTo === (c.parentId ?? c._id) ? null : (c.parentId ?? c._id))} className="min-h-[28px] hover:text-light-primary dark:hover:text-dark-primary">Reply</button>}
        {c.mine && <button onClick={() => remove({ commentId: c._id })} className="min-h-[28px] hover:text-light-error dark:hover:text-dark-error">Delete</button>}
      </div>
    </li>
  );

  return (
    <section aria-label="Comments" className="flex flex-col gap-gutter-md">
      <h2 className="font-headline text-headline-sm">Comments{rows ? ` (${rows.length})` : ""}</h2>
      {isAuthenticated ? (
        <Composer eventSymbol={eventSymbol} />
      ) : (
        <SignInButton mode="modal">
          <button className="self-start min-h-[36px] px-gutter-lg rounded-md border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-lg">Sign in to comment</button>
        </SignInButton>
      )}
      {rows === undefined ? null : tops.length === 0 ? (
        <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">No comments yet. Start the conversation.</p>
      ) : (
        <ul className="flex flex-col gap-gutter-lg">
          {tops.map((c) => (
            <li key={c._id} className="flex flex-col gap-gutter-sm">
              <ul><Item c={c} /></ul>
              {(repliesOf(c._id).length > 0 || replyTo === c._id) && (
                <ul className="ml-gutter-lg pl-gutter-lg border-l border-light-outline-variant/50 dark:border-dark-outline-variant/50 flex flex-col gap-gutter-md">
                  {repliesOf(c._id).map((r) => <Item key={r._id} c={r} reply />)}
                  {replyTo === c._id && <li><Composer eventSymbol={eventSymbol} parentId={c._id} onDone={() => setReplyTo(null)} autoFocus /></li>}
                </ul>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
