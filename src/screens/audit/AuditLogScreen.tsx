// M20 Audit log (G8, ADMIN only): AUD-1, newest first. The web portal's /audit-log table, as cards for a 390 dp phone.
// Web and server behaviour, with sources: docs/G8-WEB-AUDIT.md.
// - Gate: the route (the Audit stack: this screen and one person's activity) is registered for ADMIN alone
//   (utils/permissions.ts canViewAuditLog, drawerRoutes), useAuditLog sends AUD-1 for ADMIN only, and the server answers
//   403 to every other role (auditLog.router.ts:8).
// - Two tabs under the header (2026-12-03, UI-STANDARDS.md §20): Entries, the log as it was, and People, the same
//   entries grouped by person (./AuditPeopleList.tsx). One query and one set of filters serve both; tapping a person
//   opens their activity (./AuditPersonScreen.tsx, AUD-1 with actorId).
// - Entries: a heading per day ("Today", "Yesterday", "Mon 02 Nov 2026"), then one card per entry: the action pill, the
//   entity and time, the ticket number (a link, through the deep-link resolver), the person and their email, and the
//   details in a tinted box (utils/audit-log.ts formatAuditDetails). Never the IP address the row carries.
//   The card is components/AuditEntryCard.tsx, shared with the person screen's timeline.
// - Filters: every one is a server-side AUD-1 param (the backend team's written contract, 2026-11-05), and they combine
//   in one request (auditLog.controller.ts:7-49):
//     Ticket      → ticketNumber=<n>, typed in the search box; the server finds the ticket. A number with no ticket
//                   filters nothing server-side, so the app spots that and says "No ticket #n" (05 B.40)
//     Action      → action=<AuditAction> (exact)
//     Dates       → dateFrom / dateTo: whole days on the phone's calendar, sent as their first and last instants
//     Entity type → entityType=Ticket | Comment | Attachment (exact match)
//     Person      → actorId=<user id>, picked with USR-3 (active users only); in the source, not the written contract
//   There is no free-text filter: filtering a page on the device would show a partial answer as if it were the whole one.
// - Memory: capped at 500 entries (useAuditLog), with the ticket list's "search or filter to narrow" footer.
// - No polling; pull-to-refresh reloads the first page only. Entries loads more as it scrolls; People only on its button.
import Ionicons from '@expo/vector-icons/Ionicons';
import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { FlashList } from '@shopify/flash-list';
import { useCallback, useMemo, useState, type ReactNode } from 'react';
import { Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AUDIT_PAGE_SIZE } from '@/api/auditLog.api';
import { useIsOffline } from '@/api/network';
import {
  AuditEntryCard, EmptyState, ErrorState, FilterChip, ListEntry, ListEntryScope, LoadingSkeleton, NO_SCROLL_ANCHOR,
  OfflineBanner, OfflineState, OptionSheet, PersonPickerSheet, QueryBanner, ScreenHeader, SearchField, type Person,
  type SheetOption,
} from '@/components';
import { useAuditLog } from '@/hooks';
import { openTicketLinkInApp } from '@/navigation/navigationRef';
import { useAuthStore } from '@/store/auth.store';
import { colors, palette } from '@/theme';
import type { AuditAction, AuditStackScreenProps, UserRole } from '@/types';
import {
  AUDIT_ACTIONS, AUDIT_ACTION_LABELS, AUDIT_DATE_PRESETS, AUDIT_ENTITY_TYPES, NO_AUDIT_FILTERS, activeAuditFilterCount,
  auditDatesLabel, auditListRows, auditPresetDays, auditPresetOf, parseAuditTicketNumber, withAuditDay,
  type AuditDatePreset, type AuditEntityType, type AuditListRow, type AuditLogFilters,
} from '@/utils/audit-log';
import { auditPeople, type AuditPersonRow } from '@/utils/audit-people';
import { notify } from '@/utils/dialogs';
import { formatCount, formatDisplayName } from '@/utils/format';
import { canViewAuditLog } from '@/utils/permissions';
import { DUE_DATE_MIN, dateFromDay, dayFromDate } from '@/utils/tasks';
import { AuditListFooter } from './AuditListFooter';
import { AuditPeopleList } from './AuditPeopleList';

const ALL_TYPES = '__ALL__';
const ALL_ACTIONS = '__ALL__';
/** USR-3 for every role: anyone can appear in the log, requesters included. */
const EVERY_ROLE: readonly UserRole[] = [];

const ENTITY_DESCRIPTIONS: Record<AuditEntityType, string> = {
  Ticket: 'Created, changed, assigned, status changes (not automatic closes)',
  Comment: 'Public replies and private notes',
  Attachment: 'Files added',
};
const ENTITY_OPTIONS: readonly SheetOption<string>[] = [
  { value: ALL_TYPES, label: 'All types' },
  ...AUDIT_ENTITY_TYPES.map((t) => ({ value: t, label: t, description: ENTITY_DESCRIPTIONS[t] })),
];

/** Written by no server code today (docs/G8-WEB-AUDIT.md §8): offered, because the enum has them, but said so. */
const UNWRITTEN_ACTIONS: ReadonlySet<AuditAction> = new Set<AuditAction>(['DELETED', 'SLA_BREACHED', 'ESCALATED']);
const ACTION_OPTIONS: readonly SheetOption<string>[] = [
  { value: ALL_ACTIONS, label: 'All actions' },
  ...AUDIT_ACTIONS.map((a) => ({
    value: a,
    label: AUDIT_ACTION_LABELS[a],
    description: UNWRITTEN_ACTIONS.has(a) ? 'Not written by the Service Desk today' : undefined,
  })),
];

/** Dates: the quick spans, then a day picked by hand for either end. */
type DatesChoice = AuditDatePreset | 'pick-from' | 'pick-to';

/** The two tabs under the header (2026-12-03): the log's entries, and the same entries by person. */
type AuditView = 'entries' | 'people';
const VIEW_LABELS: Record<AuditView, string> = { entries: 'Entries', people: 'People' };

const rowKey = (row: AuditListRow) => row.key;
const rowType = (row: AuditListRow) => row.kind;

function countText(n: number): string {
  return `${formatCount(n)} ${n === 1 ? 'entry' : 'entries'}`;
}

export function AuditLogScreen({ navigation }: AuditStackScreenProps<'AuditLogHome'>) {
  const insets = useSafeAreaInsets();
  const role = useAuthStore((s) => s.user?.role) ?? 'END_USER';
  const offline = useIsOffline();

  const [filters, setFilters] = useState<AuditLogFilters>(NO_AUDIT_FILTERS);
  const [searchText, setSearchText] = useState('');
  // The search box holds something that is not a ticket number.
  const [invalidSearch, setInvalidSearch] = useState(false);
  const [sheet, setSheet] = useState<'action' | 'dates' | 'entity' | 'person' | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [view, setView] = useState<AuditView>('entries');

  const list = useAuditLog(filters);
  const { refreshFirstPage, fetchNextPage, hasNextPage, isFetchingNextPage, isFetchNextPageError } = list;
  const hasData = list.data !== undefined;
  const rows = useMemo(() => auditListRows(list.entries), [list.entries]);
  // People: the entries held, grouped by person. Nothing more is fetched for it.
  const people = useMemo(() => auditPeople(list.entries), [list.entries]);
  const activeCount = activeAuditFilterCount(filters);

  const onRefresh = useCallback(async () => {
    if (offline) return;
    setRefreshing(true);
    try {
      await refreshFirstPage();
    } finally {
      setRefreshing(false);
    }
  }, [offline, refreshFirstPage]);

  // Guarded as the ticket list's: the 500-entry cap ends hasNextPage, so nothing loads past it.
  const loadMore = useCallback(() => {
    if (hasNextPage && !isFetchingNextPage && !isFetchNextPageError && !refreshing && !offline) void fetchNextPage();
  }, [hasNextPage, isFetchingNextPage, isFetchNextPageError, refreshing, offline, fetchNextPage]);

  // ── Ticket search: the number goes to the server as ticketNumber ─────
  const clearTicket = () => {
    setSearchText('');
    setInvalidSearch(false);
    setFilters((f) => (f.ticketNumber !== null ? { ...f, ticketNumber: null } : f));
  };
  const onChangeSearch = (text: string) => {
    setSearchText(text);
    if (invalidSearch) setInvalidSearch(false);
  };
  const submitSearch = () => {
    const text = searchText.trim();
    if (!text) {
      clearTicket();
      return;
    }
    const ticketNumber = parseAuditTicketNumber(text);
    setInvalidSearch(ticketNumber === null);
    if (ticketNumber !== null) setFilters((f) => (f.ticketNumber === ticketNumber ? f : { ...f, ticketNumber }));
  };

  // ── Dates: a quick span, or either end picked in the system date dialog (Android) ─────
  const pickDay = (end: 'from' | 'to') => {
    const current = filters.dates[end];
    DateTimePickerAndroid.open({
      value: (current ? dateFromDay(current) : null) ?? new Date(),
      mode: 'date',
      minimumDate: DUE_DATE_MIN,
      // Nothing is logged in the future.
      maximumDate: new Date(),
      onValueChange: (_event, date) => setFilters((f) => ({ ...f, dates: withAuditDay(f.dates, end, dayFromDate(date)) })),
      onError: () => notify("Couldn't open the date picker."),
    });
  };
  const pickDates = (choice: DatesChoice) => {
    if (choice === 'pick-from' || choice === 'pick-to') {
      pickDay(choice === 'pick-from' ? 'from' : 'to');
      return;
    }
    setFilters((f) => ({ ...f, dates: auditPresetDays(choice) }));
  };
  const dateOptions: readonly SheetOption<DatesChoice>[] = [
    ...AUDIT_DATE_PRESETS,
    { value: 'pick-from', label: 'From a day…', description: filters.dates.from ? auditDatesLabel({ from: filters.dates.from, to: null }) : undefined },
    { value: 'pick-to', label: 'Until a day…', description: filters.dates.to ? auditDatesLabel({ from: null, to: filters.dates.to }) : undefined },
  ];

  const clearAll = () => {
    clearTicket();
    setFilters(NO_AUDIT_FILTERS);
  };

  const personOptions = useMemo(
    () => (filters.person ? [{ key: 'anyone', label: 'Anyone', onPress: () => {
      setFilters((f) => ({ ...f, person: null }));
      setSheet(null);
    } }] : []),
    [filters.person],
  );
  const pickPerson = useCallback((p: Person) => {
    setFilters((f) => ({ ...f, person: { id: p.id, displayName: p.displayName } }));
    setSheet(null);
  }, []);

  const openTicket = useCallback((link: string) => {
    openTicketLinkInApp(link);
  }, []);

  // One person's activity: AUD-1 with their actorId and these filters as they are now.
  const openPerson = useCallback(
    (row: AuditPersonRow) =>
      navigation.navigate('AuditPerson', { person: { id: row.id, displayName: row.displayName, email: row.email }, filters }),
    [navigation, filters],
  );

  const renderItem = useCallback(
    ({ item, index }: { item: AuditListRow; index: number }) =>
      item.kind === 'day' ? (
        <Text accessibilityRole="header" className="px-4 pb-2 pt-1 text-xs font-semibold uppercase tracking-wide text-gray-500">
          {item.label}
        </Text>
      ) : (
        <ListEntry index={index}>
          <AuditEntryCard entry={item.entry} onOpenTicket={openTicket} />
        </ListEntry>
      ),
    [openTicket],
  );

  const contentStyle = useMemo(() => ({ paddingTop: 12, paddingBottom: insets.bottom + 24, flexGrow: 1 }), [insets.bottom]);
  const refreshControl = <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} />;

  // Unreachable for anyone else (the route is not registered for them); kept so this screen can never send AUD-1 or
  // show the log to a role the server would refuse.
  if (!canViewAuditLog(role)) {
    return (
      <View className="flex-1 bg-gray-50">
        <ScreenHeader title="Audit log" variant="back" />
        <EmptyState icon="lock-closed-outline" title="Admins only" message="The audit log is available to administrators." />
      </View>
    );
  }

  let content: ReactNode;
  if (!hasData && list.fetchStatus === 'paused') {
    content = <OfflineState what="The audit log" />;
  } else if (list.isPending && !hasData) {
    content = <LoadingSkeleton variant="audit" rows={4} />;
  } else if (list.isError && !hasData) {
    content = <ErrorState error={list.error} title="Couldn't load the audit log" onRetry={() => void list.refetch()} />;
  } else if (view === 'people') {
    content = (
      <AuditPeopleList
        entries={list.entries}
        people={people}
        total={list.total}
        pageSize={AUDIT_PAGE_SIZE}
        hasMore={!!hasNextPage}
        capped={list.capped}
        loading={isFetchingNextPage}
        failed={isFetchNextPageError && !offline}
        offline={offline}
        filtered={activeCount > 0}
        onLoadMore={() => {
          if (!isFetchingNextPage && !refreshing && !offline) void fetchNextPage();
        }}
        onOpenPerson={openPerson}
        refreshControl={refreshControl}
        contentStyle={contentStyle}
      />
    );
  } else {
    content = (
      <FlashList
        data={rows}
        keyExtractor={rowKey}
        getItemType={rowType}
        renderItem={renderItem}
        onEndReached={loadMore}
        onEndReachedThreshold={0.4}
        maintainVisibleContentPosition={NO_SCROLL_ANCHOR}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={contentStyle}
        refreshControl={refreshControl}
        ListEmptyComponent={
          list.ticketMissing && filters.ticketNumber !== null ? (
            <EmptyState
              illustration="empty"
              title={`No ticket #${filters.ticketNumber}`}
              message="The Service Desk has no ticket with that number. Check it and search again."
              actionLabel="Clear the ticket filter"
              onAction={clearTicket}
            />
          ) : activeCount > 0 ? (
            <EmptyState
              illustration="empty"
              title="No entries match these filters"
              message="Every filter applies at once. Try fewer filters. Pull down to refresh."
              actionLabel="Clear all filters"
              onAction={clearAll}
            />
          ) : (
            <EmptyState
              illustration="empty"
              title="No audit entries yet"
              message="Ticket changes, replies and files will appear here as they happen. Pull down to refresh."
            />
          )
        }
        ListFooterComponent={
          <AuditListFooter
            count={list.entries.length}
            total={list.total}
            capped={list.capped}
            loading={isFetchingNextPage}
            failed={isFetchNextPageError && !offline}
            hasMore={!!hasNextPage}
            offline={offline}
            onRetry={() => void fetchNextPage()}
          />
        }
      />
    );
  }

  return (
    <View className="flex-1 bg-gray-50">
      <ScreenHeader title="Audit log" variant="back" />
      <OfflineBanner />

      <View className="border-b border-border bg-white px-4 py-2">
        <ViewTabs view={view} onSelect={setView} />
        <SearchField
          value={searchText}
          onChangeText={onChangeSearch}
          onClear={clearTicket}
          onSubmitEditing={submitSearch}
          returnKeyType="search"
          placeholder="Ticket number, e.g. 1234"
          accessibilityLabel="Filter by ticket number"
        />
        <SearchLine invalid={invalidSearch} missingTicket={list.ticketMissing ? filters.ticketNumber : null} />

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          className="mt-2"
          contentContainerClassName="gap-2 py-1"
          keyboardShouldPersistTaps="handled"
        >
          {filters.ticketNumber !== null ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Ticket #${filters.ticketNumber}. Clear the ticket filter`}
              onPress={clearTicket}
              hitSlop={4}
              className="h-9 flex-row items-center rounded-full border border-primary bg-primary px-3 active:opacity-80"
            >
              <Ionicons name="ticket-outline" size={14} color={colors.primaryForeground} />
              <Text className="ml-1 text-sm font-medium text-primary-foreground">#{filters.ticketNumber}</Text>
              <Ionicons name="close" size={14} color={colors.primaryForeground} style={{ marginLeft: 4 }} />
            </Pressable>
          ) : null}
          <FilterChip
            role="button"
            icon="flash-outline"
            label={filters.action ? AUDIT_ACTION_LABELS[filters.action] : 'All actions'}
            active={!!filters.action}
            onPress={() => setSheet('action')}
          />
          <FilterChip
            role="button"
            icon="calendar-outline"
            label={auditDatesLabel(filters.dates)}
            active={!!(filters.dates.from || filters.dates.to)}
            onPress={() => setSheet('dates')}
          />
          <FilterChip
            role="button"
            icon="pricetag-outline"
            label={filters.entityType ?? 'All types'}
            active={!!filters.entityType}
            onPress={() => setSheet('entity')}
          />
          <FilterChip
            role="button"
            icon="person-outline"
            label={filters.person ? formatDisplayName(filters.person.displayName) || 'Person' : 'Person'}
            active={!!filters.person}
            onPress={() => setSheet('person')}
          />
        </ScrollView>

        <View className="mt-1 min-h-9 flex-row items-center">
          <Text className="flex-1 text-xs text-gray-500">{list.total !== undefined ? countText(list.total) : ' '}</Text>
          {activeCount > 0 ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Clear all filters"
              onPress={clearAll}
              className="min-h-11 justify-center pl-3 active:opacity-60"
            >
              <Text className="text-sm font-medium text-blue-700">Clear all</Text>
            </Pressable>
          ) : null}
        </View>
      </View>

      <QueryBanner error={isFetchNextPageError ? null : list.error} hasData={hasData} onRetry={() => void onRefresh()} />

      <ListEntryScope>{content}</ListEntryScope>

      <OptionSheet
        visible={sheet === 'action'}
        title="Action"
        options={ACTION_OPTIONS}
        selected={filters.action ?? ALL_ACTIONS}
        onSelect={(value) => setFilters((f) => ({ ...f, action: value === ALL_ACTIONS ? null : (value as AuditAction) }))}
        onClose={() => setSheet(null)}
      />
      <OptionSheet
        visible={sheet === 'dates'}
        title="Dates"
        options={dateOptions}
        selected={auditPresetOf(filters.dates)}
        onSelect={pickDates}
        onClose={() => setSheet(null)}
      />
      <OptionSheet
        visible={sheet === 'entity'}
        title="Entity type"
        options={ENTITY_OPTIONS}
        selected={filters.entityType ?? ALL_TYPES}
        onSelect={(value) =>
          setFilters((f) => ({ ...f, entityType: value === ALL_TYPES ? null : (value as AuditEntityType) }))
        }
        onClose={() => setSheet(null)}
      />
      <PersonPickerSheet
        visible={sheet === 'person'}
        title="Person"
        searchRoles={EVERY_ROLE}
        extraOptions={personOptions}
        onPick={pickPerson}
        onClose={() => setSheet(null)}
      />
    </View>
  );
}

/** Under the search box: why the search text is not used, or that the number names no ticket. */
function SearchLine({ invalid, missingTicket }: { invalid: boolean; missingTicket: number | null }) {
  if (!invalid && missingTicket === null) return null;
  const text = invalid
    ? 'Search takes a ticket number, like 1234. To see one person’s entries, tap Person.'
    : `No ticket #${missingTicket}.`;
  const error = !invalid;
  return (
    <View accessibilityRole={error ? 'alert' : undefined} accessibilityLiveRegion="polite" className="mt-2 flex-row items-start">
      <Ionicons
        name={error ? 'alert-circle' : 'information-circle-outline'}
        size={16}
        color={error ? palette.red[700] : colors.text.secondary}
      />
      <Text className={`ml-1.5 flex-1 text-xs ${error ? 'text-red-700' : 'text-gray-500'}`}>{text}</Text>
    </View>
  );
}

/**
 * Entries | People: the segmented control (UI-STANDARDS S5, as ticket detail's tabs): 44 dp tabs on a grey track, the
 * active one white. The filters below apply to both.
 */
function ViewTabs({ view, onSelect }: { view: AuditView; onSelect: (view: AuditView) => void }) {
  return (
    <View className="mb-2 flex-row rounded-xl bg-gray-200 p-1" accessibilityRole="tablist">
      {(Object.keys(VIEW_LABELS) as AuditView[]).map((v) => {
        const active = v === view;
        return (
          <Pressable
            key={v}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            onPress={() => onSelect(v)}
            className={`min-h-11 flex-1 items-center justify-center rounded-lg px-1 ${active ? 'bg-white' : 'active:bg-white/60'}`}
          >
            <Text className={`text-center text-sm ${active ? 'font-semibold text-gray-900' : 'font-medium text-gray-700'}`}>
              {VIEW_LABELS[v]}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
