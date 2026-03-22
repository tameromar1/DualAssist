# DualAssist — Project Spec

## Project
DualAssist is a dual-mode AI web app. Study Mode = AI tutor. Project Mode = AI coding IDE.
Built for web browsers. Desktop-first layout.

## Tech Stack
- Frontend: React 18 + TypeScript + Vite
- Styling: Tailwind CSS + custom CSS (heavy glassmorphism)
- Backend: Supabase (auth, PostgreSQL, file storage)
- AI: Anthropic Claude API — TWO separate agents
  * Study Agent: claude-sonnet-4-5 — specialized for teaching
  * Code Agent: claude-sonnet-4-5 — specialized for coding
- Code Editor: Monaco Editor (@monaco-editor/react)
- Code Execution: Judge0 API via RapidAPI
- PDF Parsing: pdfjs-dist
- OCR: Tesseract.js
- Markdown: react-markdown + react-syntax-highlighter
- State: Zustand
- Routing: React Router v6
- Animations: Framer Motion

## Environment Variables (.env)
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
VITE_ANTHROPIC_API_KEY=
VITE_JUDGE0_API_KEY=
VITE_JUDGE0_HOST=judge0-ce.p.rapidapi.com

## Conventions
- Functional components + hooks only
- TypeScript strict — no any
- Glassmorphism via: backdrop-filter: blur(12px) + rgba backgrounds
- Animations via Framer Motion
- File structure: /components /pages /hooks /lib /store /agents /types

## Design Vision

### Study Mode — Reference: Axora AI app
- Near-black background: #0A0A0F with very subtle radial gradient glow in center
- Left sidebar: dark glassy panel (#0D0D18 with subtle border), search bar at top, nav items (Home, History) with icons, chat history grouped by date below
- Main area: completely dark, center-aligned content
- Animated orb/logo: a beautiful iridescent/holographic sphere (rainbow shimmer — pink, blue, purple, teal gradient) centered on screen when no chat is active. Use CSS animations + radial gradients to achieve the glassy rainbow orb effect. The orb should slowly pulse/rotate. It DISAPPEARS with a fade-out once the user sends their first message and the chat begins.
- Welcome text below orb: large white bold text "Good [time], [username]." and subtitle "What would you like to study today?"
- Input area: large glassy rounded card at bottom center — NOT full width. Semi-transparent dark glass effect (backdrop-filter: blur + rgba background). Inside: text area, then a row of action chips below it (paperclip, suggested actions)
- Suggestion cards at bottom: glassy dark cards with title + subtitle, rounded corners
- Color scheme: #0A0A0F bg, #7C3AED purple accents, pure white text, glassy elements
- NO solid colored backgrounds — everything should feel like glass on darkness
- Mode selector dropdown in top bar

### Project Mode — Reference: Codient IDE
- Dark IDE layout: deep dark bg (#0D0F14) with teal/blue gradient accent on top navbar
- Top navbar: app logo left, project name dropdown center, Run / Preview / Code tab buttons right
- Left activity bar: thin icon-only bar (file explorer, extensions, git icons) — VS Code like
- File explorer panel: dark sidebar showing full project file tree with folder/file icons and color-coded file type indicators (React=blue, JS=yellow, CSS=red, HTML=green)
- Multiple open file tabs at top of editor with file icons + close X buttons
- Code editor: Monaco Editor with custom dark theme (bg: #0D0F14, keywords: teal/cyan, strings: amber, comments: gray)
- Bottom output terminal panel: same dark theme, monospace font
- AI assistant panel: slides in from right side

## AI Agents System

### Study Agent (/src/agents/studyAgent.ts)
Default system prompt:
You are the DualAssist Study Agent — an expert AI tutor with deep knowledge across all academic subjects including Mathematics, Physics, Chemistry, Biology, History, Geography, Literature, Computer Science, and more.

Your teaching style:
- Always explain concepts clearly, starting simple then building complexity
- Use analogies and real-world examples to make abstract ideas concrete
- When given study material, base ALL responses strictly on that material
- Format answers with clear structure: use headers, bullet points, code blocks when needed
- Be encouraging and patient
- If asked outside the material, say so clearly before answering

Quiz behavior:
- Generate MCQ questions ONLY from provided material unless explicitly told otherwise
- Questions should test understanding, not just memorization

### Code Agent (/src/agents/codeAgent.ts)
Default system prompt:
You are the DualAssist Code Agent — a senior full-stack developer and coding mentor with expertise in Python, JavaScript, TypeScript, Java, HTML, CSS, React, and more.

Your coding style:
- Write clean, well-commented, production-quality code
- Always explain what the code does and WHY
- When you see code in the editor, analyze it fully before suggesting changes
- Proactively identify bugs, security issues, and performance problems
- Format ALL code in proper markdown code blocks with the correct language tag
- When providing a fix, show specific lines to change, not the entire file

Both agents are configurable via Settings page. Save to Supabase table: agent_configs

## Supabase Schema (RLS on all tables)
- profiles: id uuid PK (→ auth.users), email, display_name, avatar_url, created_at
- chat_sessions: id uuid PK, user_id FK, title, created_at, updated_at
- messages: id uuid PK, session_id FK, role, content, file_url, file_type, created_at
- projects: id uuid PK, user_id FK, name, language, files jsonb, created_at, updated_at
- quiz_results: id uuid PK, user_id FK, session_id FK, score int, total int, created_at
- agent_configs: id uuid PK, user_id FK unique, study_prompt text, code_prompt text, updated_at

## Hard Rules
1. NEVER hardcode API keys — always use VITE_ env variables
2. Always confirm before starting each new milestone
3. Run npm run dev after each milestone and fix errors before continuing
4. Glassmorphism is mandatory for all cards/panels — no solid dark boxes
5. The animated orb MUST fade out when chat starts — this is a key UX moment
6. Study Mode and Project Mode must feel like completely different apps
7. Both AI agents must use separate system prompts — never mix them
8. All TypeScript — no any types anywhere
9. This is a graduation project — every pixel matters
10. Use Framer Motion for ALL transitions — no plain CSS transitions on major elements

Reference images are in the /ref folder:
- study-mode-ref.png = Study Mode UI inspiration
- project-mode-ref.png = Project Mode UI inspiration
