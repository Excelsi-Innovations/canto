# OpenTUI vs Ink Dashboard - Detailed Visual/Functional Differences

## Key Differences Found

### 1. **Sidebar.tsx** - QuickKeys Section

**OLD (Ink - commit 6aff9ab):**

```tsx
<Box marginTop={0} flexDirection="column">
  <Text color={theme.colors.muted}>
    <Text color={theme.colors.primary} bold>
      /
    </Text>{' '}
    Search
  </Text>
  <Text color={theme.colors.muted}>
    <Text color={theme.colors.primary} bold>
      Space
    </Text>{' '}
    Select
  </Text>
  {/* ... more similar */}
</Box>
```

**NEW (OpenTUI - current):**

```tsx
<Text color={theme.colors.muted}>{`/ `}Search</Text>
<Text color={theme.colors.muted}>{`Space `}Select</Text>
{/* ... more similar */}
```

**Issue:** Lost the bold, colored key indicators. They're now plain text.
**Fix:** Restore nested Text with color/bold for keys.

---

### 2. **ModuleRow.tsx** - Text wrapping and layout

**OLD (Ink):**

```tsx
<Text color={isSelected ? 'white' : undefined} wrap="truncate-end">
  {isSelected ? '❯' : ' '} <Text color={isChecked ? 'cyan' : 'gray'}>{checkboxIcon}</Text>{' '}
  <Text color={isFavorite ? 'yellow' : 'gray'}>{favoriteIcon}</Text>{' '}
  <Text color={status.color}>{status.icon}</Text> {highlightedName}
</Text>
```

**NEW (OpenTUI):**

```tsx
<Text color={isSelected ? 'white' : undefined} wrap="none">
  {isSelected ? '❯ ' : '  '}
  {isChecked ? '☑' : '☐'} {isFavorite ? '★' : '☆'} {status.icon} {highlightedName}
</Text>
```

**Issues:**

1. `wrap="truncate-end"` → `wrap="none"` - Text truncation behavior different
2. Nested `<Text>` components removed (they were causing errors but old Ink had them!)
3. Checkbox/favorite icons not displayed with separate colors
4. Arrow styling changed from `'❯'` to `'❯ '`

**Fix:** Restore truncation and individual Text color styling for icons

---

### 3. **ModuleRow.tsx - Alert Badges Section**

**OLD (Ink):**

```tsx
<Text wrap="truncate-end">
  {alert && <Text color={getAlertColor(alert.level)}> {getAlertIcon(alert.level)}</Text>}
  {autoRestartInfo && !autoRestartInfo.isRestarting && (
    <Text color="cyan"> 🔄{autoRestartInfo.secondsRemaining}s</Text>
  )}
  {autoRestartInfo?.isRestarting && <Text color="yellow"> ⟳</Text>}
</Text>
```

**NEW (OpenTUI):**

```tsx
<Text wrap="none">
  {alert && `${getAlertIcon(alert.level)} `}
  {autoRestartInfo && !autoRestartInfo.isRestarting && ` 🔄${autoRestartInfo.secondsRemaining}s`}
  {autoRestartInfo?.isRestarting && ` ⟳`}
</Text>
```

**Issues:**

1. Lost color styling for alert badges
2. Lost color styling for restart indicator
3. Changed from nested Text to plain strings

**Fix:** Restore nested Text components with color attributes

---

## Summary of Changes Needed

| Component         | Issue                                            | Priority | Fix                                                                           |
| ----------------- | ------------------------------------------------ | -------- | ----------------------------------------------------------------------------- |
| Sidebar QuickKeys | Lost bold/colored key indicators                 | HIGH     | Restore nested Text with bold colors                                          |
| ModuleRow Main    | Removed nested Text for colors, wrapping changed | HIGH     | Restore nested Text for checkbox/favorite colors, change wrap to truncate-end |
| ModuleRow Alerts  | Lost colors for alerts and restart               | HIGH     | Restore nested Text with colors                                               |

## Root Cause

The current OpenTUI implementation was "fixed" to avoid nested Text errors, but OpenTUI with Ink primitives should support nested Text just like the original Ink did. The errors were likely from mixing incompatible components, not from nested Text itself.

**Solution:** Verify OpenTUI's Ink wrapper primitives support nested Text, then restore the colored nested components.
