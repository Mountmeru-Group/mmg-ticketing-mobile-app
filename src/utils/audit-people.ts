// The audit log's People tab and one person's activity (2026-12-03, ADMIN only; Ronit's brief of that day): both built
// from AUD-1 alone, and nothing else. Pure. What AUD-1 can tell (web source 7df97c8):
// - Every entry names its actor: the `actorId` column and `actor { id, displayName, email }` (auditLog.controller.ts:58).
//   Both are null for the auto-close job and for a user since deleted (onDelete: SetNull, schema.prisma:588).
// - `actorId` is a server-side filter (auditLog.controller.ts:7, :37). It is in the source, NOT in the backend team's
//   written contract (2026-11-05), and nobody has seen it work on a live server. So the person screen checks every
//   entry it gets back (auditActorFilterIgnored) and, if the server ignored it, filters on the phone and says so.
// - Only ticket, comment and attachment actions are logged (AuditAction, schema.prisma:71-81). No sign-ins, devices or
//   installs: nothing here counts or shows them.
//
// THE PEOPLE TAB groups the entries the log already holds (useAuditLog: the pages loaded so far, 500 at most). That is
// never "everyone": someone who did nothing in those entries is not in them. So the line at the top ALWAYS says how many
// entries the list comes from, with the real number (auditPeopleCoverageText), and nothing loads more by itself.
//
// WORDS. Action names are the audit log's own (auditActionLabel); this file has none of its own.
import type { AuditLogEntry } from '@/types';
import { auditActionLabel, auditDate, auditDatesLabel, auditDayKey, type AuditLogFilters } from './audit-log';
import { formatCount, formatDisplayName, formatRelativeShort } from './format';

// ── Who an entry is by ───────────────────────────────────────

/** The entry's person: its `actorId`, else its `actor.id`; null for the auto-close job or a deleted user. */
export function auditActorId(entry: Pick<AuditLogEntry, 'actorId' | 'actor'> | null | undefined): string | null {
  if (typeof entry?.actorId === 'string' && entry.actorId) return entry.actorId;
  const id = entry?.actor?.id;
  return typeof id === 'string' && id ? id : null;
}

/** A person's name as the audit log's card writes it (formatDisplayName), else their email, else a stand-in. */
export function auditPersonName(actor: { displayName?: string | null; email?: string | null } | null | undefined): string {
  return formatDisplayName(actor?.displayName) || actor?.email || 'Name not given';
}

const timeOf = (entry: AuditLogEntry): number => auditDate(entry.createdAt)?.getTime() ?? Number.NEGATIVE_INFINITY;

// ── The People tab ───────────────────────────────────────────

export interface AuditPersonRow {
  /** AUD-1 `actorId`: what the person screen asks the server for. */
  id: string;
  /** As shown: auditPersonName(actor). */
  name: string;
  /** As sent (`actor.displayName`), for the person screen's route. */
  displayName: string;
  email: string | null;
  /** Their entries among those held. */
  actions: number;
  /** Their newest entry among those held: what they last did, and when. */
  latest: AuditLogEntry;
}

export interface AuditPeople {
  /** One row per person, most recent activity first. */
  people: AuditPersonRow[];
  /** Entries with no person (the auto-close job, or a user since deleted): in no row. */
  withoutPerson: number;
}

/**
 * The entries held, grouped by person: one row per `actorId`, with how many entries are theirs and the newest of them.
 * Sorted by most recent activity (ties: by name, then id, so the order never jumps). An entry with no person is in no
 * row; it is counted in `withoutPerson`, so the rows and that count add up to every entry held.
 */
export function auditPeople(entries: readonly AuditLogEntry[]): AuditPeople {
  const rows = new Map<string, AuditPersonRow>();
  let withoutPerson = 0;
  for (const entry of entries) {
    if (!entry) continue;
    const id = auditActorId(entry);
    if (id === null) {
      withoutPerson += 1;
      continue;
    }
    const row = rows.get(id);
    if (!row) {
      rows.set(id, {
        id,
        name: auditPersonName(entry.actor),
        displayName: entry.actor?.displayName ?? '',
        email: entry.actor?.email || null,
        actions: 1,
        latest: entry,
      });
      continue;
    }
    row.actions += 1;
    // Strictly newer only: on a tie the server's order (newest first) keeps the one it listed first.
    if (timeOf(entry) > timeOf(row.latest)) row.latest = entry;
  }
  const people = [...rows.values()].sort(
    (a, b) => timeOf(b.latest) - timeOf(a.latest) || a.name.localeCompare(b.name) || a.id.localeCompare(b.id),
  );
  return { people, withoutPerson };
}

/** "Status Changed on #10482 · 2h ago": the audit log's label, the ticket when there is one, then when. */
export function auditLastActionText(entry: AuditLogEntry, now: number = Date.now()): string {
  const number = entry.ticket?.ticketNumber;
  const what = `${auditActionLabel(entry.action)}${typeof number === 'number' ? ` on #${number}` : ''}`;
  return auditDate(entry.createdAt) ? `${what} · ${formatRelativeShort(entry.createdAt, now)}` : what;
}

/** "14 actions", "1 action". */
export function auditActionsText(n: number): string {
  return `${formatCount(n)} ${n === 1 ? 'action' : 'actions'}`;
}

/**
 * THE line at the top of the People tab, always shown, never dismissible: "From the last 150 log entries. Someone who has
 * done nothing recently will not appear." `held` is the real number of entries the list was built from.
 */
export function auditPeopleCoverageText(held: number): string {
  return `From the last ${formatCount(held)} log ${held === 1 ? 'entry' : 'entries'}. Someone who has done nothing recently will not appear.`;
}

/** The footer: "12 people in these entries". */
export function auditPeopleCountText(people: number): string {
  return `${formatCount(people)} ${people === 1 ? 'person' : 'people'} in these entries`;
}

/** Under the footer, when some entries have no person, so the rows' counts are seen not to add up to every entry. */
export function auditWithoutPersonText(n: number): string {
  return n === 1
    ? '1 entry with no person (an automatic close, or a deleted user) is not counted.'
    : `${formatCount(n)} entries with no person (automatic closes, or deleted users) are not counted.`;
}

/**
 * The People tab's one way to hold more entries, a button that says how many it asks for: a page (`pageSize`), or fewer
 * when the server's total says fewer are left. Nothing loads more by itself.
 */
export function auditLoadMoreText(held: number, total: number | undefined, pageSize: number): string {
  const next = total !== undefined && total > held ? Math.min(pageSize, total - held) : pageSize;
  return `Load the next ${formatCount(next)} ${next === 1 ? 'entry' : 'entries'}`;
}

// ── One person ───────────────────────────────────────────────

/** The person screen's AUD-1 filters: the log's own, as they were, with this person as `actorId`. */
export function auditPersonFilters(filters: AuditLogFilters, person: { id: string; displayName: string }): AuditLogFilters {
  return { ...filters, person: { id: person.id, displayName: person.displayName } };
}

/**
 * True when AUD-1 ignored `actorId`: with the filter applied every entry is that person's, so one entry by anyone else
 * (or by no one) means the server sent the log unfiltered. The same check as a ticket number with no ticket (05 B.40).
 */
export function auditActorFilterIgnored(entries: readonly AuditLogEntry[], actorId: string): boolean {
  return entries.some((entry) => auditActorId(entry) !== actorId);
}

/** This person's entries among those held, in the server's order. */
export function auditEntriesBy(entries: readonly AuditLogEntry[], actorId: string): AuditLogEntry[] {
  return entries.filter((entry) => auditActorId(entry) === actorId);
}

/** Days active: the DISTINCT days, on the phone's calendar, among these entries. Not the number of entries. */
export function auditDaysActive(entries: readonly AuditLogEntry[]): number {
  const days = new Set<string>();
  for (const entry of entries) {
    const d = auditDate(entry?.createdAt);
    if (d) days.add(auditDayKey(d));
  }
  return days.size;
}

/** "Last active 2h ago", from their newest entry held; null when none has a readable date. */
export function auditLastActiveText(entries: readonly AuditLogEntry[], now: number = Date.now()): string | null {
  let newest: AuditLogEntry | null = null;
  for (const entry of entries) {
    if (!entry || !auditDate(entry.createdAt)) continue;
    if (!newest || timeOf(entry) > timeOf(newest)) newest = entry;
  }
  return newest ? `Last active ${formatRelativeShort(newest.createdAt, now)}` : null;
}

/** What the counts cover: the log's filters as their chips name them, "Last 30 days · Commented · #10482". */
export function auditScopeText(filters: AuditLogFilters, now: Date = new Date()): string {
  return [
    auditDatesLabel(filters.dates, now),
    filters.action ? auditActionLabel(filters.action) : null,
    filters.entityType,
    filters.ticketNumber !== null ? `#${filters.ticketNumber}` : null,
  ].filter(Boolean).join(' · ');
}

export interface AuditPersonCounts {
  /** Their entries under these filters. */
  actions: number;
  /** Distinct local days among the entries held. */
  daysActive: number;
  /** Under the two counts whenever they do not cover all of it; null when they do. */
  note: string | null;
}

/**
 * The person screen's two counts, both from entries.
 * - The server filtered (`serverFiltered`): Actions is AUD-1's `total` for this person, the count of their entries
 *   under these filters. Days active counts the entries held, so while more pages are left (or the 500 cap stopped the
 *   list) the note says how many it counted.
 * - The server ignored `actorId`: both count only their entries among the `logHeld` log entries held, and the note
 *   says so. Never shown as their whole history.
 */
export function auditPersonCounts(s: {
  /** Their entries held. */
  held: readonly AuditLogEntry[];
  serverFiltered: boolean;
  /** AUD-1's `total` for the request (theirs when the server filtered). */
  total: number | undefined;
  /** Every entry held, theirs or not (only differs when the server ignored the filter). */
  logHeld: number;
  /** The 500-entry cap stopped the list (useAuditLog). */
  capped: boolean;
}): AuditPersonCounts {
  const daysActive = auditDaysActive(s.held);
  const n = s.held.length;
  if (!s.serverFiltered) {
    return {
      actions: n,
      daysActive,
      note:
        `Counted on this phone, from the last ${formatCount(s.logHeld)} log ${s.logHeld === 1 ? 'entry' : 'entries'}: ` +
        'the Service Desk did not filter them by person. This is not their full history.',
    };
  }
  const actions = s.total ?? n;
  if (n >= actions) return { actions, daysActive, note: null };
  return {
    actions,
    daysActive,
    note: s.capped
      ? `Days active counts the first ${formatCount(n)} of their ${formatCount(actions)} entries.`
      : `Days active counts the ${formatCount(n)} of their ${formatCount(actions)} entries loaded so far. Scroll down to load more.`,
  };
}
