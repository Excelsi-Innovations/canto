# Task 002: OpenTUI Dashboard Migration

## Goal
Migrate the Canto Dashboard from Ink to OpenTUI to achieve superior rendering performance, stability, and a consistent UI experience.

## Strategy
We will implement the new dashboard in parallel as `canto tui` (or `canto dashboard-tui`) to avoid breaking the existing `canto dashboard` until the new one is feature-complete.

## Checklist

### 1. Foundation & Layout
- [x] **Scaffold `dashboard-tui.tsx`**: Create the entry point for the new dashboard.
- [ ] **Layout Architecture**: Implement the main 3-pane layout (Sidebar, Header/Main, Footer) using OpenTUI `Box`.
- [ ] **Theme Integration**: Ensure `theme.ts` is used for colors/styling.

### 2. Components Migration
- [x] **Sidebar**: Port `Sidebar.tsx` to OpenTUI.
    - [x] Navigation logic (Up/Down/Enter).
    - [x] Stats display.
- [ ] **Module Row**: Port `ModuleRow.tsx`.
    - [ ] Status icons and colors.
    - [ ] Selection highlighting.
- [ ] **LogViewer Integration**:
    - [ ] Integrate the verified `LogViewer.tsx` into the main view.
    - [ ] Ensure it resizes correctly within the layout.

### 3. Features
- [ ] **Process Management**: Connect `ProcessManager` to the new dashboard (Start/Stop/Restart).
- [ ] **Keyboard Shortcuts**: Re-implement global shortcuts (Quit, Help, etc.).
- [ ] **Screen Routing**: Implement basic state verification (Dashboard <-> Logs).

### 4. Verification
- [ ] **Stress Test**: Run multiple modules outputting logs.
- [ ] **Resize Test**: Resize the terminal aggressively.
- [ ] **Comparison**: Compare CPU usage against the Ink version.

## Definition of Done
- `canto` command launches a fully functional dashboard.
- All core features (Start/Stop/Logs) work.
- UI is stable under resizing.
