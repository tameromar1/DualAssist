# DualAssist — Milestone Checklist

## Milestone 1 — Scaffold & Theme System ✅
- [x] Create Vite + React + TypeScript project
- [x] Install ALL deps: tailwindcss, framer-motion, @monaco-editor/react, zustand, react-router-dom, @supabase/supabase-js, react-markdown, react-syntax-highlighter, pdfjs-dist, tesseract.js, axios, lucide-react, @anthropic-ai/sdk
- [x] Configure Tailwind with CSS variables for glassmorphism theme
- [x] Global .glass CSS class: background rgba(255,255,255,0.04) + backdrop-filter blur(12px) + border rgba(255,255,255,0.08)
- [x] Set up React Router: routes /, /auth, /app
- [x] Create Zustand stores: useThemeStore, useAppStore, useChatStore, useProjectStore

## Milestone 2 — Theme Preference Screen ✅
- [x] Route: / (first screen before auth)
- [x] Centered layout on dark bg with subtle purple radial glow
- [x] Two glassmorphism cards: Dark (pre-selected with glow border) and Light
- [x] Animated border glow on selected card
- [x] Continue button: purple gradient pill
- [x] Save to localStorage

## Milestone 3 — Authentication ✅
- [x] Route: /auth
- [x] Full-screen dark bg with radial glow
- [x] Centered glass card: DualAssist logo, Login/Sign Up tabs
- [x] Supabase email/password auth
- [x] Framer Motion fade-in animation

## Milestone 4 — Main Shell & Mode Switch ✅
- [x] Route: /app (protected)
- [x] Left sidebar + main content area
- [x] Framer Motion AnimatePresence for mode switch
- [x] Study Mode = purple/dark palette. Project Mode = teal/dark IDE

## Milestone 5 — Study Mode: Axora-Style Home UI ✅
- [x] Left sidebar: search chats, nav icons, grouped chat history, New Chat button
- [x] Animated iridescent orb center screen (CSS radial gradients + hue-rotate + pulse + glow)
- [x] "Good [time], [username]." bold white text
- [x] "What would you like to study today?" subtitle
- [x] Orb + text FADE OUT with Framer Motion on first message sent
- [x] Input card at bottom center (glass, max-width 680px)
- [x] Textarea + action chips row (attach, search web, mic)
- [x] Purple glow on focus
- [x] Three suggestion glass cards at bottom

## Milestone 6 — Study Agent Integration ✅
- [x] Wire to Anthropic API with Study Agent system prompt
- [x] Stream responses token by token
- [x] Save to Supabase chat_sessions + messages
- [x] Auto-generate chat title (5-word summary)
- [ ] Topic shift detection: suggest new chat after topic changes

## Milestone 7 — File Upload & Processing ✅
- [x] Accept .txt, .pdf, .jpg, .png via paperclip chip
- [x] Upload to Supabase Storage
- [x] Process: txt=plain, pdf=pdfjs-dist, scanned pdf=Tesseract.js OCR, images=base64 vision
- [x] File chip preview above input
- [x] After processing: 4 action glass cards (Summarize, Quiz, Flashcards, Ask something)

## Milestone 8 — Quiz Feature
- [ ] AI asks how many questions (max 20)
- [ ] MCQs from material only
- [ ] One question at a time: progress bar, 4 glass answer buttons, green/red feedback
- [ ] Score screen: circular progress ring, dynamic message, Redo/Reroll buttons
- [ ] Save to quiz_results table

## Milestone 9 — Flashcard Feature
- [ ] AI generates term/definition pairs
- [ ] CSS 3D flip cards (perspective + rotateY)
- [ ] Prev/Next arrows, card counter, progress dots

## Milestone 10 — Project Mode: Codient-Style IDE
- [ ] Top navbar: logo, project dropdown, Run/Preview/Code tabs, avatar
- [ ] Left activity bar: 48px icon-only (explorer, extensions, git, settings)
- [ ] File explorer: full tree, color-coded file type icons, expand/collapse, right-click menu
- [ ] File tabs: icon + name + X, active state with colored border
- [ ] Monaco Editor: custom dark theme matching Codient colors
- [ ] Output terminal panel: dark bg, monospace, green stdout, red stderr
- [ ] AI Assistant panel: slides in from right with Framer Motion

## Milestone 11 — Code Execution (Judge0)
- [ ] Language→ID mapping: Python→71, JS→63, Java→62, TS→74, HTML→iframe
- [ ] POST to Judge0, poll result, display in output panel
- [ ] HTML: render in sandboxed iframe in Preview tab
- [ ] Show execution time + memory

## Milestone 12 — Code Agent Integration
- [ ] Pass editor code + language in every request
- [ ] Error banner if Judge0 returns stderr: "I noticed an error — want me to fix it?"
- [ ] Apply to Editor button on code suggestions
- [ ] Chat history saved per project session

## Milestone 13 — Project File System & Saving
- [ ] Projects in Supabase with files as JSON
- [ ] Auto-save every 30s (debounced), show Saved indicator
- [ ] New project modal, load from sidebar, rename, delete
- [ ] Full file operations: create, rename, delete files/folders

## Milestone 14 — Agent Settings Panel
- [ ] Settings page (gear icon in sidebar)
- [ ] Two panels: Study Agent + Code Agent
- [ ] Large textarea for system prompt, Save + Reset buttons
- [ ] Test Agent button
- [ ] Saved to Supabase agent_configs table

## Milestone 15 — Polish & Production
- [ ] Framer Motion on all transitions: pages, orb fade, mode switch, messages, score reveal
- [ ] Loading skeletons for all fetch states
- [ ] Error boundaries with friendly glass error cards
- [ ] Glass toast notifications (bottom-right): save, error, copy, quiz complete
- [ ] Empty states for no chats / no projects
- [ ] Keyboard shortcuts: Ctrl+Enter send, Ctrl+K new chat, Ctrl+/ sidebar
- [ ] Lazy load Monaco + Tesseract
- [ ] Custom styled scrollbars
