// One person's activity (2026-12-03, ADMIN only; UI-STANDARDS.md §20.3), opened from the audit log's People tab.
// - THE SOURCE: AUD-1 with `actorId` (the person tapped) and the log's other filters as they were (auditPersonFilters),
//   through the log's own hook (useAuditLog: ADMIN only, 50 a page, capped at 500, loaded as it scrolls). `actorId` is
//   in the web source (auditLog.controller.ts:7, :37), not in the backend team's written contract, and was never seen
//   live: so every entry that comes back is checked (auditActorFilterIgnored). If one is someone else's, the server did
//   not filter: the screen keeps only this person's entries among those held, loads nothing more, and says so under
//   the counts. A filtered page is never shown as their full history.
// - The header: initials, name, when they were last active (their newest entry), what the counts cover (the log's
//   filters, as their chips name them), then two counts, both from entries (auditPersonCounts): Actions and Days active
//   (distinct days on the phone's calendar). A line under them whenever they do not cover everything.
// - Below: their activity as a timeline, newest first, under the audit log's day headings. Each entry is the audit
//   log's OWN card (components/AuditEntryCard.tsx): the same pill, labels, ticket link and details, without the name.
// - Nothing about sign-ins, devices or installs: the audit log has none of them, so nothing stands in for them either.
import Ionicons from '@expo/vector-icons/Ionicons';
import { FlashList } from '@shopify/flash-list';
import { useCallback, useMemo, useState, type ReactNode } from 'react';
import { RefreshControl, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useIsOffline } from '@/api/network';
import {
  AuditEntryCard, EmptyState, ErrorState, ListEntry, ListEntryScope, LoadingSkeleton, NO_SCROLL_ANCHOR, OfflineBanner,
  OfflineState, PersonAvatar, QueryBanner, ScreenHeader,
} from '@/components';
import { useAuditLog } from '@/hooks';
import { openTicketLinkInApp } from '@/navigation/navigationRef';
import { useAuthStore } from '@/store/auth.store';
import { colors } from '@/theme';
import type { AuditStackScreenProps } from '@/types';
import { auditListRows, type AuditListRow } from '@/utils/audit-log';
import {
  auditActorFilterIgnored, auditEntriesBy, auditLastActiveText, auditPersonCounts, auditPersonFilters, auditPersonName,
  auditScopeText, type AuditPersonCounts,
} from '@/utils/audit-people';
import { formatCount } from '@/utils/format';
import { canViewAuditLog } from '@/utils/permissions';
import { AuditListFooter } from './AuditListFooter';

const rowKey = (row: AuditListRow) => row.key;
const rowType = (row: AuditListRow) => row.kind;

export function AuditPersonScreen({ route }: AuditStackScreenProps<'AuditPerson'>) {
  const insets = useSafeAreaInsets();
  const role = useAuthStore((s) => s.user?.role) ?? 'END_USER';
  const offline = useIsOffline();
  const { person, filters } = route.params;
  const [refreshing, setRefreshing] = useState(false);

  const personFilters = useMemo(() => auditPersonFilters(filters, person), [filters, person]);
  const list = useAuditLog(personFilters);
  const { refreshFirstPage, fetchNextPage, hasNextPage, isFetchingNextPage, isFetchNextPageError } = list;
  const hasData = list.data !== undefined;

  // Did the server apply actorId? One entry by anyone else says it did not.
  const ignored = useMemo(() => auditActorFilterIgnored(list.entries, person.id), [list.entries, person.id]);
  const held = useMemo(() => (ignored ? auditEntriesBy(list.entries, person.id) : list.entries), [ignored, list.entries, person.id]);
  const rows = useMemo(() => auditListRows(held), [held]);
  const counts = auditPersonCounts({
    held, serverFiltered: !ignored, total: list.total, logHeld: list.entries.length, capped: list.capped,
  });

  const onRefresh = useCallback(async () => {
    if (offline) return;
    setRefreshing(true);
    try {
      await refreshFirstPage();
    } finally {
      setRefreshing(false);
    }
  }, [offline, refreshFirstPage]);

  // Loads as it scrolls, as the log does, but only while the server is filtering: an unfiltered log is not paged
  // through on the phone to find someone.
  const loadMore = useCallback(() => {
    if (!ignored && hasNextPage && !isFetchingNextPage && !isFetchNextPageError && !refreshing && !offline) void fetchNextPage();
  }, [ignored, hasNextPage, isFetchingNextPage, isFetchNextPageError, refreshing, offline, fetchNextPage]);

  const openTicket = useCallback((link: string) => {
    openTicketLinkInApp(link);
  }, []);

  const renderItem = useCallback(
    ({ item, index }: { item: AuditListRow; index: number }) =>
      item.kind === 'day' ? (
        <Text accessibilityRole="header" className="px-4 pb-2 pt-1 text-xs font-semibold uppercase tracking-wide text-gray-500">
          {item.label}
        </Text>
      ) : (
        <ListEntry index={index}>
          {/* The timeline: a rail with a dot, then the audit log's own card for the entry. */}
          <View className="flex-row px-4">
            <View className="w-5 items-center" accessible={false} importantForAccessibility="no-hide-descendants">
              <View className="mt-5 h-2.5 w-2.5 rounded-full" style={{ backgroundColor: colors.auditTimeline.dot }} />
              <View className="w-0.5 flex-1" style={{ backgroundColor: colors.auditTimeline.rail }} />
            </View>
            <View className="ml-2 flex-1">
              <AuditEntryCard entry={item.entry} onOpenTicket={openTicket} showActor={false} inset={false} />
            </View>
          </View>
        </ListEntry>
      ),
    [openTicket],
  );
  const contentStyle = useMemo(() => ({ paddingTop: 12, paddingBottom: insets.bottom + 24, flexGrow: 1 }), [insets.bottom]);

  // Unreachable for anyone else (the route is not registered for them); kept so this screen can never send AUD-1 or
  // show anyone's activity to a role the server would refuse.
  if (!canViewAuditLog(role)) {
    return (
      <View className="flex-1 bg-gray-50">
        <ScreenHeader title="Audit log" variant="back" />
        <EmptyState icon="lock-closed-outline" title="Admins only" message="The audit log is available to administrators." />
      </View>
    );
  }

  const name = auditPersonName(person);
  const header = (
    <PersonHeader
      name={name}
      lastActive={hasData ? auditLastActiveText(held) : null}
      scope={auditScopeText(filters)}
      counts={hasData ? counts : null}
    />
  );

  let below: ReactNode = null;
  if (!hasData && list.fetchStatus === 'paused') below = <OfflineState what="Their activity" />;
  else if (list.isPending && !hasData) below = <LoadingSkeleton variant="audit" rows={3} />;
  else if (list.isError && !hasData) {
    below = <ErrorState error={list.error} title="Couldn't load their activity" onRetry={() => void list.refetch()} />;
  }

  return (
    <View className="flex-1 bg-gray-50">
      <ScreenHeader title={name} variant="back" />
      <OfflineBanner />
      <QueryBanner error={isFetchNextPageError ? null : list.error} hasData={hasData} onRetry={() => void onRefresh()} />
      <ListEntryScope>
        <FlashList
          data={below ? [] : rows}
          keyExtractor={rowKey}
          getItemType={rowType}
          renderItem={renderItem}
          onEndReached={loadMore}
          onEndReachedThreshold={0.4}
          maintainVisibleContentPosition={NO_SCROLL_ANCHOR}
          contentContainerStyle={contentStyle}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} />}
          ListHeaderComponent={
            <View>
              {header}
              {below}
            </View>
          }
          ListEmptyComponent={
            below ? null : <Text className="mx-4 py-6 text-center text-sm text-gray-500">Nothing by them in these entries.</Text>
          }
          ListFooterComponent={
            below || ignored ? null : (
              <AuditListFooter
                count={held.length}
                total={list.total}
                capped={list.capped}
                loading={isFetchingNextPage}
                failed={isFetchNextPageError && !offline}
                hasMore={!!hasNextPage}
                offline={offline}
                onRetry={() => void fetchNextPage()}
              />
            )
          }
        />
      </ListEntryScope>
    </View>
  );
}

/** Initials, name and last active; what the counts cover; the two counts; the line under them when they are partial. */
function PersonHeader({
  name, lastActive, scope, counts,
}: {
  name: string;
  lastActive: string | null;
  scope: string;
  counts: AuditPersonCounts | null;
}) {
  return (
    <View className="mx-4 mb-3 rounded-xl border border-border bg-white p-4">
      <View className="flex-row items-center">
        <PersonAvatar name={name} size={56} />
        <View className="ml-3 flex-1">
          <Text className="text-lg font-semibold text-gray-900" numberOfLines={2}>
            {name}
          </Text>
          {lastActive ? <Text className="text-sm text-gray-500">{lastActive}</Text> : null}
        </View>
      </View>
      {counts ? (
        <View className="mt-3">
          <Text className="mb-2 text-xs text-gray-500">{scope}</Text>
          <View className="flex-row" style={{ gap: 8 }}>
            <CountTile label="Actions" value={counts.actions} />
            <CountTile label="Days active" value={counts.daysActive} />
          </View>
          {counts.note ? (
            <View accessibilityLiveRegion="polite" className="mt-2 flex-row items-start">
              <Ionicons name="information-circle-outline" size={16} color={colors.text.secondary} style={{ marginTop: 1 }} />
              <Text className="ml-1.5 flex-1 text-xs text-gray-700">{counts.note}</Text>
            </View>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

function CountTile({ label, value }: { label: string; value: number }) {
  return (
    <View
      accessible
      accessibilityLabel={`${label}: ${formatCount(value)}`}
      className="min-h-16 flex-1 rounded-lg border border-gray-100 bg-gray-50 px-3 py-2"
    >
      <Text className="text-xs text-gray-500" numberOfLines={1}>
        {label}
      </Text>
      <Text className="mt-1 text-xl font-bold text-gray-900">{formatCount(value)}</Text>
    </View>
  );
}
