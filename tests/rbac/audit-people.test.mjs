// The audit log's People tab and one person's activity (2026-12-03, Ronit's brief), and the Analytics section removed.
// Both screens are built from AUD-1 alone. For END_USER, AGENT, triage AGENT, L2_MANAGER and ADMIN these tests pin:
//   1. reach: both screens are the Audit stack, ONE drawer route registered for ADMIN alone. React Navigation's own
//      routers refuse every way in for the other four (a nested target, a reset, a preload), a saved or stale state
//      naming either screen is rehydrated without it, and no linking config or state persistence exists;
//   2. both screens refuse to render for anyone else, after their hooks; AUD-1 goes through useAuditLog alone;
//   3. Analytics is gone: no file, import, route, row, query key, colour, store field or request; filterByText stays;
//   4. the grouping: one row per actor, the counts, most recent activity first, entries with no person in no row;
//   5. the coverage line: always rendered, with the real number of entries held; nothing loads more by itself;
//   6. days active: distinct days on the phone's calendar, not entries;
//   7. action labels: the audit log's own for every AuditAction; the person screen draws the audit log's own card;
//   8. the person screen's source: AUD-1 with actorId; if the server ignored it, filtered on the phone, said so, and no
//      more pages; the two counts and the line under them; nothing about sign-ins, devices or installs;
//   9. versionCode 10.
// What is real: permissions.ts, React Navigation's routers, the AUD-1 module and axios client, the pure rules. Faked: the
// network. Read as text: the screens and navigators, which need a phone to render.
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { beforeEach, describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { CommonActions, DrawerActions, DrawerRouter, StackActions, StackRouter } from '@react-navigation/routers';
import { AxiosHeaders } from 'axios';

import { AUDIT_PAGE_SIZE, forgetAuditLogPath, listAuditLog } from '../../src/api/auditLog.api.ts';
import { apiClient } from '../../src/api/client.ts';
import * as pagination from '../../src/api/pagination.ts';
import { queryKeys } from '../../src/hooks/queryKeys.ts';
import { useUiStore } from '../../src/store/ui.store.ts';
import { colors } from '../../src/theme/colors.ts';
import {
  AUDIT_ACTIONS, AUDIT_ACTION_LABELS, NO_AUDIT_FILTERS, auditActionLabel, auditLogQuery, auditPresetDays,
} from '../../src/utils/audit-log.ts';
import {
  auditActionsText, auditActorFilterIgnored, auditActorId, auditDaysActive, auditEntriesBy, auditLastActionText,
  auditLastActiveText, auditLoadMoreText, auditPeople, auditPeopleCountText, auditPeopleCoverageText, auditPersonCounts,
  auditPersonFilters, auditPersonName, auditScopeText, auditWithoutPersonText,
} from '../../src/utils/audit-people.ts';
import { filterByText } from '../../src/utils/option-search.ts';
import * as permissions from '../../src/utils/permissions.ts';
import { NAMES, PERSONAS, forEachPersona } from './personas.mjs';

const { canViewAuditLog, drawerItems, drawerRoutes } = permissions;

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (rel) => readFileSync(path.join(REPO, rel), 'utf8');
function files(dir, pattern) {
  return readdirSync(path.join(REPO, dir)).flatMap((entry) => {
    const rel = path.join(dir, entry).replace(/\\/g, '/');
    if (statSync(path.join(REPO, rel)).isDirectory()) return files(rel, pattern);
    return pattern.test(entry) ? [rel] : [];
  });
}
const SRC = files('src', /\.tsx?$/);
const TESTS = files('tests', /\.m?js$/);
const NON_ADMIN = NAMES.filter((name) => name !== 'ADMIN');
const ONLY_ADMIN = { END_USER: false, AGENT: false, TRIAGE_AGENT: false, L2_MANAGER: false, ADMIN: true };
const SCREENS = {
  log: 'src/screens/audit/AuditLogScreen.tsx',
  people: 'src/screens/audit/AuditPeopleList.tsx',
  person: 'src/screens/audit/AuditPersonScreen.tsx',
};
/** A file's code without its comments: what it renders and does, not what it says about itself. */
const code = (rel) => read(rel).replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

// ── Entries, as AUD-1 sends them (auditLog.controller.ts:53-66) ──

const GRACE = { id: 'u-grace', displayName: 'Grace Banda', email: 'grace.banda@example.test' };
const JUMA = { id: 'u-juma', displayName: 'juma.mwita@example.test', email: 'juma.mwita@example.test' };
const AMANI = { id: 'u-amani', displayName: 'Amani Kweka', email: 'amani.kweka@example.test' };
/** An instant on the phone's (this machine's) calendar. */
const at = (y, m, d, h = 12, min = 0) => new Date(y, m - 1, d, h, min).toISOString();
let seq = 0;
function entry(actor, createdAt, extra = {}) {
  seq += 1;
  return {
    id: `e-${seq}`, ticketId: 't-1', actorId: actor ? actor.id : null, action: 'COMMENTED', entityType: 'Comment',
    entityId: `c-${seq}`, oldValues: null, newValues: { type: 'PUBLIC' }, ipAddress: '10.0.0.1', createdAt,
    actor: actor ?? null, ticket: { id: 't-1', ticketNumber: 10482, title: 'Printer' }, ...extra,
  };
}
const NOW = new Date(2026, 11, 3, 12, 0).getTime();

// ── 1. Reach: ADMIN only, by route, nested target, reset, deep link or saved state ──

function drawerFor(role) {
  const router = DrawerRouter({ initialRouteName: 'MainTabs', backBehavior: 'fullHistory' });
  const routeNames = drawerRoutes(role);
  const options = { routeNames, routeParamList: Object.fromEntries(routeNames.map((n) => [n, undefined])), routeGetIdList: {} };
  return { router, options, state: router.getInitialState(options) };
}

const PERSON_PARAMS = { person: GRACE, filters: NO_AUDIT_FILTERS };
/** Every action that could put either screen on show: the row, a nested target, a jump, a reset, a preload. */
const ACTIONS = {
  'navigate(AuditLog › AuditLogHome) with pop, as the row': CommonActions.navigate('AuditLog', { screen: 'AuditLogHome' }, { pop: true }),
  'navigate(AuditLog › AuditPerson)': CommonActions.navigate('AuditLog', { screen: 'AuditPerson', params: PERSON_PARAMS }),
  'navigate(AuditLogHome)': CommonActions.navigate('AuditLogHome'),
  'navigate(AuditPerson)': CommonActions.navigate('AuditPerson', PERSON_PARAMS),
  'jumpTo(AuditLog › AuditPerson)': DrawerActions.jumpTo('AuditLog', { screen: 'AuditPerson', params: PERSON_PARAMS }),
  'push(AuditPerson)': StackActions.push('AuditPerson', PERSON_PARAMS),
  'replace(AuditPerson)': StackActions.replace('AuditPerson', PERSON_PARAMS),
  'preload(AuditLog › AuditPerson)': CommonActions.preload('AuditLog', { screen: 'AuditPerson', params: PERSON_PARAMS }),
  'reset to a state that contains a person': CommonActions.reset({
    index: 1,
    routes: [
      { name: 'MainTabs' },
      { name: 'AuditLog', state: { index: 1, routes: [{ name: 'AuditLogHome' }, { name: 'AuditPerson', params: PERSON_PARAMS }] } },
    ],
  }),
};
const STALE = {
  stale: true,
  index: 1,
  routes: [
    { name: 'MainTabs' },
    { name: 'AuditLog', state: { index: 1, routes: [{ name: 'AuditLogHome' }, { name: 'AuditPerson', params: PERSON_PARAMS }] } },
  ],
};

describe('Audit People and one person: reach (ADMIN only, all five roles)', () => {
  forEachPersona('the Audit stack (both screens) is registered', ONLY_ADMIN, (p) => drawerRoutes(p.role).includes('AuditLog'));
  forEachPersona('the gate both screens use', ONLY_ADMIN, (p) => canViewAuditLog(p.role));

  for (const name of NON_ADMIN) {
    test(`${name}: React Navigation's drawer router refuses every way to the log, its People tab or one person`, () => {
      const { router, options, state } = drawerFor(PERSONAS[name].role);
      for (const [label, action] of Object.entries(ACTIONS)) {
        // null = not handled: offered to the root stack (Auth, App only), unhandled there too, and dropped.
        assert.equal(router.getStateForAction(state, action, options), null, label);
      }
    });

    test(`${name}: a saved or stale navigation state with a person open is rehydrated without the Audit stack`, () => {
      const { router, options } = drawerFor(PERSONAS[name].role);
      const rehydrated = router.getRehydratedState(STALE, options);
      assert.deepEqual(rehydrated.routes.filter((r) => r.name === 'AuditLog'), []);
      assert.equal(rehydrated.routes[rehydrated.index].name, 'MainTabs');
    });
  }

  test('ADMIN: the row and a person do open (the gate is the role, not a broken route)', () => {
    const { router, options, state } = drawerFor('ADMIN');
    for (const label of ['navigate(AuditLog › AuditLogHome) with pop, as the row', 'navigate(AuditLog › AuditPerson)', 'jumpTo(AuditLog › AuditPerson)']) {
      const next = router.getStateForAction(state, ACTIONS[label], options);
      assert.ok(next, label);
      assert.equal(next.routes[next.index].name, 'AuditLog', label);
    }
    // Inside the stack (ADMIN's only): the People tab's tap pushes the person over the log, one screen per person.
    const stack = StackRouter({ initialRouteName: 'AuditLogHome' });
    const routeNames = ['AuditLogHome', 'AuditPerson'];
    const stackOptions = {
      routeNames,
      routeParamList: { AuditLogHome: undefined, AuditPerson: undefined },
      routeGetIdList: { AuditPerson: ({ params }) => params.person.id },
    };
    const home = stack.getInitialState(stackOptions);
    const grace = stack.getStateForAction(home, CommonActions.navigate('AuditPerson', PERSON_PARAMS), stackOptions);
    assert.deepEqual(grace.routes.map((r) => r.name), ['AuditLogHome', 'AuditPerson']);
    const juma = stack.getStateForAction(grace, CommonActions.navigate('AuditPerson', { ...PERSON_PARAMS, person: JUMA }), stackOptions);
    assert.deepEqual(juma.routes.map((r) => r.params?.person?.id ?? r.name), ['AuditLogHome', 'u-grace', 'u-juma']);
  });

  test('the stack holds exactly the log and one person; only the drawer row opens it; only the People tab opens a person', () => {
    const stacks = read('src/navigation/ModuleStacks.tsx');
    const body = stacks.slice(stacks.indexOf('export function AuditStack'));
    assert.deepEqual([...body.matchAll(/<Audit\.Screen name="(\w+)"/g)].map((m) => m[1]), ['AuditLogHome', 'AuditPerson']);
    assert.match(body, /<Audit\.Screen name="AuditPerson" component=\{AuditPersonScreen\} getId=\{\(\{ params \}\) => params\.person\.id\} \/>/);
    assert.match(read('src/navigation/AppDrawer.tsx'), /\n {2}AuditLog: AuditStack,\n/);
    assert.deepEqual(SRC.filter((rel) => /\bAuditPersonScreen\b/.test(code(rel))).sort(), ['src/navigation/ModuleStacks.tsx', SCREENS.person].sort());
    const to = (screen) => new RegExp(`navigate\\(\\s*['"]${screen}['"]|screen:\\s*['"]${screen}['"]`);
    assert.deepEqual(SRC.filter((rel) => to('AuditPerson').test(read(rel))), [SCREENS.log]);
    assert.deepEqual(SRC.filter((rel) => to('AuditLogHome').test(read(rel))), ['src/navigation/DrawerContent.tsx']);
  });

  test('no deep link and no saved navigation state can reach either screen: no linking config, no state persistence', () => {
    assert.doesNotMatch(read('src/navigation/RootNavigator.tsx'), /\blinking=/);
    for (const rel of SRC) assert.doesNotMatch(read(rel), /\binitialState=|\bonStateChange=/, rel);
    // The in-app link resolver and push taps open tickets (and approvals) only.
    for (const rel of ['src/utils/deep-links.ts', 'src/navigation/navigationRef.ts', 'src/push/taps.ts']) {
      assert.doesNotMatch(read(rel), /Audit/, rel);
    }
  });
});

// ── 2. The screens' own gates, and the one request path ──────

describe('Audit People and one person: the screens refuse anyone else; AUD-1 only through useAuditLog', () => {
  for (const [key, rel] of [['log', SCREENS.log], ['person', SCREENS.person]]) {
    test(`${key}: refuses to render for anyone but ADMIN, after its hooks (defence in depth)`, () => {
      const src = read(rel);
      const start = src.indexOf('export function Audit');
      const gate = src.indexOf('if (!canViewAuditLog(role)) {', start);
      assert.ok(start >= 0 && gate > start, `${key}: the gate is in the screen`);
      const end = src.indexOf('\n}\n', gate);
      assert.doesNotMatch(src.slice(gate, end), /\buse[A-Z]\w*\(/, `${key}: no hook runs after the early return`);
    });
  }

  test('no new permission: both screens and the People tab use canViewAuditLog, and nothing compares roles inline', () => {
    for (const rel of Object.values(SCREENS).concat('src/utils/audit-people.ts')) {
      assert.doesNotMatch(read(rel), /role\s*[!=]==\s*['"]|\.role\s*[!=]==/, rel);
    }
    assert.match(read(SCREENS.person), /canViewAuditLog\(role\)/);
    const exported = Object.keys(permissions).filter((k) => /audit|people|person/i.test(k));
    assert.deepEqual(exported, ['canViewAuditLog']);
  });

  test('every AUD-1 request comes from useAuditLog (ADMIN only), used by the log and the person screen alone', () => {
    const hook = read('src/hooks/useAuditLog.ts');
    assert.match(hook, /const allowed = !!role && canViewAuditLog\(role\);/);
    assert.match(hook, /enabled: allowed,/);
    assert.deepEqual(SRC.filter((rel) => /\blistAuditLog\(/.test(read(rel))), ['src/api/auditLog.api.ts', 'src/hooks/useAuditLog.ts']);
    const users = SRC.filter((rel) => /\buseAuditLog\(/.test(read(rel))).sort();
    assert.deepEqual(users, ['src/hooks/useAuditLog.ts', SCREENS.log, SCREENS.person].sort());
    assert.match(read(SCREENS.person), /const list = useAuditLog\(personFilters\);/);
    // The People tab fetches nothing of its own: it is handed the log's entries.
    assert.doesNotMatch(code(SCREENS.people), /\buse(AuditLog|Query|InfiniteQuery)\(|@\/api\//);
  });
});

// ── 3. Analytics is gone ─────────────────────────────────────

describe('Analytics is removed (2026-12-03): nothing of it is left in the app', () => {
  test('its files are deleted; the backend spec is kept', () => {
    for (const rel of [
      'src/screens/analytics', 'src/hooks/useAnalytics.ts', 'src/api/analytics.api.ts', 'src/utils/analytics.ts',
      'src/types/analytics.ts', 'tests/rbac/analytics.test.mjs',
    ]) {
      assert.equal(existsSync(path.join(REPO, rel)), false, rel);
    }
    assert.equal(existsSync(path.join(REPO, 'docs/ANALYTICS-BACKEND.md')), true, 'the spec stays with the backend team');
  });

  test('no source file names it, imports it or asks for it; the one word left is 02 §5.1\'s "no analytics" rule', () => {
    const naming = SRC.filter((rel) => /analytics/i.test(read(rel)));
    assert.deepEqual(naming, ['src/store/auth.store.ts']);
    assert.deepEqual(read('src/store/auth.store.ts').split('\n').filter((l) => /analytics/i.test(l)), [
      '// - The token lives ONLY in expo-secure-store and in memory. Never AsyncStorage, logs or analytics (02 §5.1).',
    ]);
    for (const rel of SRC) assert.doesNotMatch(read(rel), /\bANL-\d|['"`]\/analytics/, rel);
    for (const rel of TESTS) assert.doesNotMatch(read(rel), /from ['"][^'"]*analytics[^'"]*['"]/i, rel);
  });

  test('no row, no route, no gate, no key, no colour, no store field, no fifth pagination shape', () => {
    for (const name of NAMES) {
      assert.equal(drawerItems(PERSONAS[name].role).includes('analytics'), false, name);
      assert.equal(drawerRoutes(PERSONAS[name].role).includes('Analytics'), false, name);
    }
    assert.equal('canViewAnalytics' in permissions, false);
    assert.equal('analytics' in queryKeys, false);
    assert.equal('analytics' in colors, false);
    const ui = useUiStore.getState();
    assert.equal('analyticsRange' in ui || 'setAnalyticsRange' in ui, false);
    assert.equal('normaliseLoosePage' in pagination, false);
  });

  test('ADMIN\'s drawer: Audit log is the last row before Settings', () => {
    const rows = drawerItems('ADMIN');
    assert.equal(rows.indexOf('settings'), rows.indexOf('auditLog') + 1);
    assert.match(read('src/navigation/DrawerContent.tsx'), /auditLog: \{ label: 'Audit log', icon: '[\w-]+', route: 'AuditLog', dividerBefore: true \},\n {2}settings:/);
  });

  test('option-search.ts\'s filterByText stays, the dropdowns\' shared rule', () => {
    assert.equal(typeof filterByText, 'function');
    assert.match(read('src/utils/option-search.ts'), /return filterByText\(options, query, optionLabel\);/);
  });
});

// ── 4. The People tab: grouping ──────────────────────────────

describe('People: one row per person, the counts, most recent activity first', () => {
  test('grouped by actor: each person once, their entries counted, the newest of them kept', () => {
    // Out of order on purpose: the rows are sorted by time, not by where an entry came in.
    const entries = [
      entry(JUMA, at(2026, 12, 1, 9)),
      entry(GRACE, at(2026, 12, 3, 10), { action: 'STATUS_CHANGED' }),
      entry(GRACE, at(2026, 12, 2, 10)),
      entry(AMANI, at(2026, 11, 20, 8)),
      entry(JUMA, at(2026, 12, 2, 15), { action: 'ASSIGNED' }),
      entry(GRACE, at(2026, 11, 30, 10)),
    ];
    const { people, withoutPerson } = auditPeople(entries);
    assert.deepEqual(people.map((p) => [p.id, p.actions]), [['u-grace', 3], ['u-juma', 2], ['u-amani', 1]]);
    assert.equal(people[0].latest, entries[1]);
    assert.equal(people[1].latest, entries[4]);
    assert.equal(withoutPerson, 0);
    assert.equal(people.reduce((n, p) => n + p.actions, 0), entries.length);
  });

  test('names as the audit log writes them; the route gets the name as sent and the email', () => {
    const { people } = auditPeople([entry(JUMA, at(2026, 12, 1)), entry({ id: 'u-x', displayName: '', email: 'x@example.test' }, at(2026, 11, 1))]);
    assert.deepEqual(people.map((p) => p.name), ['Juma Mwita', 'x@example.test']);
    assert.equal(people[0].displayName, 'juma.mwita@example.test');
    assert.equal(people[0].email, 'juma.mwita@example.test');
    assert.equal(auditPersonName({ displayName: null, email: null }), 'Name not given');
  });

  test('an entry with no person (the auto-close job, a deleted user) is in no row, and is counted apart', () => {
    const entries = [entry(null, at(2026, 12, 3, 1)), entry(GRACE, at(2026, 12, 2)), entry(null, at(2026, 12, 1))];
    const { people, withoutPerson } = auditPeople(entries);
    assert.deepEqual(people.map((p) => p.id), ['u-grace']);
    assert.equal(withoutPerson, 2);
    assert.equal(auditWithoutPersonText(2), '2 entries with no person (automatic closes, or deleted users) are not counted.');
    assert.equal(auditWithoutPersonText(1), '1 entry with no person (an automatic close, or a deleted user) is not counted.');
  });

  test('the person is the actorId column, else actor.id', () => {
    assert.equal(auditActorId({ actorId: 'u-1', actor: null }), 'u-1');
    assert.equal(auditActorId({ actorId: null, actor: { id: 'u-2' } }), 'u-2');
    assert.equal(auditActorId({ actorId: null, actor: null }), null);
  });

  test('ties keep a stable order (by name), and an unreadable date sorts last', () => {
    const same = at(2026, 12, 3, 9);
    const { people } = auditPeople([entry(JUMA, same), entry(AMANI, same), entry(GRACE, 'not a date')]);
    assert.deepEqual(people.map((p) => p.name), ['Amani Kweka', 'Juma Mwita', 'Grace Banda']);
  });

  test('a row reads: what they last did and when, then the count; the footer counts the people', () => {
    const e = entry(GRACE, new Date(NOW - 2 * 3600_000).toISOString(), { action: 'STATUS_CHANGED' });
    assert.equal(auditLastActionText(e, NOW), 'Status Changed on #10482 · 2h ago');
    assert.equal(auditLastActionText({ ...e, ticket: null }, NOW), 'Status Changed · 2h ago');
    assert.equal(auditActionsText(1), '1 action');
    assert.equal(auditActionsText(1631), '1,631 actions');
    assert.equal(auditPeopleCountText(12), '12 people in these entries');
    assert.equal(auditPeopleCountText(1), '1 person in these entries');
  });

  test('the People tab is the log\'s own entries, grouped: no second date filter, no request of its own', () => {
    const log = read(SCREENS.log);
    assert.match(log, /const people = useMemo\(\(\) => auditPeople\(list\.entries\), \[list\.entries\]\);/);
    assert.match(log, /<AuditPeopleList\s+entries=\{list\.entries\}\s+people=\{people\}/);
    // One Dates chip on the screen, shared by both tabs; the People tab adds no chips.
    assert.equal(log.match(/icon="calendar-outline"/g)?.length, 1);
    assert.doesNotMatch(read(SCREENS.people), /FilterChip|AUDIT_DATE_PRESETS|auditPresetDays|DateTimePicker/);
    // Two tabs, Entries then People, under the header, above the filters.
    assert.match(log, /const VIEW_LABELS: Record<AuditView, string> = \{ entries: 'Entries', people: 'People' \};/);
    assert.match(log, /<ViewTabs view=\{view\} onSelect=\{setView\} \/>\s*<SearchField/);
    assert.match(log, /accessibilityRole="tab"/);
  });

  test('tapping a person opens them with the log\'s filters as they are', () => {
    assert.match(
      read(SCREENS.log),
      /navigation\.navigate\('AuditPerson', \{ person: \{ id: row\.id, displayName: row\.displayName, email: row\.email \}, filters \}\)/,
    );
    assert.match(read(SCREENS.people), /onPress=\{\(\) => onOpen\(row\)\}/);
  });
});

// ── 5. The coverage line ─────────────────────────────────────

describe('People: the line at the top, always, with the real number', () => {
  test('the words, with the number held', () => {
    assert.equal(auditPeopleCoverageText(150), 'From the last 150 log entries. Someone who has done nothing recently will not appear.');
    assert.equal(auditPeopleCoverageText(500), 'From the last 500 log entries. Someone who has done nothing recently will not appear.');
    assert.equal(auditPeopleCoverageText(1), 'From the last 1 log entry. Someone who has done nothing recently will not appear.');
    assert.equal(auditPeopleCoverageText(0), 'From the last 0 log entries. Someone who has done nothing recently will not appear.');
    assert.equal(auditPeopleCoverageText(1234), 'From the last 1,234 log entries. Someone who has done nothing recently will not appear.');
  });

  test('rendered above the list with no condition, from the entries the list groups; nothing closes it', () => {
    const people = read(SCREENS.people);
    assert.match(people, /<View className="flex-1">\s*<AuditPeopleCoverageLine held=\{entries\.length\} \/>\s*<FlashList\s+data=\{people\.people\}/);
    const line = people.slice(people.indexOf('export function AuditPeopleCoverageLine'), people.indexOf('const PersonRow'));
    assert.match(line, /\{auditPeopleCoverageText\(held\)\}/);
    assert.doesNotMatch(line, /onPress|onClose|dismiss|useState|return null|\?\s*\(/);
    assert.match(line, /information-circle-outline/);
  });

  test('nothing loads more by itself: no scroll-to-load; one button, which says how many it asks for', () => {
    const people = read(SCREENS.people);
    assert.doesNotMatch(code(SCREENS.people), /onEndReached|useEffect|fetchNextPage/);
    assert.match(people, /auditLoadMoreText\(held, total, pageSize\)/);
    assert.match(read(SCREENS.log), /pageSize=\{AUDIT_PAGE_SIZE\}/);
    assert.equal(auditLoadMoreText(150, 1234, AUDIT_PAGE_SIZE), 'Load the next 50 entries');
    assert.equal(auditLoadMoreText(1220, 1234, AUDIT_PAGE_SIZE), 'Load the next 14 entries');
    assert.equal(auditLoadMoreText(1233, 1234, AUDIT_PAGE_SIZE), 'Load the next 1 entry');
    assert.equal(auditLoadMoreText(150, undefined, AUDIT_PAGE_SIZE), 'Load the next 50 entries');
  });
});

// ── 6. Days active ───────────────────────────────────────────

describe('One person: days active counts distinct days on the phone\'s calendar, not entries', () => {
  test('many entries on one day are one day', () => {
    const day = [at(2026, 11, 5, 0, 30), at(2026, 11, 5, 9), at(2026, 11, 5, 9, 1), at(2026, 11, 5, 23, 59)].map((t) => entry(GRACE, t));
    assert.equal(auditDaysActive(day), 1);
  });

  test('the phone\'s midnight decides, not UTC\'s: 00:30 and 23:30 of one local day are one day', () => {
    assert.equal(auditDaysActive([entry(GRACE, at(2026, 11, 5, 0, 30)), entry(GRACE, at(2026, 11, 5, 23, 30))]), 1);
    assert.equal(auditDaysActive([entry(GRACE, at(2026, 11, 4, 23, 30)), entry(GRACE, at(2026, 11, 5, 0, 30))]), 2);
  });

  test('five entries over three days are three; nothing, or an unreadable date, counts no day', () => {
    const entries = [at(2026, 11, 1), at(2026, 11, 1, 15), at(2026, 11, 3), at(2026, 11, 9), at(2026, 11, 9, 8)].map((t) => entry(GRACE, t));
    assert.equal(auditDaysActive(entries), 3);
    assert.equal(auditDaysActive([]), 0);
    assert.equal(auditDaysActive([entry(GRACE, 'not a date')]), 0);
  });
});

// ── 7. Action labels ─────────────────────────────────────────

describe('Action labels are the audit log\'s, for the same enum', () => {
  test('every AuditAction reads exactly as its pill on the audit log', () => {
    for (const action of AUDIT_ACTIONS) {
      const e = entry(GRACE, new Date(NOW - 3600_000).toISOString(), { action });
      assert.equal(auditLastActionText(e, NOW), `${AUDIT_ACTION_LABELS[action]} on #10482 · 1h ago`, action);
    }
    // A value the app does not know (a newer server) reads as the audit log reads it.
    assert.ok(auditLastActionText(entry(GRACE, at(2026, 12, 1), { action: 'REOPENED', ticket: null }), NOW).startsWith(auditActionLabel('REOPENED')));
  });

  test('no second wording: the new files hold no label of their own', () => {
    for (const rel of ['src/utils/audit-people.ts', SCREENS.people, SCREENS.person]) {
      const src = read(rel);
      for (const label of Object.values(AUDIT_ACTION_LABELS)) assert.ok(!src.includes(`'${label}'`), `${rel}: ${label}`);
      for (const action of AUDIT_ACTIONS) assert.ok(!src.includes(`${action}:`), `${rel}: ${action}`);
    }
    assert.match(read('src/utils/audit-people.ts'), /import \{ auditActionLabel,/);
  });

  test('the person screen draws each entry with the audit log\'s own card, under its day headings: one renderer', () => {
    const person = read(SCREENS.person);
    assert.match(person, /<AuditEntryCard entry=\{item\.entry\} onOpenTicket=\{openTicket\} showActor=\{false\} inset=\{false\} \/>/);
    assert.match(person, /const rows = useMemo\(\(\) => auditListRows\(held\), \[held\]\);/);
    assert.match(read(SCREENS.log), /<AuditEntryCard entry=\{item\.entry\} onOpenTicket=\{openTicket\} \/>/);
    assert.deepEqual(SRC.filter((rel) => /const ACTION_ICONS\b/.test(read(rel))), ['src/components/AuditEntryCard.tsx']);
    assert.deepEqual(SRC.filter((rel) => /formatAuditDetails\(/.test(read(rel))).sort(), ['src/components/AuditEntryCard.tsx', 'src/utils/audit-log.ts']);
    // One footer for both lists, moved unchanged out of the log's screen.
    assert.deepEqual(SRC.filter((rel) => /function AuditListFooter\b/.test(read(rel))), ['src/screens/audit/AuditListFooter.tsx']);
  });
});

// ── 8. The person screen's source, its counts and what it never shows ──

const sent = [];
let reply;
apiClient.defaults.adapter = async (config) => {
  sent.push({ url: config.url, params: { ...config.params } });
  return {
    status: 200, statusText: '200', headers: AxiosHeaders.from({ 'content-type': 'application/json; charset=utf-8' }),
    data: JSON.stringify(reply), config, request: {},
  };
};
beforeEach(() => {
  sent.length = 0;
  reply = { data: [], total: 0, page: 1, limit: AUDIT_PAGE_SIZE, totalPages: 0, hasNext: false, hasPrev: false };
  forgetAuditLogPath();
});

describe('One person: AUD-1 filtered by actorId, checked, and counted honestly', () => {
  const NOV_5 = new Date(2026, 10, 5, 10, 30);
  const LOG = { ...NO_AUDIT_FILTERS, dates: auditPresetDays('last7', NOV_5), action: 'COMMENTED' };

  test('the request: the log\'s filters as they were, plus actorId; nothing else is sent', async () => {
    const filters = auditPersonFilters(LOG, GRACE);
    assert.deepEqual(filters.person, { id: 'u-grace', displayName: 'Grace Banda' });
    const query = auditLogQuery(filters);
    assert.deepEqual(query, { ...auditLogQuery(LOG), actorId: 'u-grace' });
    await listAuditLog({ ...query, page: 1, limit: AUDIT_PAGE_SIZE });
    assert.deepEqual(Object.keys(sent[0].params).sort(), ['action', 'actorId', 'dateFrom', 'dateTo', 'limit', 'page']);
    assert.equal(sent[0].params.actorId, 'u-grace');
    // A person picked on the log's Person chip is replaced by the one tapped.
    assert.equal(auditPersonFilters({ ...LOG, person: { id: 'u-juma', displayName: 'Juma' } }, GRACE).person.id, 'u-grace');
  });

  test('every entry theirs (or none): the server filtered. One by anyone else, or by no one: it did not', () => {
    assert.equal(auditActorFilterIgnored([entry(GRACE, at(2026, 12, 1)), entry(GRACE, at(2026, 12, 2))], 'u-grace'), false);
    assert.equal(auditActorFilterIgnored([], 'u-grace'), false);
    assert.equal(auditActorFilterIgnored([entry(GRACE, at(2026, 12, 1)), entry(JUMA, at(2026, 12, 2))], 'u-grace'), true);
    assert.equal(auditActorFilterIgnored([entry(null, at(2026, 12, 1))], 'u-grace'), true);
    const mixed = [entry(JUMA, at(2026, 12, 3)), entry(GRACE, at(2026, 12, 2)), entry(null, at(2026, 12, 1)), entry(GRACE, at(2026, 11, 30))];
    assert.deepEqual(auditEntriesBy(mixed, 'u-grace'), [mixed[1], mixed[3]]);
  });

  test('server filtered, all held: Actions is AUD-1\'s total, days active the distinct days, no line under them', () => {
    const held = [entry(GRACE, at(2026, 12, 3, 9)), entry(GRACE, at(2026, 12, 3, 16)), entry(GRACE, at(2026, 12, 1))];
    assert.deepEqual(auditPersonCounts({ held, serverFiltered: true, total: 3, logHeld: 3, capped: false }), { actions: 3, daysActive: 2, note: null });
  });

  test('server filtered, more on the server: Actions is the total; the line says what days active counted', () => {
    const held = Array.from({ length: 50 }, (_, i) => entry(GRACE, at(2026, 12, 3 - (i % 3), 9)));
    assert.deepEqual(auditPersonCounts({ held, serverFiltered: true, total: 184, logHeld: 50, capped: false }), {
      actions: 184, daysActive: 3, note: 'Days active counts the 50 of their 184 entries loaded so far. Scroll down to load more.',
    });
    const capped = auditPersonCounts({ held, serverFiltered: true, total: 812, logHeld: 50, capped: true });
    assert.equal(capped.note, 'Days active counts the first 50 of their 812 entries.');
  });

  test('the server ignored actorId: both counts are what the phone holds, and the line says it is not their history', () => {
    const held = [entry(GRACE, at(2026, 12, 3)), entry(GRACE, at(2026, 12, 1))];
    assert.deepEqual(auditPersonCounts({ held, serverFiltered: false, total: 9000, logHeld: 50, capped: false }), {
      actions: 2,
      daysActive: 2,
      note: 'Counted on this phone, from the last 50 log entries: the Service Desk did not filter them by person. This is not their full history.',
    });
  });

  test('the screen: checks the entries, keeps theirs, loads nothing more and shows no "all shown" when unfiltered', () => {
    const person = read(SCREENS.person);
    assert.match(person, /const ignored = useMemo\(\(\) => auditActorFilterIgnored\(list\.entries, person\.id\), \[list\.entries, person\.id\]\);/);
    assert.match(person, /const held = useMemo\(\(\) => \(ignored \? auditEntriesBy\(list\.entries, person\.id\) : list\.entries\)/);
    assert.match(person, /if \(!ignored && hasNextPage && /);
    assert.match(person, /ListFooterComponent=\{\s*below \|\| ignored \? null : \(/);
    assert.match(person, /held, serverFiltered: !ignored, total: list\.total, logHeld: list\.entries\.length, capped: list\.capped,/);
    // The line under the counts is never hidden while there is one.
    assert.match(person, /\{counts\.note \? \(/);
  });

  test('the header: initials, name, last active, what the counts cover, then Actions and Days active, nothing else', () => {
    const e = (hoursAgo) => entry(GRACE, new Date(NOW - hoursAgo * 3600_000).toISOString());
    assert.equal(auditLastActiveText([e(30), e(2), e(50)], NOW), 'Last active 2h ago');
    assert.equal(auditLastActiveText([], NOW), null);
    assert.equal(auditScopeText({ ...LOG, ticketNumber: 10482 }, NOV_5), 'Last 7 days · Commented · #10482');
    assert.equal(auditScopeText({ ...NO_AUDIT_FILTERS, entityType: 'Comment' }, NOV_5), 'Any date · Comment');
    assert.equal(auditScopeText(NO_AUDIT_FILTERS, NOV_5), 'Any date');
    const person = read(SCREENS.person);
    assert.deepEqual([...person.matchAll(/<CountTile label="([^"]+)"/g)].map((m) => m[1]), ['Actions', 'Days active']);
    assert.match(person, /<PersonAvatar name=\{name\} size=\{56\} \/>/);
  });

  test('nothing about sign-ins, logins, devices, installs or "has the app": the audit log has none of them', () => {
    for (const rel of [SCREENS.person, SCREENS.people, 'src/utils/audit-people.ts', 'src/components/PersonAvatar.tsx']) {
      assert.doesNotMatch(code(rel), /sign-?ins?\b|log-?ins?\b|installs?\b|devices?\b|has the app|hasMobileApp/i, rel);
    }
  });
});

// ── 9. The version ───────────────────────────────────────────

describe('Audit People: the version', () => {
  test('versionCode 10 (9 was never uploaded; 8 is on Google Play)', () => {
    assert.equal(JSON.parse(read('app.json')).expo.android.versionCode, 10);
  });
});
