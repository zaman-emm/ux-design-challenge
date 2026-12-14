import {
  ChevronDown,
  ChevronRight,
  FileText,
  Library,
  ListTree,
  MessageCircle,
  Minimize2,
  MoreHorizontal,
  Paperclip,
  Pencil,
  Plus,
  Search,
  Send,
} from 'lucide-react';
import { type ReactNode, useLayoutEffect, useRef, useState } from 'react';
import type { AgentStep, AgentTurn } from '@/data/types';

/**
 * The agent in full-screen mode, as it looks in the product: a conversation, the person's
 * request, the agent's steps and reply, then whatever it proposed, with the message box at the
 * bottom.
 *
 * Shared by both views. Put your proposal UI in `children`; it renders where the agent's
 * proposal card sits in the conversation.
 */
export function AgentFrame({ turn, children }: { turn: AgentTurn; children: ReactNode }) {
  // Like the real chat, open scrolled to the newest message.
  const scroller = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight });
  }, []);

  return (
    <div className="flex h-full flex-col bg-background">
      <TopBar />
      <div ref={scroller} className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto flex max-w-6xl flex-col gap-5 px-6 py-6">
          <UserMessage text={turn.request} />
          <Steps steps={turn.steps} />
          <p
            className="text-sm leading-relaxed text-foreground [&_strong]:font-semibold"
            // Safe: the HTML is our own mock data.
            dangerouslySetInnerHTML={{ __html: turn.replyHtml }}
          />
          {children}
        </div>
      </div>
      <Composer />
    </div>
  );
}

function TopBar() {
  return (
    <div className="flex h-11 flex-shrink-0 items-center justify-between border-b px-6">
      <div className="flex items-center gap-4 text-sm">
        <span className="inline-flex items-center gap-1.5">
          <MessageCircle className="h-3.5 w-3.5" aria-hidden />
          New Conversation
          <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" aria-hidden />
        </span>
        <Plus className="h-4 w-4" aria-hidden />
      </div>
      <span className="inline-flex items-center gap-1.5 text-sm">
        <Minimize2 className="h-3.5 w-3.5" aria-hidden />
        Exit full screen
      </span>
    </div>
  );
}

function UserMessage({ text }: { text: string }) {
  return (
    <div className="flex justify-end">
      <div className="max-w-[44rem] rounded-2xl bg-muted px-3.5 py-2.5 text-sm leading-relaxed">
        {text}
      </div>
    </div>
  );
}

const STEP_ICONS: Record<AgentStep['icon'], typeof Search> = {
  structure: ListTree,
  search: Search,
  page: FileText,
  edit: Pencil,
};

/** The agent's working steps, collapsed once it has replied. */
function Steps({ steps }: { steps: AgentStep[] }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="flex flex-col gap-2.5">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="inline-flex w-fit items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
      >
        {open ? (
          <ChevronDown className="h-3.5 w-3.5" aria-hidden />
        ) : (
          <ChevronRight className="h-3.5 w-3.5" aria-hidden />
        )}
        {steps.length} steps
      </button>
      {open &&
        steps.map((step) => {
          const Icon = STEP_ICONS[step.icon];
          return (
            <div key={step.label} className="flex items-center gap-2.5 text-sm">
              <Icon className="h-3.5 w-3.5 text-muted-foreground" aria-hidden />
              <span className="flex-1">{step.label}</span>
              {step.detail && (
                <span className="text-xs text-muted-foreground">· {step.detail}</span>
              )}
            </div>
          );
        })}
    </div>
  );
}

/** The message box. Inert in this exercise. */
function Composer() {
  return (
    <div className="flex-shrink-0 px-6 pt-1 pb-3">
      {/* Chat width, not page width: a message box reads as one, and lines stay short. */}
      <div className="mx-auto max-w-3xl rounded-2xl border bg-background px-4 pt-2.5 pb-2 shadow-[0_1px_2px_rgb(0_0_0/0.04),0_4px_16px_rgb(0_0_0/0.04)]">
        <p className="px-0.5 text-sm text-muted-foreground">
          Ask Bevel or describe what you need. Type @ to reference items.
        </p>
        <div className="mt-2 flex items-center justify-between">
          <div className="flex items-center gap-4 text-xs">
            <span className="inline-flex items-center gap-1.5">
              <Library className="h-3.5 w-3.5" aria-hidden />
              Prompt Library
              <span className="rounded bg-border px-1 text-[10px] tabular-nums">9</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Paperclip className="h-3.5 w-3.5" aria-hidden />
              Attach
            </span>
            <MoreHorizontal className="h-4 w-4" aria-hidden />
          </div>
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-muted text-muted-foreground">
            <Send className="h-3.5 w-3.5" aria-hidden />
          </span>
        </div>
      </div>
    </div>
  );
}
