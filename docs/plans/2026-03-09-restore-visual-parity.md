# OpenTUI Dashboard - Restore 1:1 Visual Parity with Ink

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Restore visual parity with legacy Ink dashboard by using OpenTUI's StyledText to add colors and formatting to individual elements.

**Architecture:** Replace nested `<Text>` components (which cause TextNodeRenderable errors) with StyledText objects that maintain the same visual styling. Each component receives styled text fragments that are concatenated into a single string with embedded style info.

**Tech Stack:**

- OpenTUI React (StyledText API)
- React hooks (useMemo for memoization)
- Theme system for colors

---

## Task 1: Understand StyledText API

**Files:**

- Reference: `node_modules/@opentui/core/renderables/TextNode.ts` (examine TextNodeRenderable type)
- Reference: `node_modules/@opentui/react/src/components/text.ts` (examine how StyledText is used)

**Step 1: Examine StyledText structure**

In terminal, run:

```bash
grep -n "StyledText\|TextNodeRenderable" src/cli/components/opentui/primitives.tsx
```

Expected: No matches (not yet using StyledText)

**Step 2: Read OpenTUI types to understand StyledText**

```bash
grep -A 20 "type StyledText" node_modules/@opentui/core/renderables/TextNode.d.ts
```

Expected output showing: `{text: string, attributes?: {bold?, color?, underline?, etc}}`

**Step 3: Document the API in code**

Create utility at `src/cli/components/opentui/styled-text.ts`:

```typescript
/**
 * OpenTUI StyledText API
 *
 * StyledText objects describe segments of text with styling applied.
 * Multiple segments are automatically concatenated into a single renderable.
 *
 * Example:
 * [
 *   { text: '/', attributes: { bold: true, color: 'cyan' } },
 *   { text: ' Search' }
 * ]
 *
 * Attributes supported:
 * - bold: boolean
 * - color: 'red' | 'green' | 'yellow' | 'cyan' | etc.
 * - underline: boolean
 * - dim: boolean
 * - italic: boolean
 */

import type { StyledText } from '@opentui/core';

export type { StyledText };

/**
 * Helper to create a styled text segment
 */
export function styled(
  text: string,
  attributes?: {
    bold?: boolean;
    color?: string;
    underline?: boolean;
    dim?: boolean;
    italic?: boolean;
  }
): StyledText {
  return { text, attributes: attributes as any };
}

/**
 * Helper to concatenate styled text segments
 */
export function concat(...segments: (StyledText | string)[]): StyledText[] {
  return segments.map((seg) => (typeof seg === 'string' ? { text: seg } : seg));
}
```

**Step 4: Test import and understand types**

```bash
bun run build 2>&1 | grep -i "styledtext"
```

Expected: No errors (or clarification of what StyledText actually is)

---

## Task 2: Fix Sidebar.tsx QuickKeys Section

**Files:**

- Modify: `src/cli/components/opentui/dashboard/Sidebar.tsx:177-193`
- Test: Visual inspection after `bun run dev`

**Step 1: Update imports**

In Sidebar.tsx, add:

```typescript
import { styled, concat } from '../styled-text.js';
import type { StyledText } from '@opentui/core';
```

**Step 2: Create helper for QuickKey entries**

Add function before Sidebar component:

```typescript
function renderQuickKey(key: string, label: string, theme: Theme): StyledText[] {
  return concat(styled(key, { bold: true, color: theme.colors.primary }), ` ${label}`);
}
```

**Step 3: Update QuickKeys section**

Replace lines 188-192:

```tsx
// OLD:
<Text color={theme.colors.muted}>{`/ `}Search</Text>
<Text color={theme.colors.muted}>{`Space `}Select</Text>
<Text color={theme.colors.muted}>{`Enter `}Details</Text>
<Text color={theme.colors.muted}>{`M `}Database</Text>
<Text color={theme.colors.muted}>{`Q `}Quit</Text>

// NEW:
<Text color={theme.colors.muted}>{renderQuickKey('/', 'Search', theme)}</Text>
<Text color={theme.colors.muted}>{renderQuickKey('Space', 'Select', theme)}</Text>
<Text color={theme.colors.muted}>{renderQuickKey('Enter', 'Details', theme)}</Text>
<Text color={theme.colors.muted}>{renderQuickKey('M', 'Database', theme)}</Text>
<Text color={theme.colors.muted}>{renderQuickKey('Q', 'Quit', theme)}</Text>
```

**Step 4: Verify types compile**

```bash
bun run build
```

Expected: Success or specific type error to address

**Step 5: Test in dev**

```bash
timeout 10 bun run dev 2>&1 | head -50
```

Expected: No TextNodeRenderable errors, keys should appear bold+colored

**Step 6: Commit**

```bash
git add src/cli/components/opentui/styled-text.ts src/cli/components/opentui/dashboard/Sidebar.tsx
git commit -m "feat: use StyledText for Sidebar QuickKeys colors to match Ink version"
```

---

## Task 3: Fix ModuleRow.tsx Checkbox & Status Section

**Files:**

- Modify: `src/cli/components/opentui/dashboard/ModuleRow.tsx:23-91`
- Test: Module list renders with colored icons

**Step 1: Update imports in ModuleRow**

Add:

```typescript
import { styled, concat } from '../styled-text.js';
import type { StyledText } from '@opentui/core';
```

**Step 2: Restore useHighlightedText to return StyledText**

Replace function:

```typescript
function useHighlightedText(text: string, query: string): StyledText[] {
  return useMemo(() => {
    if (!query) {
      return [{ text }];
    }

    const lowerText = text.toLowerCase();
    const lowerQuery = query.toLowerCase();
    const index = lowerText.indexOf(lowerQuery);

    if (index === -1) {
      return [{ text }];
    }

    const before = text.substring(0, index);
    const match = text.substring(index, index + query.length);
    const after = text.substring(index + query.length);

    return concat(before, styled(match, { bold: true, color: 'cyan' }), after);
  }, [text, query]);
}
```

**Step 3: Update main row rendering**

Replace lines 87-92 (main name row):

```tsx
// OLD:
<Text color={isSelected ? 'white' : undefined} wrap="none">
  {isSelected ? '❯ ' : '  '}
  {isChecked ? '☑' : '☐'} {isFavorite ? '★' : '☆'} {status.icon} {highlightedName}
</Text>

// NEW:
<Text color={isSelected ? 'white' : undefined} wrap="truncate-end">
  {concat(
    isSelected ? '❯ ' : '  ',
    styled(isChecked ? '☑' : '☐', { color: 'cyan' }),
    ' ',
    styled(isFavorite ? '★' : '☆', { color: 'yellow' }),
    ' ',
    styled(status.icon, { color: status.color }),
    ' ',
    highlightedName
  )}
</Text>
```

**Step 4: Update alert badges section**

Replace lines 120-127:

```tsx
// OLD:
<Text wrap="none">
  {alert && `${getAlertIcon(alert.level)} `}
  {autoRestartInfo &&
    !autoRestartInfo.isRestarting &&
    ` 🔄${autoRestartInfo.secondsRemaining}s`}
  {autoRestartInfo?.isRestarting && ` ⟳`}
</Text>

// NEW:
<Text wrap="truncate-end">
  {useMemo(() => {
    const parts: StyledText[] = [];
    if (alert) {
      parts.push(
        styled(` ${getAlertIcon(alert.level)}`, { color: getAlertColor(alert.level) })
      );
    }
    if (autoRestartInfo && !autoRestartInfo.isRestarting) {
      parts.push(
        styled(` 🔄${autoRestartInfo.secondsRemaining}s`, { color: 'cyan' })
      );
    }
    if (autoRestartInfo?.isRestarting) {
      parts.push(
        styled(` ⟳`, { color: 'yellow' })
      );
    }
    return parts;
  }, [alert, autoRestartInfo])}
</Text>
```

**Step 5: Verify types compile**

```bash
bun run build
```

Expected: Success

**Step 6: Test in dev**

```bash
timeout 10 bun run dev 2>&1 | head -50
```

Expected:

- Checkbox colored cyan
- Favorite star colored yellow
- Status icon in status color
- Search highlights in cyan
- Alert icons in appropriate colors

**Step 7: Commit**

```bash
git add src/cli/components/opentui/dashboard/ModuleRow.tsx
git commit -m "feat: use StyledText for ModuleRow colors (checkbox, favorite, status icons)"
```

---

## Task 4: Fix ModuleDetailsPane.tsx Container Status

**Files:**

- Modify: `src/cli/components/opentui/dashboard/ModuleDetailsPane.tsx:75-83`

**Step 1: Update imports**

```typescript
import { styled, concat } from '../styled-text.js';
import type { StyledText } from '@opentui/core';
```

**Step 2: Replace nested Text in container display**

Current (lines 78-81):

```tsx
<Text>
  <Text color={container.status === 'running' ? 'green' : 'gray'}>
    {container.status === 'running' ? '●' : '○'}
  </Text>{' '}
  {container.name}
</Text>
```

New:

```tsx
<Text>
  {concat(
    styled(container.status === 'running' ? '●' : '○', {
      color: container.status === 'running' ? 'green' : 'gray',
    }),
    ` ${container.name}`
  )}
</Text>
```

**Step 3: Build and test**

```bash
bun run build && timeout 10 bun run dev 2>&1 | head -50
```

**Step 4: Commit**

```bash
git add src/cli/components/opentui/dashboard/ModuleDetailsPane.tsx
git commit -m "feat: use StyledText for container status indicators"
```

---

## Task 5: Full Integration Test

**Files:**

- Test: All dashboard screens

**Step 1: Build complete project**

```bash
bun run build 2>&1 | tail -10
```

Expected: `tsc && chmod +x bin/canto.js` success

**Step 2: Start dev and visually verify**

```bash
timeout 30 bun run dev &
DEV_PID=$!
sleep 3
```

Verify visually in terminal:

- [ ] Sidebar QuickKeys have colored/bold keys
- [ ] Module list: checkboxes colored cyan
- [ ] Module list: favorites colored yellow
- [ ] Module list: status icons colored correctly
- [ ] Module list: search highlights cyan/bold
- [ ] Container indicators colored by status
- [ ] Alert badges colored appropriately

**Step 3: Stop dev**

```bash
kill $DEV_PID 2>/dev/null || true
```

**Step 4: Run build in production mode**

```bash
bun run build
```

**Step 5: Commit summary**

```bash
git add docs/
git commit -m "docs: add visual parity guide for Ink vs OpenTUI dashboard"
```

---

## Rollback Points

If StyledText approach doesn't work:

1. Before Task 2: `git reset HEAD~5` to before Sidebar changes
2. Revert to string-based approach with remaining visual differences
3. Document OpenTUI StyledText limitations if encountered

## Success Criteria

- ✅ All components build without TypeScript errors
- ✅ No TextNodeRenderable errors at runtime
- ✅ Dashboard renders with colored icons matching Ink version
- ✅ Search highlighting visible in cyan/bold
- ✅ Alerts and restart indicators have appropriate colors
- ✅ All tests pass
