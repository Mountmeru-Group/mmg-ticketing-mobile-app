// The audit log's People tab (2026-12-03, ADMIN only; UI-STANDARDS.md §20.2). The entries the log already holds, grouped
// by person (utils/audit-people.ts auditPeople): initials, name, what they last did and when, how many actions. Most
// recent activity first. Tapping a row opens that person's activity (AuditPersonScreen).
// - THE COVERAGE LINE, pinned above the list, always, not dismissible: "From the last N log entries. Someone who has
//   done nothing recently will not appear." N is the number of entries held (the log's own pages, 500 at most). A list
//   that looks complete and is not would be worse than no list.
// - The footer: "N people in these entries", and how many entries have no person, when some do.
// - Nothing loads more by itself (no onEndReached). One button asks for the next page and says how many entries; the
//   line above then gives the new N. The Entries tab shares these pages: scrolling it also widens this list.
// - The date filter is the log's own (the Dates chip above); this tab adds no filter.
import Ionicons from '@expo/vector-icons/Ionicons';
import { FlashList } from '@shopify/flash-list';
import { memo, useCallback, type ReactElement } from 'react';
import { ActivityIndicator, Pressable, Text, View, type RefreshControlProps } from 'react-native';

import { EmptyState, ListEntry, NO_SCROLL_ANCHOR, PersonAvatar, PressableCard } from '@/components';
import { colors } from '@/theme';
import type { AuditLogEntry } from '@/types';
import {
  auditActionsText, auditLastActionText, auditLoadMoreText, auditPeopleCountText, auditPeopleCoverageText,
  auditWithoutPersonText, type AuditPeople, type AuditPersonRow,
} from '@/utils/audit-people';

const rowKey = (row: AuditPersonRow) => row.id;

export function AuditPeopleList({
  entries, people, total, pageSize, hasMore, capped, loading, failed, offline, filtered, onLoadMore, onOpenPerson,
  refreshControl, contentStyle,
}: {
  /** The entries the log holds (useAuditLog), the ones grouped. */
  entries: readonly AuditLogEntry[];
  people: AuditPeople;
  /** AUD-1's total for the log's filters. */
  total: number | undefined;
  /** The log's page size: what the button asks for. */
  pageSize: number;
  hasMore: boolean;
  capped: boolean;
  loading: boolean;
  failed: boolean;
  offline: boolean;
  /** Any of the log's filters is on (for the empty state's words). */
  filtered: boolean;
  onLoadMore: () => void;
  onOpenPerson: (row: AuditPersonRow) => void;
  refreshControl: ReactElement<RefreshControlProps>;
  contentStyle: { paddingTop: number; paddingBottom: number; flexGrow: number };
}) {
  const renderItem = useCallback(
    ({ item, index }: { item: AuditPersonRow; index: number }) => (
      <ListEntry index={index}>
        <PersonRow row={item} onOpen={onOpenPerson} />
      </ListEntry>
    ),
    [onOpenPerson],
  );

  return (
    <View className="flex-1">
      <AuditPeopleCoverageLine held={entries.length} />
      <FlashList
        data={people.people}
        keyExtractor={rowKey}
        renderItem={renderItem}
        maintainVisibleContentPosition={NO_SCROLL_ANCHOR}
        contentContainerStyle={contentStyle}
        refreshControl={refreshControl}
        ListEmptyComponent={
          <EmptyState
            illustration="empty"
            title="No people in these entries"
            message={
              entries.length > 0
                ? 'Every entry here was made automatically, or by someone since deleted.'
                : filtered
                  ? 'No entries match these filters. Try fewer filters. Pull down to refresh.'
                  : 'Ticket changes, replies and files will appear here as they happen. Pull down to refresh.'
            }
          />
        }
        ListFooterComponent={
          <PeopleFooter
            people={people.people.length}
            withoutPerson={people.withoutPerson}
            held={entries.length}
            total={total}
            pageSize={pageSize}
            hasMore={hasMore}
            capped={capped}
            loading={loading}
            failed={failed}
            offline={offline}
            onLoadMore={onLoadMore}
          />
        }
      />
    </View>
  );
}

/** The line at the top, in the informational tone (an info icon, gray-700). Always there; nothing closes it. */
export function AuditPeopleCoverageLine({ held }: { held: number }) {
  return (
    <View
      accessible
      accessibilityRole="text"
      className="flex-row items-start border-b border-border bg-white px-4 py-2"
    >
      <Ionicons name="information-circle-outline" size={16} color={colors.text.secondary} style={{ marginTop: 1 }} />
      <Text className="ml-2 flex-1 text-xs text-gray-700">{auditPeopleCoverageText(held)}</Text>
    </View>
  );
}

const PersonRow = memo(function PersonRow({ row, onOpen }: { row: AuditPersonRow; onOpen: (row: AuditPersonRow) => void }) {
  const last = auditLastActionText(row.latest);
  const actions = auditActionsText(row.actions);
  return (
    <PressableCard
      accessibilityRole="button"
      accessibilityLabel={`${row.name}, ${last}, ${actions}`}
      accessibilityHint="Opens their activity"
      onPress={() => onOpen(row)}
      className="mx-4 mb-2 flex-row items-center rounded-xl border border-border bg-white px-4 py-3"
    >
      <PersonAvatar name={row.name} />
      <View className="ml-3 flex-1">
        <Text className="text-base font-semibold text-gray-900" numberOfLines={1}>
          {row.name}
        </Text>
        <Text className="mt-0.5 text-sm text-gray-700" numberOfLines={1}>
          {last}
        </Text>
        <Text className="mt-0.5 text-xs text-gray-500">{actions}</Text>
      </View>
      <Ionicons name="chevron-forward" size={18} color={colors.text.muted} />
    </PressableCard>
  );
});

function PeopleFooter({
  people, withoutPerson, held, total, pageSize, hasMore, capped, loading, failed, offline, onLoadMore,
}: {
  people: number;
  withoutPerson: number;
  held: number;
  total: number | undefined;
  pageSize: number;
  hasMore: boolean;
  capped: boolean;
  loading: boolean;
  failed: boolean;
  offline: boolean;
  onLoadMore: () => void;
}) {
  let more: ReactElement | null = null;
  if (loading) {
    more = (
      <View className="mt-3 min-h-11 flex-row items-center justify-center">
        <ActivityIndicator color={colors.primary} />
        <Text className="ml-2 text-sm text-gray-500">Loading more…</Text>
      </View>
    );
  } else if (hasMore && offline) {
    more = <Text className="mt-3 text-center text-xs text-gray-500">More entries can load when you reconnect.</Text>;
  } else if (hasMore) {
    more = (
      <Pressable
        accessibilityRole="button"
        onPress={onLoadMore}
        className="mt-3 min-h-11 items-center justify-center rounded-lg border border-gray-300 bg-white px-4 active:bg-gray-50"
      >
        {failed ? <Text className="text-xs text-red-700">Couldn't load more entries.</Text> : null}
        <Text className="text-sm font-semibold text-blue-700">
          {failed ? 'Tap to retry' : auditLoadMoreText(held, total, pageSize)}
        </Text>
      </Pressable>
    );
  } else if (capped) {
    more = (
      <Text className="mt-3 text-center text-xs text-gray-500">
        {`Showing the first ${held}${total !== undefined ? ` of ${total}` : ''} — search or filter to narrow`}
      </Text>
    );
  }
  if (people === 0 && withoutPerson === 0 && !more) return null;
  return (
    <View className="px-4 py-4">
      {people > 0 ? <Text className="text-center text-xs text-gray-500">{auditPeopleCountText(people)}</Text> : null}
      {withoutPerson > 0 ? (
        <Text className="mt-1 text-center text-xs text-gray-500">{auditWithoutPersonText(withoutPerson)}</Text>
      ) : null}
      {more}
    </View>
  );
}
