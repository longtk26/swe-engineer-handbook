"use server";

import { updateTag } from "next/cache";
import { API_URL, HANDBOOK_TAG } from "@/features/handbook/api/handbook-api";
import { isReviewEnabled } from "../lib/review-enabled";
import type { TCommentStatus, TFixer, TFixJob, TFixMode, TNewComment, TReviewComment, TReviewResult, TReviewState } from "../types";

// The comment agent runs claude and agy for Ask and Fix (F10): make run and make fe start it on this machine.
const AGENT_URL = process.env.REVIEW_AGENT_URL ?? "http://127.0.0.1:8767";
const NO_AGENT = "The comment agent isn't running, so claude and agy can't answer here. make run starts it, or run make review-agent.";

// The browser talks only to this site: these actions call the API's review routes on the server.

async function call<T>(method: string, path: string, body?: unknown): Promise<TReviewResult<T>> {
  if (!isReviewEnabled()) return { ok: false, error: "Review is off. Start the site with make run, or make be and make fe." };
  try {
    const response = await fetch(`${API_URL}/api/v1/review${path}`, {
      method,
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: "no-store",
    });
    if (response.status === 204) return { ok: true, data: undefined as T };
    const data: unknown = await response.json().catch(() => null);
    if (!response.ok) {
      const message = (data as { message?: string } | null)?.message;
      return { ok: false, error: message ?? `The API answered ${response.status}.` };
    }
    return { ok: true, data: data as T };
  } catch {
    return { ok: false, error: "Can't reach the API. Is make be or make run still going?" };
  }
}

const query = (path: string) => `path=${encodeURIComponent(path)}`;

export async function loadReview(path: string): Promise<TReviewResult<TReviewState>> {
  return call<TReviewState>("GET", `/page?${query(path)}`);
}

/** A counter the API raises whenever a page or a comment file changes, from the site or from an agent. */
export async function loadReviewVersion(): Promise<TReviewResult<number>> {
  const result = await call<{ version: number }>("GET", "/version");
  return result.ok ? { ok: true, data: result.data.version } : result;
}

export async function approvePage(path: string): Promise<TReviewResult<{ status: string }>> {
  const result = await call<{ status: string }>("POST", "/approve", { path });
  if (result.ok) updateTag(HANDBOOK_TAG);
  return result;
}

export async function addComment(path: string, comment: TNewComment): Promise<TReviewResult<TReviewComment>> {
  return call<TReviewComment>("POST", "/comments", { path, ...comment });
}

export async function setCommentStatus(
  path: string,
  id: string,
  status: TCommentStatus,
): Promise<TReviewResult<TReviewComment>> {
  return call<TReviewComment>("PATCH", `/comments/${encodeURIComponent(id)}`, { path, status });
}

export async function deleteComment(path: string, id: string): Promise<TReviewResult<void>> {
  return call<void>("DELETE", `/comments/${encodeURIComponent(id)}?${query(path)}`);
}

/** Re-renders the current page from fresh Markdown, after claude or agy changed it. */
export async function reloadContent(): Promise<void> {
  if (isReviewEnabled()) updateTag(HANDBOOK_TAG);
}

async function agent<T>(method: string, path: string, body?: unknown): Promise<TReviewResult<T>> {
  if (!isReviewEnabled()) return { ok: false, error: "Review is off." };
  try {
    const response = await fetch(`${AGENT_URL}${path}`, {
      method,
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: "no-store",
    });
    const data: unknown = await response.json().catch(() => null);
    if (!response.ok) return { ok: false, error: (data as { detail?: string } | null)?.detail ?? `The comment agent answered ${response.status}.` };
    return { ok: true, data: data as T };
  } catch {
    return { ok: false, error: NO_AGENT };
  }
}

/** Which CLIs can fix comments here, and the current or last fixing run. */
export async function loadFixer(): Promise<TReviewResult<TFixer>> {
  const [status, job] = await Promise.all([
    agent<{ brains: string[]; default_brain: string }>("GET", "/api/status"),
    agent<TFixJob>("GET", "/api/review/fix"),
  ]);
  if (!status.ok) return status;
  if (!job.ok) return job;
  return { ok: true, data: { job: job.data, brains: status.data.brains, defaultBrain: status.data.default_brain } };
}

/** Asks claude or agy to answer (mode "answer") or to change the page ("fix"): one comment, or every open one. */
export async function startFix(path: string, brain: string, mode: TFixMode, comment = ""): Promise<TReviewResult<TFixJob>> {
  return agent<TFixJob>("POST", "/api/review/fix", { path, brain, mode, comment });
}

/** The owner's follow-up in a comment's conversation; it reopens a resolved comment. */
export async function addMessage(path: string, id: string, text: string): Promise<TReviewResult<TReviewComment>> {
  return call<TReviewComment>("POST", `/comments/${encodeURIComponent(id)}/messages`, { path, by: "owner", text });
}
