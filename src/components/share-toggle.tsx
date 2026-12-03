"use client";

import { useState, useTransition } from "react";
import { Share2, Copy, Check, Link2, Link2Off, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { enableTripSharing, disableTripSharing } from "@/lib/actions";
import { shareUrl } from "@/lib/share";

export function ShareToggle({
  tripId,
  shareToken,
}: {
  tripId: string;
  shareToken: string | null;
}) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [pending, start] = useTransition();
  const [token, setToken] = useState(shareToken);

  const url =
    token && typeof window !== "undefined"
      ? shareUrl(window.location.origin, token)
      : "";

  function toggle() {
    start(async () => {
      try {
        if (token) {
          await disableTripSharing(tripId);
          setToken(null);
          toast.success("Share link revoked");
        } else {
          const next = await enableTripSharing(tripId);
          setToken(next);
          toast.success("Share link is live");
        }
      } catch {
        toast.error("Could not update sharing");
      }
    });
  }

  async function copy() {
    await navigator.clipboard.writeText(url);
    setCopied(true);
    toast.success("Link copied");
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="relative">
      <Button variant="outline" size="sm" onClick={() => setOpen((o) => !o)}>
        <Share2 className="h-4 w-4" /> Share
      </Button>
      {open && (
        <div className="absolute right-0 z-50 mt-2 w-72 rounded-lg border bg-popover p-4 text-popover-foreground shadow-lg">
          <button
            type="button"
            onClick={toggle}
            disabled={pending}
            className="flex w-full items-center justify-between rounded-md border p-3 text-left text-sm hover:bg-accent disabled:opacity-60"
          >
            <span className="flex items-center gap-2">
              {pending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : token ? (
                <Link2 className="h-4 w-4 text-primary" />
              ) : (
                <Link2Off className="h-4 w-4" />
              )}
              {pending
                ? "Updating…"
                : token
                  ? "Link sharing on — read-only"
                  : "Link sharing off — only you"}
            </span>
            <span
              className={`h-5 w-9 rounded-full p-0.5 transition-colors ${
                token ? "bg-primary" : "bg-muted"
              }`}
            >
              <span
                className={`block h-4 w-4 rounded-full bg-white transition-transform ${
                  token ? "translate-x-4" : ""
                }`}
              />
            </span>
          </button>
          {token && (
            <>
              <div className="mt-3 flex items-center gap-2">
                <input
                  readOnly
                  value={url}
                  className="flex-1 truncate rounded-md border bg-muted px-2 py-1.5 text-xs"
                />
                <Button size="icon" variant="outline" onClick={copy}>
                  {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                </Button>
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                Anyone with this link can view the itinerary. Turn it off to
                revoke access.
              </p>
            </>
          )}
        </div>
      )}
    </div>
  );
}
