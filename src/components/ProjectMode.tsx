import React, { useState, useCallback, useRef, useEffect, lazy, Suspense } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';
import type { Monaco, OnMount } from '@monaco-editor/react';
type IStandaloneCodeEditor = Parameters<OnMount>[0];
const Editor = lazy(() => import('@monaco-editor/react'));
// Material Symbols icon helper
function MIcon({ name, size = 20, color, fill, style, className }: { name: string; size?: number; color?: string; fill?: boolean; style?: React.CSSProperties; className?: string }) {
  return (
    <span
      className={`material-symbols-outlined ${className ?? ''}`}
      style={{
        fontSize: `${size}px`,
        color,
        fontVariationSettings: fill ? "'FILL' 1, 'wght' 400, 'GRAD' 0, 'opsz' 24" : undefined,
        lineHeight: 1,
        flexShrink: 0,
        ...style,
      }}
    >
      {name}
    </span>
  );
}
import { streamCodeResponse } from '../agents/codeAgent';
import type { CodeMessage } from '../agents/codeAgent';
import { useProjects } from '../hooks/useProjects';
import { useAppStore } from '../store/appStore';
import { useAgentConfigStore } from '../store/agentConfigStore';
import { toast } from '../store/toastStore';
import type { Project, ProjectFile } from '../types';

// ─── Local types ─────────────────────────────────────────────────────────────
// ProjectFile and Project are imported from '../types'

// ─── Starter Templates ───────────────────────────────────────────────────────

const LANGUAGE_STARTERS: Record<string, ProjectFile[]> = {
  python: [
    {
      name: 'main.py',
      path: 'main.py',
      language: 'python',
      content: `# Welcome to DualAssist IDE
def greet(name: str) -> str:
    return f"Hello, {name}!"

def main():
    message = greet("World")
    print(message)

    numbers = [1, 2, 3, 4, 5]
    total = sum(numbers)
    print(f"Sum of {numbers} = {total}")

if __name__ == "__main__":
    main()
`,
    },
    {
      name: 'utils.py',
      path: 'utils.py',
      language: 'python',
      content: `def factorial(n: int) -> int:
    """Return the factorial of n."""
    if n <= 1:
        return 1
    return n * factorial(n - 1)

def is_prime(n: int) -> bool:
    """Check if n is a prime number."""
    if n < 2:
        return False
    for i in range(2, int(n ** 0.5) + 1):
        if n % i == 0:
            return False
    return True
`,
    },
  ],
  javascript: [
    {
      name: 'index.js',
      path: 'index.js',
      language: 'javascript',
      content: `// JavaScript Project

function greet(name) {
  return \`Hello, \${name}!\`;
}

function sum(arr) {
  return arr.reduce((a, b) => a + b, 0);
}

console.log(greet('World'));
console.log('Sum:', sum([1, 2, 3, 4, 5]));
`,
    },
  ],
  typescript: [
    {
      name: 'index.ts',
      path: 'index.ts',
      language: 'typescript',
      content: `// TypeScript Project

function greet(name: string): string {
  return \`Hello, \${name}!\`;
}

function sum(arr: number[]): number {
  return arr.reduce((a, b) => a + b, 0);
}

console.log(greet('World'));
console.log('Sum:', sum([1, 2, 3, 4, 5]));
`,
    },
  ],
  java: [
    {
      name: 'Main.java',
      path: 'Main.java',
      language: 'java',
      content: `public class Main {
    public static void main(String[] args) {
        System.out.println(greet("World"));
        System.out.println("Sum: " + sum(new int[]{1, 2, 3, 4, 5}));
    }

    static String greet(String name) {
        return "Hello, " + name + "!";
    }

    static int sum(int[] arr) {
        int total = 0;
        for (int n : arr) total += n;
        return total;
    }
}
`,
    },
  ],
  cpp: [
    {
      name: 'main.cpp',
      path: 'main.cpp',
      language: 'cpp',
      content: `#include <iostream>
#include <vector>
#include <numeric>

std::string greet(const std::string& name) {
    return "Hello, " + name + "!";
}

int main() {
    std::cout << greet("World") << std::endl;

    std::vector<int> nums = {1, 2, 3, 4, 5};
    int total = std::accumulate(nums.begin(), nums.end(), 0);
    std::cout << "Sum: " << total << std::endl;

    return 0;
}
`,
    },
  ],
  c: [
    {
      name: 'main.c',
      path: 'main.c',
      language: 'c',
      content: `#include <stdio.h>

void greet(const char* name) {
    printf("Hello, %s!\\n", name);
}

int sum(int arr[], int len) {
    int total = 0;
    for (int i = 0; i < len; i++) total += arr[i];
    return total;
}

int main() {
    greet("World");
    int nums[] = {1, 2, 3, 4, 5};
    printf("Sum: %d\\n", sum(nums, 5));
    return 0;
}
`,
    },
  ],
  html: [
    {
      name: 'index.html',
      path: 'index.html',
      language: 'html',
      content: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>My Page</title>
  <style>
    body {
      font-family: system-ui, sans-serif;
      display: flex;
      align-items: center;
      justify-content: center;
      min-height: 100vh;
      margin: 0;
      background: linear-gradient(135deg, #0f172a, #1e293b);
      color: #e2e8f0;
    }
    h1 { font-size: 2.5rem; }
    span { color: #2dd4bf; }
  </style>
</head>
<body>
  <h1>Hello from <span>DualAssist</span>!</h1>
</body>
</html>
`,
    },
  ],
};

const LANGUAGES = [
  { value: 'python', label: 'Python' },
  { value: 'javascript', label: 'JavaScript' },
  { value: 'typescript', label: 'TypeScript' },
  { value: 'java', label: 'Java' },
  { value: 'cpp', label: 'C++' },
  { value: 'c', label: 'C' },
  { value: 'html', label: 'HTML' },
];

const RUNNABLE_LANGUAGES = ['python', 'java'] as const;

// ─── File extension → color ─────────────────────────────────────────────────

const EXT_COLORS: Record<string, string> = {
  py: '#4B8BBE',
  js: '#F7DF1E',
  ts: '#3178C6',
  tsx: '#61DAFB',
  jsx: '#61DAFB',
  css: '#E44D26',
  html: '#E8651A',
  json: '#dac3a6',
  java: '#ED8B00',
  cpp: '#659AD2',
  c: '#A8B9CC',
  md: '#8B8B8B',
};

function fileColor(name: string): string {
  const ext = name.split('.').pop() ?? '';
  return EXT_COLORS[ext] ?? '#8B8B8B';
}

function fileIcon(name: string) {
  const ext = name.split('.').pop() ?? '';
  const color = fileColor(name);
  if (['tsx', 'jsx', 'ts', 'js', 'py', 'java', 'cpp', 'c'].includes(ext)) {
    return <MIcon name="code" size={14} color={color} />;
  }
  return <MIcon name="description" size={14} color={color} />;
}

// ─── AI Code Block with copy + apply + new project ───────────────────────────

function AiCodeBlock({ language, code, onApply, onNewProject }: {
  language: string;
  code: string;
  onApply?: (code: string, lang: string) => void;
  onNewProject?: (code: string, lang: string) => void;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      style={{
        borderRadius: '6px',
        overflow: 'hidden',
        margin: '8px 0',
        border: '1px solid rgba(81,68,59,0.2)',
        background: '#0e0e0e',
      }}
    >
      {/* Header: language + buttons */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '5px 10px',
          background: 'rgba(0,0,0,0.4)',
          borderBottom: '1px solid rgba(81,68,59,0.15)',
          gap: '6px',
        }}
      >
        <span style={{ fontSize: '11px', color: 'rgba(255,255,255,0.35)', fontFamily: "var(--font-mono)" }}>
          {language}
        </span>
        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
          {onApply && (
            <button
              onClick={() => onApply(code, language)}
              style={{ display: 'flex', alignItems: 'center', gap: '3px', fontSize: '10px', color: '#dac3a6', background: 'rgba(218,195,166,0.1)', border: '1px solid rgba(218,195,166,0.25)', borderRadius: '4px', padding: '2px 7px', cursor: 'pointer' }}
              onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.background = 'rgba(218,195,166,0.2)'; }}
              onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.background = 'rgba(218,195,166,0.1)'; }}
            >
              Apply to Editor
            </button>
          )}
          {onNewProject && (
            <button
              onClick={() => onNewProject(code, language)}
              style={{ display: 'flex', alignItems: 'center', gap: '3px', fontSize: '10px', color: '#ecbda0', background: 'rgba(218,195,166,0.1)', border: '1px solid rgba(218,195,166,0.25)', borderRadius: '4px', padding: '2px 7px', cursor: 'pointer' }}
              onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.background = 'rgba(218,195,166,0.2)'; }}
              onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.background = 'rgba(218,195,166,0.1)'; }}
            >
              New Project
            </button>
          )}
          <button
            onClick={handleCopy}
            style={{ display: 'flex', alignItems: 'center', gap: '3px', fontSize: '10px', color: copied ? '#dac3a6' : 'rgba(255,255,255,0.35)', background: 'none', border: 'none', cursor: 'pointer' }}
          >
            <MIcon name={copied ? 'check' : 'content_copy'} size={10} />
            {copied ? 'Copied!' : 'Copy'}
          </button>
        </div>
      </div>
      <div style={{ overflowX: 'auto', padding: '10px 12px' }}>
        <SyntaxHighlighter
          language={language}
          style={vscDarkPlus}
          customStyle={{ margin: 0, padding: 0, background: 'transparent', fontSize: '12px', lineHeight: '1.6', fontFamily: "var(--font-mono)" }}
          codeTagProps={{ style: { fontFamily: "var(--font-mono)" } }}
        >
          {code}
        </SyntaxHighlighter>
      </div>
    </div>
  );
}

// ─── AI panel message ─────────────────────────────────────────────────────────

function AiPanelMessage({ message, isStreaming, onApply, onNewProject }: {
  message: CodeMessage;
  isStreaming: boolean;
  onApply?: (code: string, lang: string) => void;
  onNewProject?: (code: string, lang: string) => void;
}) {
  if (message.role === 'user') {
    return (
      <div
        style={{
          alignSelf: 'flex-end',
          maxWidth: '85%',
          marginLeft: '16px',
          padding: '9px 13px',
          borderRadius: '12px 12px 3px 12px',
          background: 'rgba(96,63,41,0.4)',
          border: '1px solid rgba(218,195,166,0.3)',
          backdropFilter: 'blur(8px)',
          fontSize: '13px',
          color: '#fff',
          lineHeight: '1.5',
          wordBreak: 'break-word',
        }}
      >
        {message.content}
      </div>
    );
  }

  return (
    <div className="ai-prose" style={{ fontSize: '13px', lineHeight: '1.65', color: 'rgba(255,255,255,0.85)', wordBreak: 'break-word' }}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          p({ children }) { return <p style={{ marginBottom: '10px', lineHeight: '1.6' }}>{children}</p>; },
          code({ className, children }) {
            const match = /language-(\w+)/.exec(className ?? '');
            const str = String(children).replace(/\n$/, '');
            if (match) return <AiCodeBlock language={match[1]} code={str} onApply={onApply} onNewProject={onNewProject} />;
            return (
              <code style={{ background: 'rgba(81,68,59,0.18)', borderRadius: '3px', padding: '1px 5px', fontSize: '12px', fontFamily: "var(--font-mono)", color: '#ecbda0' }}>
                {children}
              </code>
            );
          },
          pre({ children }) { return <>{children}</>; },
          strong({ children }) { return <strong style={{ color: '#fff' }}>{children}</strong>; },
          em({ children }) { return <em style={{ color: 'rgba(255,255,255,0.8)', fontStyle: 'italic' }}>{children}</em>; },
          mark({ children }) { return <mark style={{ background: 'rgba(218,195,166,0.15)', color: 'inherit', borderRadius: '3px', padding: '1px 3px' }}>{children}</mark>; },
          ul({ children }) { return <ul style={{ paddingLeft: '16px', marginBottom: '10px', lineHeight: '1.6' }}>{children}</ul>; },
          ol({ children }) { return <ol style={{ paddingLeft: '16px', marginBottom: '10px', lineHeight: '1.6' }}>{children}</ol>; },
          li({ children }) { return <li style={{ marginBottom: '3px' }}>{children}</li>; },
          h1({ children }) { return <h1 style={{ fontSize: '14px', color: '#fff', marginBottom: '6px', marginTop: '14px' }}>{children}</h1>; },
          h2({ children }) { return <h2 style={{ fontSize: '14px', color: '#fff', marginBottom: '6px', marginTop: '12px' }}>{children}</h2>; },
          h3({ children }) { return <h3 style={{ fontSize: '13px', color: 'rgba(255,255,255,0.9)', marginBottom: '4px', marginTop: '10px' }}>{children}</h3>; },
          blockquote({ children }) {
            return <blockquote style={{ borderLeft: '3px solid rgba(218,195,166,0.4)', paddingLeft: '10px', margin: '8px 0', color: 'rgba(255,255,255,0.55)', fontStyle: 'italic' }}>{children}</blockquote>;
          },
          a({ href, children }) {
            return <a href={href} target="_blank" rel="noopener noreferrer" style={{ color: '#abccd8', textDecoration: 'underline', textUnderlineOffset: '2px' }}>{children}</a>;
          },
        }}
      >
        {message.content}
      </ReactMarkdown>
      {isStreaming && (
        <span style={{ display: 'inline-block', width: '7px', height: '14px', background: '#dac3a6', borderRadius: '2px', marginLeft: '2px', verticalAlign: 'middle', opacity: 0.8, animation: 'pulse 1s ease-in-out infinite' }} />
      )}
    </div>
  );
}

// ─── Context menu ────────────────────────────────────────────────────────────

interface CtxMenuItem {
  label: string;
  icon: React.ReactNode;
  danger?: boolean;
  action: () => void;
}

function ContextMenu({ x, y, items, onClose }: { x: number; y: number; items: CtxMenuItem[]; onClose: () => void }) {
  useEffect(() => {
    const h = () => onClose();
    window.addEventListener('click', h);
    return () => window.removeEventListener('click', h);
  }, [onClose]);

  return (
    <div
      style={{
        position: 'fixed',
        left: x,
        top: y,
        zIndex: 100,
        minWidth: '160px',
        padding: '4px',
        borderRadius: '8px',
        background: 'rgba(19,19,19,0.97)',
        border: '1px solid rgba(81,68,59,0.2)',
        backdropFilter: 'blur(16px)',
        boxShadow: '0 8px 32px rgba(0,0,0,0.6)',
      }}
    >
      {items.map((item) => (
        <button
          key={item.label}
          onClick={(e) => { e.stopPropagation(); item.action(); onClose(); }}
          style={{
            width: '100%',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '7px 10px',
            borderRadius: '5px',
            fontSize: '12px',
            color: item.danger ? '#EF4444' : 'rgba(255,255,255,0.7)',
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            textAlign: 'left',
            transition: 'background 0.1s',
          }}
          onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.background = item.danger ? 'rgba(239,68,68,0.12)' : 'rgba(81,68,59,0.15)'; }}
          onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.background = 'none'; }}
        >
          {item.icon}
          {item.label}
        </button>
      ))}
    </div>
  );
}

// ─── Time ago utility ────────────────────────────────────────────────────────

function timeAgo(dateStr: string): string {
  const diff = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000);
  if (diff < 60) return 'just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

// ─── Delete Confirm Modal ─────────────────────────────────────────────────────

function DeleteConfirmModal({ project, onConfirm, onClose }: { project: Project; onConfirm: () => void; onClose: () => void }) {
  return (
    <>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} style={{ position: 'fixed', inset: 0, zIndex: 40, background: 'rgba(0,0,0,0.6)' }} />
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
        style={{ position: 'fixed', inset: 0, zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none' }}
      >
        <div style={{ pointerEvents: 'auto', width: '360px', padding: '24px', borderRadius: '12px', background: 'rgba(19,19,19,0.97)', border: '1px solid rgba(81,68,59,0.2)', backdropFilter: 'blur(16px)', WebkitBackdropFilter: 'blur(16px)', boxShadow: '0 12px 40px rgba(0,0,0,0.6)' }}>
          <p style={{ fontSize: '15px', fontWeight: 600, color: '#fff', marginBottom: '8px' }}>Delete "{project.name}"?</p>
          <p style={{ fontSize: '13px', color: 'rgba(255,255,255,0.45)', marginBottom: '20px' }}>This cannot be undone. All files in this project will be permanently deleted.</p>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
            <button onClick={onClose} style={{ padding: '8px 16px', fontSize: '13px', color: 'rgba(255,255,255,0.5)', background: 'none', border: 'none', cursor: 'pointer' }}>Cancel</button>
            <button onClick={() => { onConfirm(); onClose(); }} style={{ padding: '8px 18px', fontSize: '13px', fontWeight: 600, color: '#fff', background: 'rgba(239,68,68,0.25)', border: '1px solid rgba(239,68,68,0.5)', borderRadius: '7px', cursor: 'pointer' }}>Delete</button>
          </div>
        </div>
      </motion.div>
    </>
  );
}

// ─── New Project Modal ────────────────────────────────────────────────────────

interface NewProjectModalProps {
  onClose: () => void;
  onCreate: (name: string, language: string) => void;
}

function NewProjectModal({ onClose, onCreate }: NewProjectModalProps) {
  const [name, setName] = useState('my-project');
  const [language, setLanguage] = useState('python');

  const handleCreate = () => {
    const trimmed = name.trim();
    if (!trimmed) return;
    onCreate(trimmed, language);
  };

  return (
    <>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        style={{ position: 'fixed', inset: 0, zIndex: 40, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)' }}
      />
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: -20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: -20 }}
        transition={{ duration: 0.2, ease: 'easeOut' }}
        style={{ position: 'fixed', inset: 0, zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px', pointerEvents: 'none' }}
      >
        <div
          style={{
            pointerEvents: 'auto',
            width: '100%',
            minWidth: '420px',
            maxWidth: '480px',
            background: 'rgba(19,19,19,0.95)',
            backdropFilter: 'blur(20px)',
            WebkitBackdropFilter: 'blur(20px)',
            border: '1px solid rgba(81,68,59,0.2)',
            borderRadius: '16px',
            boxShadow: '0 24px 80px rgba(0,0,0,0.7)',
            overflow: 'hidden',
          }}
        >
          {/* Header */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 24px', borderBottom: '1px solid rgba(81,68,59,0.15)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <MIcon name="add" size={16} color="#dac3a6" />
              <span style={{ fontSize: '14px', fontWeight: 600, color: '#fff' }}>New Project</span>
            </div>
            <button
              onClick={onClose}
              style={{ width: '28px', height: '28px', borderRadius: '6px', background: 'none', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: 'rgba(255,255,255,0.4)' }}
            >
              <MIcon name="close" size={15} />
            </button>
          </div>

          {/* Body */}
          <div style={{ padding: '24px 28px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div>
              <label style={{ fontSize: '13px', color: 'rgba(255,255,255,0.6)', display: 'block', marginBottom: '8px' }}>
                Project Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
                autoFocus
                style={{
                  width: '100%',
                  height: '44px',
                  padding: '10px 14px',
                  fontSize: '14px',
                  color: '#fff',
                  background: 'rgba(81,68,59,0.15)',
                  border: '1px solid rgba(81,68,59,0.25)',
                  borderRadius: '8px',
                  outline: 'none',
                  boxSizing: 'border-box',
                }}
              />
            </div>
            <div>
              <label style={{ fontSize: '13px', color: 'rgba(255,255,255,0.6)', display: 'block', marginBottom: '10px' }}>
                Language
              </label>

              {/* Group 1: Fully Supported */}
              <div style={{ marginBottom: '10px' }}>
                <p style={{ fontSize: '11px', fontWeight: 600, color: '#22C55E', marginBottom: '6px', letterSpacing: '0.04em' }}>
                  ● Fully Supported
                </p>
                <div style={{ display: 'flex', gap: '8px' }}>
                  {[{ value: 'python', label: 'Python' }, { value: 'java', label: 'Java' }].map((lang) => (
                    <button
                      key={lang.value}
                      onClick={() => setLanguage(lang.value)}
                      style={{
                        flex: 1,
                        height: '40px',
                        padding: '0 12px',
                        borderRadius: '8px',
                        fontSize: '13px',
                        fontWeight: 500,
                        cursor: 'pointer',
                        transition: 'all 0.15s',
                        background: language === lang.value ? 'rgba(218,195,166,0.2)' : 'rgba(81,68,59,0.15)',
                        border: `1px solid ${language === lang.value ? 'rgba(218,195,166,0.5)' : 'rgba(81,68,59,0.2)'}`,
                        color: language === lang.value ? '#fff' : 'rgba(255,255,255,0.75)',
                      }}
                    >
                      {lang.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Divider */}
              <div style={{ height: '1px', background: 'rgba(81,68,59,0.15)', margin: '8px 0' }} />

              {/* Group 2: Editor Only */}
              <div>
                <p style={{ fontSize: '11px', fontWeight: 600, color: 'rgba(255,255,255,0.4)', marginBottom: '6px', letterSpacing: '0.04em' }}>
                  ○ Editor Only
                </p>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
                  {[
                    { value: 'typescript', label: 'TypeScript' },
                    { value: 'javascript', label: 'JavaScript' },
                    { value: 'html', label: 'HTML' },
                    { value: 'cpp', label: 'C++' },
                    { value: 'c', label: 'C' },
                  ].map((lang) => (
                    <button
                      key={lang.value}
                      onClick={() => setLanguage(lang.value)}
                      style={{
                        height: '40px',
                        padding: '0 12px',
                        borderRadius: '8px',
                        fontSize: '13px',
                        fontWeight: 500,
                        cursor: 'pointer',
                        transition: 'all 0.15s',
                        opacity: language === lang.value ? 1 : 0.7,
                        background: language === lang.value ? 'rgba(81,68,59,0.25)' : 'rgba(81,68,59,0.12)',
                        border: `1px solid ${language === lang.value ? 'rgba(255,255,255,0.3)' : 'rgba(81,68,59,0.18)'}`,
                        color: language === lang.value ? '#fff' : 'rgba(255,255,255,0.55)',
                      }}
                    >
                      {lang.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '12px', padding: '16px 28px', borderTop: '1px solid rgba(81,68,59,0.15)' }}>
            <button onClick={onClose} style={{ height: '44px', padding: '0 16px', fontSize: '14px', color: 'rgba(255,255,255,0.5)', background: 'none', border: 'none', cursor: 'pointer' }}>
              Cancel
            </button>
            <motion.button
              whileTap={{ scale: 0.97 }}
              onClick={handleCreate}
              disabled={!name.trim()}
              style={{
                display: 'flex', alignItems: 'center', gap: '8px', height: '44px', padding: '0 24px', fontSize: '14px', fontWeight: 600, color: '#fff', borderRadius: '8px', border: 'none',
                cursor: name.trim() ? 'pointer' : 'default',
                background: name.trim() ? 'linear-gradient(135deg, #dac3a6 0%, #a28e73 100%)' : 'rgba(81,68,59,0.15)',
                opacity: name.trim() ? 1 : 0.5,
              }}
            >
              <MIcon name="add" size={14} />
              Create Project
            </motion.button>
          </div>
        </div>
      </motion.div>
    </>
  );
}

// ─── Rename modal ─────────────────────────────────────────────────────────────

function RenameModal({ currentName, onRename, onClose }: { currentName: string; onRename: (n: string) => void; onClose: () => void }) {
  const [value, setValue] = useState(currentName);
  return (
    <>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} style={{ position: 'fixed', inset: 0, zIndex: 40, background: 'rgba(0,0,0,0.5)' }} />
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
        style={{ position: 'fixed', inset: 0, zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none' }}
      >
        <div style={{ pointerEvents: 'auto', width: '320px', padding: '20px', borderRadius: '12px', background: 'rgba(19,19,19,0.97)', border: '1px solid rgba(81,68,59,0.2)', backdropFilter: 'blur(16px)', WebkitBackdropFilter: 'blur(16px)', boxShadow: '0 12px 40px rgba(0,0,0,0.6)' }}>
          <p style={{ fontSize: '13px', color: 'rgba(255,255,255,0.6)', marginBottom: '10px' }}>Rename file</p>
          <input
            autoFocus
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && value.trim()) { onRename(value.trim()); onClose(); } }}
            style={{ width: '100%', height: '40px', padding: '8px 12px', fontSize: '13px', color: '#fff', background: 'rgba(81,68,59,0.15)', border: '1px solid rgba(81,68,59,0.25)', borderRadius: '6px', outline: 'none', boxSizing: 'border-box' }}
          />
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '14px' }}>
            <button onClick={onClose} style={{ padding: '6px 14px', fontSize: '12px', color: 'rgba(255,255,255,0.5)', background: 'none', border: 'none', cursor: 'pointer' }}>Cancel</button>
            <button onClick={() => { if (value.trim()) { onRename(value.trim()); onClose(); } }} style={{ padding: '6px 14px', fontSize: '12px', color: '#fff', background: 'rgba(218,195,166,0.3)', border: '1px solid rgba(218,195,166,0.5)', borderRadius: '6px', cursor: 'pointer' }}>Rename</button>
          </div>
        </div>
      </motion.div>
    </>
  );
}

// ─── Define custom Monaco theme ──────────────────────────────────────────────

function defineCodeTheme(monaco: Monaco) {
  monaco.editor.defineTheme('codient-dark', {
    base: 'vs-dark',
    inherit: true,
    rules: [
      { token: 'keyword', foreground: 'dac3a6', fontStyle: 'bold' },
      { token: 'keyword.control', foreground: 'dac3a6' },
      { token: 'storage.type', foreground: 'dac3a6' },
      { token: 'string', foreground: 'ecbda0' },
      { token: 'string.quoted', foreground: 'ecbda0' },
      { token: 'comment', foreground: '50443e', fontStyle: 'italic' },
      { token: 'comment.line', foreground: '50443e', fontStyle: 'italic' },
      { token: 'comment.block', foreground: '50443e', fontStyle: 'italic' },
      { token: 'entity.name.function', foreground: 'abccd8' },
      { token: 'support.function', foreground: 'abccd8' },
      { token: 'variable', foreground: 'e5e2e1' },
      { token: 'variable.other', foreground: 'e5e2e1' },
      { token: 'number', foreground: 'ecbda0' },
      { token: 'type', foreground: 'dac3a6' },
      { token: 'type.identifier', foreground: 'abccd8' },
      { token: 'constant', foreground: 'ecbda0' },
      { token: 'delimiter', foreground: '9d8e86' },
      { token: 'operator', foreground: '9d8e86' },
      { token: 'identifier', foreground: 'e5e2e1' },
      // Python-specific
      { token: 'keyword.python', foreground: 'dac3a6' },
      { token: 'metatag', foreground: 'dac3a6' },
    ],
    colors: {
      'editor.background': '#131312',
      'editor.foreground': '#e5e2e1',
      'editor.lineHighlightBackground': '#1c1b1b',
      'editor.selectionBackground': '#50443e',
      'editor.inactiveSelectionBackground': '#353534',
      'editorCursor.foreground': '#dac3a6',
      'editorLineNumber.foreground': '#50443e',
      'editorLineNumber.activeForeground': '#9d8e86',
      'editorIndentGuide.background': '#201f1f',
      'editorIndentGuide.activeBackground': '#2a2a2a',
      'editor.selectionHighlightBackground': '#50443e22',
      'editorBracketMatch.background': '#dac3a622',
      'editorBracketMatch.border': '#dac3a644',
      'editorGutter.background': '#131312',
      'scrollbar.shadow': '#00000000',
      'scrollbarSlider.background': '#ffffff10',
      'scrollbarSlider.hoverBackground': '#ffffff18',
      'scrollbarSlider.activeBackground': '#ffffff20',
    },
  });
  monaco.editor.setTheme('codient-dark');
  registerLanguageCompletions(monaco);
}

// ─── IntelliSense completions ─────────────────────────────────────────────────

let completionsRegistered = false;

type CompletionModel = { getWordUntilPosition: (p: { lineNumber: number; column: number }) => { startColumn: number; endColumn: number } };
type CompletionPosition = { lineNumber: number; column: number };

function registerLanguageCompletions(monaco: Monaco) {
  if (completionsRegistered) return;
  completionsRegistered = true;

  const snippet = (
    label: string,
    insertText: string,
    detail: string,
    monaco: Monaco,
    range: { startLineNumber: number; endLineNumber: number; startColumn: number; endColumn: number },
  ) => ({
    label,
    kind: monaco.languages.CompletionItemKind.Snippet,
    insertText,
    insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
    detail,
    range,
  });

  // ── Python ──────────────────────────────────────────────────────────────────
  monaco.languages.registerCompletionItemProvider('python', {
    provideCompletionItems: (model: CompletionModel, position: CompletionPosition) => {
      const word = model.getWordUntilPosition(position);
      const range = { startLineNumber: position.lineNumber, endLineNumber: position.lineNumber, startColumn: word.startColumn, endColumn: word.endColumn };
      return { suggestions: [
        snippet('print', 'print(${1:value})', 'print(value)', monaco, range),
        snippet('def', 'def ${1:name}(${2:params}):\n\t${3:pass}', 'function definition', monaco, range),
        snippet('class', 'class ${1:Name}:\n\tdef __init__(self):\n\t\t${2:pass}', 'class definition', monaco, range),
        snippet('for', 'for ${1:item} in ${2:iterable}:\n\t${3:pass}', 'for loop', monaco, range),
        snippet('while', 'while ${1:condition}:\n\t${2:pass}', 'while loop', monaco, range),
        snippet('if', 'if ${1:condition}:\n\t${2:pass}', 'if statement', monaco, range),
        snippet('elif', 'elif ${1:condition}:\n\t${2:pass}', 'elif clause', monaco, range),
        snippet('else', 'else:\n\t${1:pass}', 'else clause', monaco, range),
        snippet('try', 'try:\n\t${1:pass}\nexcept ${2:Exception} as e:\n\t${3:print(e)}', 'try/except', monaco, range),
        snippet('import', 'import ${1:module}', 'import module', monaco, range),
        snippet('return', 'return ${1:value}', 'return statement', monaco, range),
        snippet('lambda', 'lambda ${1:args}: ${2:expression}', 'lambda function', monaco, range),
        snippet('len', 'len(${1:obj})', 'len(obj) → int', monaco, range),
        snippet('range', 'range(${1:stop})', 'range(stop)', monaco, range),
        snippet('str', 'str(${1:value})', 'str(value) → str', monaco, range),
        snippet('int', 'int(${1:value})', 'int(value) → int', monaco, range),
        snippet('float', 'float(${1:value})', 'float(value) → float', monaco, range),
        snippet('input', 'input(${1:"prompt: "})', 'input(prompt) → str', monaco, range),
        snippet('list', 'list(${1:iterable})', 'list(iterable)', monaco, range),
        snippet('dict', 'dict()', 'empty dict', monaco, range),
        snippet('enumerate', 'enumerate(${1:iterable})', 'enumerate(iterable)', monaco, range),
        snippet('zip', 'zip(${1:a}, ${2:b})', 'zip iterables', monaco, range),
        snippet('open', 'open(${1:"file.txt"}, ${2:"r"})', 'open file', monaco, range),
      ]};
    },
  });

  // ── JavaScript ───────────────────────────────────────────────────────────────
  const jsSnippets = (monaco: Monaco, range: { startLineNumber: number; endLineNumber: number; startColumn: number; endColumn: number }) => [
    snippet('console.log', 'console.log(${1:value});', 'log to console', monaco, range),
    snippet('console.error', 'console.error(${1:value});', 'log error', monaco, range),
    snippet('function', 'function ${1:name}(${2:params}) {\n\t${3}\n}', 'function declaration', monaco, range),
    snippet('const', 'const ${1:name} = ${2:value};', 'const declaration', monaco, range),
    snippet('let', 'let ${1:name} = ${2:value};', 'let declaration', monaco, range),
    snippet('var', 'var ${1:name} = ${2:value};', 'var declaration', monaco, range),
    snippet('arrow', '(${1:params}) => ${2:expression}', 'arrow function', monaco, range),
    snippet('async', 'async function ${1:name}(${2:params}) {\n\t${3}\n}', 'async function', monaco, range),
    snippet('await', 'await ${1:promise}', 'await expression', monaco, range),
    snippet('forEach', '.forEach((${1:item}) => {\n\t${2}\n})', 'forEach loop', monaco, range),
    snippet('map', '.map((${1:item}) => ${2:item})', 'map array', monaco, range),
    snippet('filter', '.filter((${1:item}) => ${2:condition})', 'filter array', monaco, range),
    snippet('reduce', '.reduce((${1:acc}, ${2:cur}) => ${3:acc}, ${4:initial})', 'reduce array', monaco, range),
    snippet('fetch', "fetch('${1:url}')\n\t.then(res => res.json())\n\t.then(data => ${2:console.log(data)})", 'fetch API', monaco, range),
    snippet('JSON.parse', 'JSON.parse(${1:jsonString})', 'parse JSON', monaco, range),
    snippet('JSON.stringify', 'JSON.stringify(${1:value}, null, 2)', 'stringify to JSON', monaco, range),
    snippet('document.getElementById', "document.getElementById('${1:id}')", 'get element by id', monaco, range),
    snippet('addEventListener', "addEventListener('${1:click}', (${2:e}) => {\n\t${3}\n})", 'add event listener', monaco, range),
    snippet('setTimeout', 'setTimeout(() => {\n\t${1}\n}, ${2:1000})', 'set timeout', monaco, range),
    snippet('try', 'try {\n\t${1}\n} catch (${2:err}) {\n\t${3:console.error(err)}\n}', 'try/catch', monaco, range),
    snippet('class', 'class ${1:Name} {\n\tconstructor(${2:params}) {\n\t\t${3}\n\t}\n}', 'class definition', monaco, range),
  ];
  monaco.languages.registerCompletionItemProvider('javascript', {
    provideCompletionItems: (model: CompletionModel, position: CompletionPosition) => {
      const word = model.getWordUntilPosition(position);
      const range = { startLineNumber: position.lineNumber, endLineNumber: position.lineNumber, startColumn: word.startColumn, endColumn: word.endColumn };
      return { suggestions: jsSnippets(monaco, range) };
    },
  });

  // ── TypeScript (JS + type-specific) ─────────────────────────────────────────
  monaco.languages.registerCompletionItemProvider('typescript', {
    provideCompletionItems: (model: CompletionModel, position: CompletionPosition) => {
      const word = model.getWordUntilPosition(position);
      const range = { startLineNumber: position.lineNumber, endLineNumber: position.lineNumber, startColumn: word.startColumn, endColumn: word.endColumn };
      return { suggestions: [
        ...jsSnippets(monaco, range),
        snippet('interface', 'interface ${1:Name} {\n\t${2:prop}: ${3:type};\n}', 'interface definition', monaco, range),
        snippet('type', 'type ${1:Name} = ${2:string | number};', 'type alias', monaco, range),
        snippet('enum', 'enum ${1:Name} {\n\t${2:Value1},\n\t${3:Value2},\n}', 'enum definition', monaco, range),
        snippet('generic', '<${1:T}>', 'generic type', monaco, range),
        snippet('as', '${1:value} as ${2:Type}', 'type assertion', monaco, range),
      ]};
    },
  });

  // ── Java ─────────────────────────────────────────────────────────────────────
  monaco.languages.registerCompletionItemProvider('java', {
    provideCompletionItems: (model: CompletionModel, position: CompletionPosition) => {
      const word = model.getWordUntilPosition(position);
      const range = { startLineNumber: position.lineNumber, endLineNumber: position.lineNumber, startColumn: word.startColumn, endColumn: word.endColumn };
      return { suggestions: [
        snippet('sout', 'System.out.println(${1:value});', 'print to stdout', monaco, range),
        snippet('System.out.println', 'System.out.println(${1:value});', 'print to stdout', monaco, range),
        snippet('main', 'public static void main(String[] args) {\n\t${1}\n}', 'main method', monaco, range),
        snippet('public class Main', 'public class Main {\n\tpublic static void main(String[] args) {\n\t\t${1}\n\t}\n}', 'Main class template', monaco, range),
        snippet('for', 'for (int ${1:i} = 0; ${1:i} < ${2:n}; ${1:i}++) {\n\t${3}\n}', 'for loop', monaco, range),
        snippet('foreach', 'for (${1:Type} ${2:item} : ${3:collection}) {\n\t${4}\n}', 'enhanced for', monaco, range),
        snippet('while', 'while (${1:condition}) {\n\t${2}\n}', 'while loop', monaco, range),
        snippet('if', 'if (${1:condition}) {\n\t${2}\n}', 'if statement', monaco, range),
        snippet('ArrayList', 'ArrayList<${1:Type}> ${2:list} = new ArrayList<>();', 'ArrayList', monaco, range),
        snippet('HashMap', 'HashMap<${1:Key}, ${2:Value}> ${3:map} = new HashMap<>();', 'HashMap', monaco, range),
        snippet('import java.util.Scanner', 'import java.util.Scanner;', 'Scanner import', monaco, range),
        snippet('Scanner', 'Scanner ${1:sc} = new Scanner(System.in);', 'new Scanner', monaco, range),
        snippet('try', 'try {\n\t${1}\n} catch (${2:Exception} e) {\n\t${3:e.printStackTrace()}\n}', 'try/catch', monaco, range),
        snippet('String.format', 'String.format("${1:%s}", ${2:value})', 'format string', monaco, range),
        snippet('int[]', 'int[] ${1:arr} = new int[${2:size}];', 'int array', monaco, range),
      ]};
    },
  });
}

// ─── Activity Bar icons ──────────────────────────────────────────────────────

const ACTIVITY_ICONS: { id: string; icon: React.ReactNode; tooltip: string }[] = [
  { id: 'explorer', icon: <MIcon name="folder_open" size={20} />, tooltip: 'Explorer' },
  { id: 'projects', icon: <MIcon name="folder" size={20} />, tooltip: 'Projects' },
];

function langBadgeColor(lang: string): string {
  const m: Record<string, string> = {
    python: 'rgba(59,130,246,0.25)', javascript: 'rgba(234,179,8,0.25)', typescript: 'rgba(59,130,246,0.25)',
    java: 'rgba(239,68,68,0.25)', cpp: 'rgba(168,85,247,0.25)', c: 'rgba(168,85,247,0.25)', html: 'rgba(249,115,22,0.25)',
  };
  return m[lang] ?? 'rgba(81,68,59,0.18)';
}

// ─── Main Component ──────────────────────────────────────────────────────────

export default function ProjectMode() {
  const user = useAppStore((s) => s.user);
  const sidebarOpen = useAppStore((s) => s.sidebarOpen);
  const setMode = useAppStore((s) => s.setMode);
  const pendingProjectSetup = useAppStore((s) => s.pendingProjectSetup);
  const setPendingProjectSetup = useAppStore((s) => s.setPendingProjectSetup);
  const setPendingStudyMessage = useAppStore((s) => s.setPendingStudyMessage);
  const {
    projects,
    activeProject,
    setActiveProject,
    saveStatus,
    saveProject,
    scheduleAutoSave,
    createProject,
    deleteProject,
    renameProject,
    updateProjectFiles,
  } = useProjects();

  const [projectName, setProjectName] = useState('my-project');
  const [projectLanguage, setProjectLanguage] = useState('python');
  const [files, setFiles] = useState<ProjectFile[]>(LANGUAGE_STARTERS.python);
  const [activeFile, setActiveFile] = useState<ProjectFile>(LANGUAGE_STARTERS.python[0]);
  const [openFiles, setOpenFiles] = useState<ProjectFile[]>([LANGUAGE_STARTERS.python[0]]);
  const [fileContents, setFileContents] = useState<Record<string, string>>(
    Object.fromEntries(LANGUAGE_STARTERS.python.map((f) => [f.name, f.content])),
  );
  const [output, setOutput] = useState<string>('');
  const [isRunning, setIsRunning] = useState(false);
  const [showTerminal, setShowTerminal] = useState(false);
  const [showAI, setShowAI] = useState(false);
  const [aiInput, setAiInput] = useState('');
  const [aiMessages, setAiMessages] = useState<CodeMessage[]>([]);
  const [isAiStreaming, setIsAiStreaming] = useState(false);
  const [explorerOpen, setExplorerOpen] = useState(true);
  const [activeActivity, setActiveActivity] = useState<string>('explorer');
  const [showNewProject, setShowNewProject] = useState(false);
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; file: ProjectFile } | null>(null);
  const [renameFile, setRenameFile] = useState<ProjectFile | null>(null);
  const [terminalTab, setTerminalTab] = useState<'output' | 'preview'>('output');
  const [stdin, setStdin] = useState('');
  const stdinRef = useRef<HTMLTextAreaElement>(null);
  const [showPreview, setShowPreview] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<Project | null>(null);
  const [renamingProjectId, setRenamingProjectId] = useState<string | null>(null);
  const [renameProjectValue, setRenameProjectValue] = useState('');
  const [projectCtxMenu, setProjectCtxMenu] = useState<{ x: number; y: number; project: Project } | null>(null);
  const [hoveredProjectId, setHoveredProjectId] = useState<string | null>(null);
  const handleRunRef = useRef<() => Promise<void>>(() => Promise.resolve());
  const aiAbortRef = useRef<AbortController | null>(null);
  const aiPanelEndRef = useRef<HTMLDivElement>(null);
  const aiInputRef = useRef<HTMLTextAreaElement>(null);
  const filesRef = useRef<ProjectFile[]>(files);
  const fileContentsRef = useRef<Record<string, string>>(fileContents);
  const editorRef = useRef<IStandaloneCodeEditor | null>(null);
  const monacoRef = useRef<Monaco | null>(null);
  const analysisTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const analysisAbortRef = useRef<AbortController | null>(null);
  const [codeIssues, setCodeIssues] = useState<Array<{ line: number; severity: 'error' | 'warning' | 'info'; message: string }>>([]);
  const [showProblems, setShowProblems] = useState(false);
  const [aiSuggestion, setAiSuggestion] = useState<{ suggestion: string; type: 'refactor' | 'bug' | 'improvement' } | null>(null);
  const [showAiSuggestion, setShowAiSuggestion] = useState(false);
  const suggestionDismissUntilRef = useRef<number>(0);
  const suggestionAbortRef = useRef<AbortController | null>(null);
  const suggestionTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Keep refs in sync for use inside callbacks
  useEffect(() => { filesRef.current = files; }, [files]);
  useEffect(() => { fileContentsRef.current = fileContents; }, [fileContents]);

  // Clear markers + issues when switching files
  useEffect(() => {
    setCodeIssues([]);
    setShowProblems(false);
    if (monacoRef.current && editorRef.current) {
      const model = editorRef.current.getModel();
      if (model) monacoRef.current.editor.setModelMarkers(model, 'codeagent', []);
    }
  }, [activeFile.name]);

  // Silent code analysis — runs after 1.5s debounce, sets Monaco markers
  const analyzeCode = useCallback(async (code: string, language: string) => {
    if (code.length < 15) return;
    if (analysisAbortRef.current) analysisAbortRef.current.abort();
    const ac = new AbortController();
    analysisAbortRef.current = ac;

    const prompt = `Analyze this ${language} code for issues. Respond with ONLY a raw JSON array — no explanation, no markdown, no text outside the array.\nFormat: [{"line": 5, "severity": "error", "message": "description"}]\nIf no issues, respond with: []\n\nCode:\n\`\`\`${language}\n${code}\n\`\`\``;

    const ANALYSIS_SYSTEM = 'You are a code analysis tool. Respond with ONLY a valid JSON array of issues found. No text, no markdown fences, just the raw JSON array starting with [ and ending with ].';

    let fullText = '';
    await streamCodeResponse(
      [{ role: 'user', content: prompt }],
      ac.signal,
      {
        onToken: (token) => { fullText += token; },
        onDone: (text) => {
          if (ac.signal.aborted) return;
          try {
            let json = text.trim();
            // Strip any markdown fences just in case
            const fence = /```(?:json)?\s*([\s\S]*?)```/.exec(json);
            if (fence) json = fence[1].trim();
            // Extract first JSON array found
            const arrMatch = /\[[\s\S]*\]/.exec(json);
            if (arrMatch) json = arrMatch[0];
            const issues = JSON.parse(json) as Array<{ line: number; severity: string; message: string }>;
            if (!Array.isArray(issues)) return;
            const typed = issues.filter(
              (i): i is { line: number; severity: 'error' | 'warning' | 'info'; message: string } =>
                typeof i.line === 'number' && i.line > 0 && typeof i.message === 'string',
            );
            setCodeIssues(typed);
            if (typed.length > 0) setShowProblems(true);
            // Apply Monaco markers
            if (monacoRef.current && editorRef.current) {
              const model = editorRef.current.getModel();
              if (model) {
                const m = monacoRef.current;
                const markers = typed.map((issue) => ({
                  startLineNumber: issue.line,
                  endLineNumber: issue.line,
                  startColumn: 1,
                  endColumn: model.getLineLength(Math.min(issue.line, model.getLineCount())) + 1,
                  message: issue.message,
                  severity:
                    issue.severity === 'error'
                      ? m.MarkerSeverity.Error
                      : issue.severity === 'warning'
                        ? m.MarkerSeverity.Warning
                        : m.MarkerSeverity.Info,
                }));
                m.editor.setModelMarkers(model, 'codeagent', markers);
              }
            }
          } catch {
            // Not parseable JSON — ignore silently
          }
        },
        onError: () => { /* silent */ },
      },
      ANALYSIS_SYSTEM,
    );
  }, []);

  // Debounced AI suggestion bubble — fires 2.5s after typing stops
  const fetchSuggestion = useCallback(async (code: string, language: string) => {
    if (code.length < 30) return;
    if (Date.now() < suggestionDismissUntilRef.current) return;
    if (suggestionAbortRef.current) suggestionAbortRef.current.abort();
    const ac = new AbortController();
    suggestionAbortRef.current = ac;

    const prompt = `Analyze this ${language} code silently. If you see a specific improvement, refactor opportunity, or bug, return ONLY this JSON: {"found": true, "suggestion": "one sentence", "type": "refactor"}. Replace "refactor" with "bug" or "improvement" as appropriate. If code looks fine return: {"found": false}. Be very selective — only suggest when truly valuable. Max 1 suggestion.\n\nCode:\n\`\`\`${language}\n${code}\n\`\`\``;

    const SUGGESTION_SYSTEM = 'You are a code review tool. Respond with ONLY valid JSON. No text, no markdown, just the JSON object.';

    let fullText = '';
    await streamCodeResponse(
      [{ role: 'user', content: prompt }],
      ac.signal,
      {
        onToken: (token) => { fullText += token; },
        onDone: (text) => {
          if (ac.signal.aborted) return;
          try {
            let json = text.trim();
            const fence = /```(?:json)?\s*([\s\S]*?)```/.exec(json);
            if (fence) json = fence[1].trim();
            const objMatch = /\{[\s\S]*\}/.exec(json);
            if (objMatch) json = objMatch[0];
            const result = JSON.parse(json) as { found: boolean; suggestion?: string; type?: 'refactor' | 'bug' | 'improvement' };
            if (result.found && result.suggestion) {
              setAiSuggestion({ suggestion: result.suggestion, type: result.type ?? 'improvement' });
              setShowAiSuggestion(true);
            } else {
              setShowAiSuggestion(false);
            }
          } catch { /* ignore */ }
        },
        onError: () => { /* silent */ },
      },
      SUGGESTION_SYSTEM,
    );
  }, []);

  // When projects load and no active project yet, load the first one
  useEffect(() => {
    if (projects.length > 0 && !activeProject) {
      loadProjectIntoEditor(projects[0]);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projects]);

  // ── Project management ──

  const loadProjectIntoEditor = useCallback((project: Project) => {
    const pFiles = (project.files ?? []) as ProjectFile[];
    const first = pFiles[0] ?? LANGUAGE_STARTERS.python[0];
    setActiveProject(project);
    setProjectName(project.name);
    setProjectLanguage(project.language);
    setFiles(pFiles);
    setActiveFile(first);
    setOpenFiles([first]);
    setFileContents(Object.fromEntries(pFiles.map((f) => [f.name, f.content])));
    setOutput('');
    setAiMessages([]);
  }, [setActiveProject]);

  const handleCreateProject = async (name: string, language: string) => {
    const starters = LANGUAGE_STARTERS[language] ?? LANGUAGE_STARTERS.python;
    const project = await createProject(name, language, starters);
    if (project) {
      loadProjectIntoEditor({ ...project, files: starters });
      toast.success(`Project "${name}" created`);
    } else {
      toast.error('Failed to create project');
    }
    setShowNewProject(false);
  };

  // ── AI panel: apply code to current editor file ──
  const handleApplyToEditor = useCallback((code: string) => {
    if (!activeFile) return;
    setFileContents((prev) => ({ ...prev, [activeFile.name]: code }));
    toast.success('Code applied to editor');
  }, [activeFile]);

  // ── AI panel: create new project from AI code ──
  const handleNewProjectFromAI = useCallback(async (code: string, lang: string) => {
    const lastUserMsg = [...aiMessages].reverse().find((m) => m.role === 'user');
    const words = lastUserMsg?.content.split(/\s+/).slice(0, 4).join(' ') ?? 'AI Code';
    const name = `AI: ${words}`;
    const starters = LANGUAGE_STARTERS[lang] ?? LANGUAGE_STARTERS.python;
    const files = [{ ...starters[0], content: code }, ...starters.slice(1)];
    const project = await createProject(name, lang, files);
    if (project) {
      loadProjectIntoEditor({ ...project, files });
      toast.success('Project created with AI code!');
    }
  }, [aiMessages, createProject, loadProjectIntoEditor]);

  // ── Handle pending project setup from Study Mode ──
  useEffect(() => {
    if (!pendingProjectSetup) return;
    const { name, language, code } = pendingProjectSetup;
    const starters = LANGUAGE_STARTERS[language] ?? LANGUAGE_STARTERS.python;
    const files = [{ ...starters[0], content: code }, ...starters.slice(1)];
    void createProject(name, language, files).then((project) => {
      if (project) {
        loadProjectIntoEditor({ ...project, files });
        toast.success(`Project "${name}" created from Study Mode`);
      }
    });
    setPendingProjectSetup(null);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingProjectSetup]);

  // ── Auto-save on file content change ──
  const handleEditorChangeWithSave = useCallback(
    (value: string | undefined) => {
      if (value === undefined) return;
      setFileContents((prev) => {
        const next = { ...prev, [activeFile.name]: value };
        fileContentsRef.current = next;
        if (activeProject) {
          scheduleAutoSave(activeProject, filesRef.current, next);
        }
        return next;
      });
      // Debounced silent analysis (1.5s after user stops typing)
      if (analysisTimerRef.current) clearTimeout(analysisTimerRef.current);
      analysisTimerRef.current = setTimeout(() => {
        void analyzeCode(value, activeFile.language);
      }, 1500);
      // Debounced AI suggestion (2.5s after typing stops)
      if (suggestionTimerRef.current) clearTimeout(suggestionTimerRef.current);
      suggestionTimerRef.current = setTimeout(() => {
        void fetchSuggestion(value, activeFile.language);
      }, 2500);
    },
    [activeFile.name, activeFile.language, activeProject, scheduleAutoSave, analyzeCode, fetchSuggestion],
  );

  // ── Keyboard shortcuts ──
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ctrl+S — save project
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        if (activeProject) {
          void saveProject(activeProject, filesRef.current, fileContentsRef.current);
        }
        return;
      }
      // Ctrl+` — toggle terminal
      if ((e.ctrlKey || e.metaKey) && e.key === '`') {
        e.preventDefault();
        setShowTerminal((v) => !v);
        return;
      }
      // Ctrl+Enter — run code
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        void handleRunRef.current();
        return;
      }
      // Escape — close context menus / modals
      if (e.key === 'Escape') {
        setContextMenu(null);
        setProjectCtxMenu(null);
        setDeleteConfirm(null);
        setRenameFile(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeProject, saveProject]);

  const handleFileOpen = (file: ProjectFile) => {
    setActiveFile(file);
    if (!openFiles.find((f) => f.name === file.name)) {
      setOpenFiles((prev) => [...prev, file]);
    }
  };

  const handleFileClose = (file: ProjectFile, e: React.MouseEvent) => {
    e.stopPropagation();
    const remaining = openFiles.filter((f) => f.name !== file.name);
    setOpenFiles(remaining);
    if (activeFile.name === file.name) {
      setActiveFile(remaining[remaining.length - 1] ?? files[0]);
    }
  };

  const handleEditorChange = handleEditorChangeWithSave;

  const handleNewFile = useCallback(() => {
    const name = `untitled_${filesRef.current.length + 1}.py`;
    const newFile: ProjectFile = { name, path: name, language: 'python', content: '' };
    setFiles((prev) => {
      const next = [...prev, newFile];
      filesRef.current = next;
      if (activeProject) {
        void updateProjectFiles(activeProject, next, fileContentsRef.current);
      }
      return next;
    });
    setFileContents((prev) => {
      const next = { ...prev, [name]: '' };
      fileContentsRef.current = next;
      return next;
    });
    handleFileOpen(newFile);
    toast.info(`File "${name}" created`);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeProject, updateProjectFiles]);

  const handleDeleteFile = useCallback((file: ProjectFile) => {
    setFiles((prev) => {
      const next = prev.filter((f) => f.name !== file.name);
      filesRef.current = next;
      if (activeProject) {
        const contents = { ...fileContentsRef.current };
        delete contents[file.name];
        void updateProjectFiles(activeProject, next, contents);
      }
      return next;
    });
    setOpenFiles((prev) => prev.filter((f) => f.name !== file.name));
    setFileContents((prev) => {
      const next = { ...prev };
      delete next[file.name];
      fileContentsRef.current = next;
      return next;
    });
    if (activeFile.name === file.name) {
      const remaining = filesRef.current.filter((f) => f.name !== file.name);
      if (remaining.length > 0) setActiveFile(remaining[0]);
    }
    toast.warning(`File "${file.name}" deleted`);
  }, [activeFile.name, activeProject, updateProjectFiles]);

  const handleRenameFile = useCallback((oldFile: ProjectFile, newName: string) => {
    const ext = newName.split('.').pop() ?? '';
    const langMap: Record<string, string> = { py: 'python', js: 'javascript', ts: 'typescript', java: 'java', cpp: 'cpp', c: 'c', jsx: 'javascript', tsx: 'typescript', css: 'css', html: 'html', json: 'json' };
    const newLang = langMap[ext] ?? oldFile.language;

    setFiles((prev) => {
      const next = prev.map((f) => f.name === oldFile.name ? { ...f, name: newName, path: newName, language: newLang } : f);
      filesRef.current = next;
      setFileContents((contents) => {
        const nextC = { ...contents };
        const content = nextC[oldFile.name] ?? '';
        delete nextC[oldFile.name];
        nextC[newName] = content;
        fileContentsRef.current = nextC;
        if (activeProject) void updateProjectFiles(activeProject, next, nextC);
        return nextC;
      });
      return next;
    });
    setOpenFiles((prev) => prev.map((f) => f.name === oldFile.name ? { ...f, name: newName, path: newName, language: newLang } : f));
    if (activeFile.name === oldFile.name) {
      setActiveFile((prev) => ({ ...prev, name: newName, path: newName, language: newLang }));
    }
  }, [activeFile.name, activeProject, updateProjectFiles]);

  // ── File context menu ──

  const handleFileContextMenu = (e: React.MouseEvent, file: ProjectFile) => {
    e.preventDefault();
    setContextMenu({ x: e.clientX, y: e.clientY, file });
  };

  // ── Code execution ──

  const isHtml = activeFile.language === 'html';
  const isRunnable = (RUNNABLE_LANGUAGES as readonly string[]).includes(activeFile.language);

  const formatTimestamp = () => {
    const d = new Date();
    return d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  };

  const formatMemory = (kb: number): string => {
    if (kb >= 1024) return (kb / 1024).toFixed(1) + ' MB';
    return kb + ' KB';
  };

  const handleRun = async () => {
    const rawCode = fileContents[activeFile.name] ?? activeFile.content;

    // HTML → open Preview tab instead of executing
    if (isHtml) {
      setShowTerminal(true);
      setTerminalTab('preview');
      setShowPreview(true);
      return;
    }

    // Read stdin directly from the DOM ref to guarantee fresh value
    const stdinValue = stdinRef.current?.value ?? '';

    setIsRunning(true);
    setShowTerminal(true);
    setTerminalTab('output');

    const timestamp = formatTimestamp();
    const header = `\n▶ Run at ${timestamp} — ${activeFile.name}\n${'─'.repeat(40)}\n`;
    setOutput((prev) => prev + header);

    try {
      const lang = activeFile.language;

      // Java — rename any public class to "Main" for Judge0
      let codeToRun = rawCode;
      if (lang === 'java') {
        codeToRun = rawCode.replace(/public\s+class\s+\w+/g, 'public class Main');
      }

      const langMap: Record<string, number> = { python: 71, javascript: 63, typescript: 74, java: 62, cpp: 54, c: 50 };
      const languageId = langMap[lang];
      if (!languageId) {
        setOutput((p) => p + `[error] Language "${lang}" is not supported for execution.\n`);
        setIsRunning(false);
        return;
      }

      const executeUrl = (import.meta.env.VITE_EXECUTE_API_URL as string | undefined) ?? null;

      if (!executeUrl) {
        simulateOutput();
        return;
      }

      // Submit & poll via edge function proxy (Judge0 key is a Supabase secret)
      const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
      const execHeaders: Record<string, string> = { 'Content-Type': 'application/json' };
      if (anonKey) { execHeaders['apikey'] = anonKey; execHeaders['Authorization'] = `Bearer ${anonKey}`; }

      const executeRes = await fetch(executeUrl, {
        method: 'POST',
        headers: execHeaders,
        body: JSON.stringify({ language_id: languageId, source_code: codeToRun, stdin: stdinValue }),
      });

      if (!executeRes.ok) {
        const errText = await executeRes.text();
        setOutput((p) => p + `[error] Execution server error: ${errText}\n`);
        setIsRunning(false);
        return;
      }

      const result = (await executeRes.json()) as Record<string, unknown>;

      const status = result.status as Record<string, unknown> | undefined;
      const statusId = status ? (status.id as number) : 0;
      const stdout = typeof result.stdout === 'string' ? result.stdout : '';
      const stderr = typeof result.stderr === 'string' ? result.stderr : '';
      const compileOut = typeof result.compile_output === 'string' ? result.compile_output : '';
      const time = typeof result.time === 'string' ? result.time : '0';
      const memory = typeof result.memory === 'number' ? result.memory : 0;

      let finalOutput = '';

      // Status 6 = compilation error
      if (statusId === 6 && compileOut) {
        finalOutput += `[compile error]\n${compileOut}`;
      } else {
        if (stdout) finalOutput += stdout;
        if (stderr) {
          // If stdout has content, stderr is a warning (amber); otherwise it's an error (red)
          if (stdout && stdout.trim()) {
            finalOutput += `\n[warning]\n${stderr}`;
          } else {
            finalOutput += `\n[error]\n${stderr}`;
          }
        }
        if (compileOut) finalOutput += `\n[compile warning]\n${compileOut}`;
        if (!stdout && !stderr && !compileOut) finalOutput = '(no output)';
      }

      // Execution failed (runtime error, etc.)
      if (statusId > 4 && statusId !== 6) {
        const statusDesc = status ? (status.description as string) ?? 'Unknown error' : 'Unknown error';
        finalOutput += `\n[error] Execution failed: ${statusDesc}`;
      }

      finalOutput += `\n\nExecuted in ${time}s · Memory: ${formatMemory(memory)}`;
      setOutput((p) => p + finalOutput + '\n');
    } catch (err) {
      setOutput(
        (p) => p + `[error] Could not connect to execution server.\n${err instanceof Error ? err.message : String(err)}\n`,
      );
    } finally {
      setIsRunning(false);
      setStdin('');
    }
  };

  // Keep ref in sync so the Ctrl+Enter keyboard handler always calls the latest version
  handleRunRef.current = handleRun;

  const simulateOutput = () => {
    setTimeout(() => {
      setOutput(
        (p) => p + `Hello, World!\nSum of [1, 2, 3, 4, 5] = 15\n\nExecuted in 0.02s · Memory: 3.2 MB\n(simulated — deploy the execute edge function and add VITE_EXECUTE_API_URL to .env)\n`,
      );
      setIsRunning(false);
    }, 800);
  };

  // ── AI panel ──

  useEffect(() => {
    aiPanelEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [aiMessages]);

  const handleAiStop = () => { aiAbortRef.current?.abort(); };

  const handleAISend = useCallback(async () => {
    const msg = aiInput.trim();
    if (!msg || isAiStreaming) return;

    // If user asks to run/execute non-runnable language, respond locally without API call
    const isAskingToRun = /\b(run|execute|compile|test this|run this|execute this)\b/i.test(msg);
    const currentLangIsRunnable = (RUNNABLE_LANGUAGES as readonly string[]).includes(activeFile.language);
    if (isAskingToRun && !currentLangIsRunnable && activeFile.language !== 'html') {
      const langLabel = activeFile.language.charAt(0).toUpperCase() + activeFile.language.slice(1);
      const noRunMsg: CodeMessage = { role: 'user', content: msg };
      const replyMsg: CodeMessage = {
        role: 'assistant',
        content: `**${langLabel} code cannot be executed here.**\n\nExecution is only supported for **Python** and **Java**. ${langLabel} files can be edited and reviewed by the AI, but cannot be run directly.\n\nIf you'd like, I can help you:\n- Review and improve your ${langLabel} code\n- Explain what it does\n- Find bugs or suggest fixes`,
      };
      setAiMessages((prev) => [...prev, noRunMsg, replyMsg]);
      setAiInput('');
      return;
    }

    const currentCode = fileContents[activeFile.name] ?? activeFile.content;
    const contextPrefix = `**Current file: ${activeFile.name}**\n\`\`\`${activeFile.language}\n${currentCode}\n\`\`\`\n\n`;
    const fullUserContent = contextPrefix + msg;
    const displayMessage: CodeMessage = { role: 'user', content: msg };
    const apiMessage: CodeMessage = { role: 'user', content: fullUserContent };
    const historyForApi: CodeMessage[] = [...aiMessages.map((m) => ({ role: m.role, content: m.content })), apiMessage];

    setAiMessages((prev) => [...prev, displayMessage]);
    setAiInput('');
    setIsAiStreaming(true);
    setAiMessages((prev) => [...prev, { role: 'assistant', content: '' }]);

    const abortController = new AbortController();
    aiAbortRef.current = abortController;

    const customCodePrompt = useAgentConfigStore.getState().codePrompt;
    await streamCodeResponse(historyForApi, abortController.signal, {
      onToken: (token) => {
        setAiMessages((prev) => {
          const updated = [...prev];
          const last = updated[updated.length - 1];
          if (last?.role === 'assistant') {
            updated[updated.length - 1] = { ...last, content: last.content + token };
          }
          return updated;
        });
      },
      onDone: (fullText) => {
        setAiMessages((prev) => {
          const updated = [...prev];
          const last = updated[updated.length - 1];
          if (last?.role === 'assistant') updated[updated.length - 1] = { role: 'assistant', content: fullText };
          return updated;
        });
        setIsAiStreaming(false);
        aiAbortRef.current = null;
        aiInputRef.current?.focus();
      },
      onError: (error) => {
        setAiMessages((prev) => {
          const updated = [...prev];
          const last = updated[updated.length - 1];
          if (last?.role === 'assistant' && last.content === '') {
            updated[updated.length - 1] = { role: 'assistant', content: `Error: ${error}` };
          }
          return updated;
        });
        setIsAiStreaming(false);
        aiAbortRef.current = null;
      },
    }, customCodePrompt);
  }, [aiInput, isAiStreaming, aiMessages, activeFile, fileContents]);

  // ── Render ──

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column', background: '#131312', overflow: 'visible' }}>

      {/* ═══ Top Navbar ═══ */}
      <div
        style={{
          height: '56px',
          minHeight: '56px',
          display: 'flex',
          alignItems: 'center',
          padding: '0 16px',
          gap: '16px',
          flexShrink: 0,
          background: '#1c1c1c',
        }}
      >
        {/* Left: Logo + Breadcrumb */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flexShrink: 0 }}>
          <span className="font-headline" style={{ fontSize: '18px', fontWeight: 500, color: '#e5e2e1' }}>DualAssist</span>
          <nav style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <span
              className="font-label"
              style={{ fontSize: '11px', letterSpacing: '0.2em', textTransform: 'uppercase', color: 'rgba(212,195,186,0.6)', cursor: 'pointer' }}
              onClick={() => setActiveActivity('explorer')}
            >
              {projectName}
            </span>
            <MIcon name="chevron_right" size={14} color="rgba(212,195,186,0.4)" />
            <span className="font-label" style={{ fontSize: '11px', letterSpacing: '0.2em', textTransform: 'uppercase', color: '#90d0e3', fontWeight: 500 }}>
              {activeFile.name}
            </span>
          </nav>
        </div>

        {/* Center: Mode switcher pill */}
        <div style={{ flex: 1, display: 'flex', justifyContent: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', padding: '4px', borderRadius: '9999px', background: '#0e0e0e', border: '1px solid rgba(80,68,62,0.1)' }}>
            <button
              onClick={() => setMode('study')}
              className="font-label"
              style={{ padding: '4px 16px', borderRadius: '9999px', fontSize: '12px', fontWeight: 400, color: 'rgba(229,226,225,0.4)', background: 'transparent', border: 'none', cursor: 'pointer', transition: 'all 0.15s' }}
              onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.color = 'rgba(229,226,225,1)'; }}
              onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.color = 'rgba(229,226,225,0.4)'; }}
            >
              Hearth
            </button>
            <button
              className="font-label"
              style={{ padding: '4px 16px', borderRadius: '9999px', fontSize: '12px', fontWeight: 700, color: '#90d0e3', background: 'rgba(144,208,227,0.1)', border: 'none', cursor: 'default' }}
            >
              Forge
            </button>
          </div>
        </div>

        {/* Right: actions */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '4px', flexShrink: 0 }}>
          {/* Save status */}
          {activeProject && saveStatus !== 'idle' && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '11px', minWidth: '80px', marginRight: '8px' }}>
              {saveStatus === 'saving' && (<><MIcon name="progress_activity" size={12} style={{ color: 'rgba(255,255,255,0.35)', animation: 'spin 1s linear infinite' }} /><span style={{ color: 'rgba(255,255,255,0.35)' }}>Saving...</span></>)}
              {saveStatus === 'saved' && (<><MIcon name="done_all" size={12} color="#22C55E" /><span style={{ color: '#22C55E' }}>Saved</span></>)}
              {saveStatus === 'error' && (<><MIcon name="error" size={12} color="#EF4444" /><span style={{ color: '#EF4444' }}>Save failed</span></>)}
            </div>
          )}

          {/* New project */}
          <button
            onClick={() => setShowNewProject(true)}
            style={{ display: 'flex', alignItems: 'center', gap: '4px', padding: '6px 10px', borderRadius: '4px', background: 'none', border: 'none', cursor: 'pointer', color: 'rgba(212,195,186,0.6)', fontSize: '12px', transition: 'all 0.15s' }}
            onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.color = '#e5e2e1'; }}
            onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.color = 'rgba(212,195,186,0.6)'; }}
          >
            <MIcon name="add" size={16} />
          </button>

          {/* Terminal toggle */}
          <button
            onClick={() => setShowTerminal(v => !v)}
            title="Toggle Terminal (Ctrl+`)"
            style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '8px', borderRadius: '4px', background: 'none', border: 'none', cursor: 'pointer', color: showTerminal ? '#90d0e3' : 'rgba(212,195,186,0.6)', transition: 'all 0.15s' }}
            onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.color = '#e5e2e1'; }}
            onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.color = showTerminal ? '#90d0e3' : 'rgba(212,195,186,0.6)'; }}
          >
            <MIcon name="terminal" size={18} />
          </button>

          {/* AI toggle */}
          <button
            onClick={() => setShowAI(v => !v)}
            title="Toggle AI Panel"
            style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '8px', borderRadius: '4px', background: 'none', border: 'none', cursor: 'pointer', color: showAI ? '#90d0e3' : 'rgba(212,195,186,0.6)', transition: 'all 0.15s' }}
            onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.color = '#e5e2e1'; }}
            onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.color = showAI ? '#90d0e3' : 'rgba(212,195,186,0.6)'; }}
          >
            <MIcon name="smart_toy" size={18} fill />
          </button>

          {/* Run button */}
          <button
            onClick={(!isRunnable && !isHtml) || isRunning ? undefined : handleRun}
            disabled={isRunning || (!isRunnable && !isHtml)}
            title={!isRunnable && !isHtml ? `Execution not supported for ${activeFile.language}. Only Python and Java can be run.` : undefined}
            className="font-label"
            style={{
              display: 'flex', alignItems: 'center', gap: '6px', height: '32px', padding: '0 14px', borderRadius: '4px', fontSize: '12px', fontWeight: 600,
              cursor: isRunning ? 'default' : (!isRunnable && !isHtml) ? 'not-allowed' : 'pointer',
              background: isRunning ? 'rgba(144,208,227,0.08)' : (!isRunnable && !isHtml) ? 'rgba(81,68,59,0.12)' : 'rgba(144,208,227,0.12)',
              border: (!isRunnable && !isHtml) ? '1px solid rgba(81,68,59,0.18)' : '1px solid rgba(144,208,227,0.25)',
              color: (!isRunnable && !isHtml) ? 'rgba(255,255,255,0.2)' : '#90d0e3',
              opacity: (!isRunnable && !isHtml) ? 0.5 : 1,
              transition: 'all 0.15s',
              marginLeft: '4px',
            }}
          >
            {isRunning ? <MIcon name="stop" size={13} style={{ animation: 'pulse 1s infinite' }} /> : <MIcon name="play_arrow" size={14} fill />}
            {isRunning ? 'Running...' : isHtml ? 'Preview' : 'Run'}
          </button>

          {/* Settings */}
          <button
            style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '8px', borderRadius: '4px', background: 'none', border: 'none', cursor: 'pointer', color: 'rgba(212,195,186,0.6)', transition: 'all 0.15s' }}
            onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.color = '#e5e2e1'; }}
            onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.color = 'rgba(212,195,186,0.6)'; }}
          >
            <MIcon name="settings" size={18} />
          </button>

          {/* Account */}
          <button
            style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '8px', borderRadius: '4px', background: 'none', border: 'none', cursor: 'pointer', color: 'rgba(212,195,186,0.6)', transition: 'all 0.15s' }}
            onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.color = '#e5e2e1'; }}
            onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.color = 'rgba(212,195,186,0.6)'; }}
          >
            <MIcon name="account_circle" size={18} />
          </button>
        </div>
      </div>

      {/* ═══ IDE Body ═══ */}
      <div style={{ flex: 1, display: 'flex', overflow: 'visible', position: 'relative' }}>

        {/* ── Activity Bar (thin icon strip) ── */}
        <div
          style={{
            width: '64px',
            minWidth: '64px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            paddingTop: '8px',
            paddingBottom: '8px',
            background: '#0e0e0e',
            borderRight: '1px solid rgba(81,68,59,0.12)',
            flexShrink: 0,
          }}
        >
          {/* App icon */}
          <div style={{ marginBottom: '24px', display: 'flex', alignItems: 'center', justifyContent: 'center', width: '100%' }}>
            <MIcon name="deployed_code" size={20} color="#dac3a6" fill />
          </div>

          {/* Nav */}
          {[
            { id: 'explorer', icon: 'folder_open', label: 'Explorer' },
            { id: 'projects', icon: 'folder', label: 'Projects' },
            { id: 'search', icon: 'search', label: 'Search' },
            { id: 'source', icon: 'account_tree', label: 'Source' },
          ].map((item) => (
            <button
              key={item.id}
              title={item.label}
              onClick={() => {
                if (item.id === 'explorer' || item.id === 'projects') {
                  if (activeActivity === item.id) {
                    setExplorerOpen((v) => !v);
                  } else {
                    setExplorerOpen(true);
                    setActiveActivity(item.id);
                  }
                } else {
                  setActiveActivity(item.id);
                }
              }}
              className="group"
              style={{
                width: '100%',
                padding: '16px 0',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                background: activeActivity === item.id && (item.id === 'explorer' || item.id === 'projects') ? '#2a2a2a' : 'transparent',
                border: 'none',
                borderLeft: activeActivity === item.id ? '2px solid #90d0e3' : '2px solid transparent',
                cursor: 'pointer',
                color: activeActivity === item.id ? '#90d0e3' : '#a28e73',
                transition: 'all 0.2s',
              }}
              onMouseEnter={(e) => { if (activeActivity !== item.id) (e.currentTarget as HTMLButtonElement).style.background = '#1c1c1c'; }}
              onMouseLeave={(e) => { if (activeActivity !== item.id) (e.currentTarget as HTMLButtonElement).style.background = 'transparent'; }}
            >
              <MIcon name={item.icon} size={20} color={activeActivity === item.id ? '#90d0e3' : '#a28e73'} />
              <span
                className="font-label group-hover:opacity-100"
                style={{ fontSize: '9px', textTransform: 'uppercase', letterSpacing: '0.05em', marginTop: '4px', opacity: 0, transition: 'opacity 0.15s' }}
              >
                {item.label}
              </span>
            </button>
          ))}

          <div style={{ flex: 1 }} />

          {/* Settings bottom */}
          <button
            style={{
              width: '100%', padding: '16px 0', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
              background: 'transparent', border: 'none', borderLeft: '2px solid transparent', cursor: 'pointer', color: '#a28e73', transition: 'all 0.2s',
            }}
            onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.background = '#1c1c1c'; (e.currentTarget as HTMLButtonElement).style.color = '#e5e2e1'; }}
            onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.background = 'transparent'; (e.currentTarget as HTMLButtonElement).style.color = '#a28e73'; }}
          >
            <MIcon name="settings" size={20} color="inherit" />
            <span className="font-label group-hover:opacity-100" style={{ fontSize: '9px', textTransform: 'uppercase', letterSpacing: '0.05em', marginTop: '4px', opacity: 0, transition: 'opacity 0.15s' }}>
              Settings
            </span>
          </button>
        </div>

        {/* ── File Explorer Panel ── */}
        <AnimatePresence>
          {explorerOpen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              style={{
                flexShrink: 0,
                width: '220px',
                display: 'flex',
                flexDirection: 'column',
                overflow: 'hidden',
                background: 'rgba(11,13,18,0.9)',
                backdropFilter: 'blur(16px)',
                WebkitBackdropFilter: 'blur(16px)',
                borderRight: '1px solid rgba(81,68,59,0.15)',
              }}
            >
              {/* Panel header */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 14px 8px', flexShrink: 0 }}>
                <span style={{ fontSize: '11px', fontWeight: 600, color: 'rgba(255,255,255,0.35)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                  {activeActivity === 'projects' ? 'Projects' : 'Explorer'}
                </span>
                <div style={{ display: 'flex', gap: '2px' }}>
                  {activeActivity === 'projects' ? (
                    <button
                      onClick={() => setShowNewProject(true)}
                      title="New Project"
                      style={{ width: '24px', height: '24px', borderRadius: '4px', background: 'none', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: 'rgba(255,255,255,0.3)' }}
                      onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.color = '#fff'; (e.currentTarget as HTMLButtonElement).style.background = 'rgba(81,68,59,0.15)'; }}
                      onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.color = 'rgba(255,255,255,0.3)'; (e.currentTarget as HTMLButtonElement).style.background = 'none'; }}
                    >
                      <MIcon name="create_new_folder" size={14} />
                    </button>
                  ) : (
                    <button
                      onClick={handleNewFile}
                      title="New File"
                      style={{ width: '24px', height: '24px', borderRadius: '4px', background: 'none', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: 'rgba(255,255,255,0.3)' }}
                      onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.color = '#fff'; (e.currentTarget as HTMLButtonElement).style.background = 'rgba(81,68,59,0.15)'; }}
                      onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.color = 'rgba(255,255,255,0.3)'; (e.currentTarget as HTMLButtonElement).style.background = 'none'; }}
                    >
                      <MIcon name="note_add" size={14} />
                    </button>
                  )}
                </div>
              </div>

              {/* Panel content */}
              <div style={{ flex: 1, overflowY: 'auto', paddingBottom: '12px' }}>

                {activeActivity === 'projects' ? (
                  /* ── Project list ── */
                  projects.length === 0 ? (
                    <div style={{ padding: '32px 16px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px', textAlign: 'center' }}>
                      <MIcon name="folder" size={28} color="rgba(81,68,59,0.25)" />
                      <p style={{ fontSize: '12px', color: 'rgba(255,255,255,0.3)', lineHeight: '1.5' }}>No projects yet.<br />Create your first project.</p>
                      <button
                        onClick={() => setShowNewProject(true)}
                        style={{ padding: '6px 14px', borderRadius: '6px', fontSize: '12px', fontWeight: 500, color: '#dac3a6', background: 'rgba(218,195,166,0.12)', border: '1px solid rgba(218,195,166,0.3)', cursor: 'pointer' }}
                      >
                        + New Project
                      </button>
                    </div>
                  ) : (
                    projects.map((project) => {
                      const isActive = activeProject?.id === project.id;
                      if (renamingProjectId === project.id) {
                        return (
                          <div key={project.id} style={{ padding: '4px 10px' }}>
                            <input
                              autoFocus
                              value={renameProjectValue}
                              onChange={(e) => setRenameProjectValue(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' && renameProjectValue.trim()) {
                                  void renameProject(project.id, renameProjectValue.trim());
                                  setRenamingProjectId(null);
                                } else if (e.key === 'Escape') {
                                  setRenamingProjectId(null);
                                }
                              }}
                              onBlur={() => {
                                if (renameProjectValue.trim()) void renameProject(project.id, renameProjectValue.trim());
                                setRenamingProjectId(null);
                              }}
                              style={{ width: '100%', height: '28px', padding: '4px 8px', fontSize: '12px', color: '#fff', background: 'rgba(81,68,59,0.18)', border: '1px solid rgba(218,195,166,0.5)', borderRadius: '5px', outline: 'none', boxSizing: 'border-box' }}
                            />
                          </div>
                        );
                      }
                      return (
                        <div
                          key={project.id}
                          style={{ position: 'relative' }}
                          onMouseEnter={() => setHoveredProjectId(project.id)}
                          onMouseLeave={() => setHoveredProjectId(null)}
                        >
                          <div
                            onClick={() => loadProjectIntoEditor(project)}
                            style={{
                              padding: '7px 36px 7px 12px',
                              cursor: 'pointer',
                              background: isActive ? 'rgba(218,195,166,0.08)' : 'transparent',
                              borderLeft: isActive ? '2px solid #dac3a6' : '2px solid transparent',
                              transition: 'background 0.1s',
                            }}
                            onMouseEnter={(e) => { if (!isActive) (e.currentTarget as HTMLDivElement).style.background = 'rgba(255,255,255,0.03)'; }}
                            onMouseLeave={(e) => { if (!isActive) (e.currentTarget as HTMLDivElement).style.background = 'transparent'; }}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                              <MIcon name="folder" size={13} color={isActive ? '#dac3a6' : 'rgba(255,255,255,0.3)'} />
                              <span style={{ fontSize: '12px', fontWeight: 500, color: isActive ? '#fff' : 'rgba(255,255,255,0.7)', flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                {project.name}
                              </span>
                              <span style={{ fontSize: '10px', padding: '1px 5px', borderRadius: '3px', background: langBadgeColor(project.language), color: 'rgba(255,255,255,0.55)', flexShrink: 0 }}>
                                {project.language}
                              </span>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '4px', marginTop: '2px', paddingLeft: '19px' }}>
                              <MIcon name="schedule" size={9} color="rgba(255,255,255,0.2)" />
                              <span style={{ fontSize: '10px', color: 'rgba(255,255,255,0.25)' }}>{timeAgo(project.updated_at)}</span>
                            </div>
                          </div>
                          {/* Three-dots button */}
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              const rect = e.currentTarget.getBoundingClientRect();
                              setProjectCtxMenu({ x: Math.max(rect.right - 164, 4), y: rect.bottom + 4, project });
                            }}
                            title="More options"
                            style={{
                              position: 'absolute',
                              right: '6px',
                              top: '50%',
                              transform: 'translateY(-50%)',
                              width: '22px',
                              height: '22px',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              borderRadius: '4px',
                              background: 'transparent',
                              border: 'none',
                              cursor: 'pointer',
                              color: 'rgba(255,255,255,0.35)',
                              opacity: (hoveredProjectId === project.id || projectCtxMenu?.project.id === project.id) ? 1 : 0,
                              transition: 'opacity 0.15s',
                              padding: 0,
                            }}
                            onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.background = 'rgba(81,68,59,0.18)'; (e.currentTarget as HTMLButtonElement).style.color = '#fff'; }}
                            onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.background = 'transparent'; (e.currentTarget as HTMLButtonElement).style.color = 'rgba(255,255,255,0.35)'; }}
                          >
                            <MIcon name="more_horiz" size={13} />
                          </button>
                        </div>
                      );
                    })
                  )
                ) : (
                  /* ── File explorer ── */
                  <>
                    {/* Root folder */}
                    <div
                      style={{ display: 'flex', alignItems: 'center', gap: '4px', padding: '4px 12px', cursor: 'pointer', userSelect: 'none' }}
                      onClick={() => setExplorerOpen((v) => !v)}
                    >
                      <MIcon name="keyboard_arrow_down" size={12} color="rgba(255,255,255,0.3)" />
                      <MIcon name="folder_open" size={14} color="#dac3a6" style={{ opacity: 0.8 }} />
                      <span style={{ fontSize: '12px', fontWeight: 500, color: 'rgba(255,255,255,0.6)' }}>{projectName}</span>
                    </div>

                    {/* File list */}
                    {files.map((file) => (
                      <div
                        key={file.name}
                        onClick={() => handleFileOpen(file)}
                        onContextMenu={(e) => handleFileContextMenu(e, file)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                          padding: '5px 12px 5px 32px',
                          cursor: 'pointer',
                          transition: 'background 0.1s',
                          background: activeFile.name === file.name ? 'rgba(218,195,166,0.08)' : 'transparent',
                          borderLeft: activeFile.name === file.name ? '2px solid #dac3a6' : '2px solid transparent',
                        }}
                        onMouseEnter={(e) => { if (activeFile.name !== file.name) (e.currentTarget as HTMLDivElement).style.background = 'rgba(255,255,255,0.03)'; }}
                        onMouseLeave={(e) => { if (activeFile.name !== file.name) (e.currentTarget as HTMLDivElement).style.background = 'transparent'; }}
                      >
                        {fileIcon(file.name)}
                        <span style={{
                          fontSize: '13px',
                          color: activeFile.name === file.name ? '#fff' : 'rgba(255,255,255,0.55)',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}>
                          {file.name}
                        </span>
                      </div>
                    ))}
                  </>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── Editor + Terminal column ── */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0, minHeight: 0, overflow: 'visible', marginRight: showAI ? '320px' : '0px', transition: 'margin-right 0.2s ease' }}>

          {/* File Tabs */}
          <div style={{ display: 'flex', alignItems: 'center', flexShrink: 0, background: '#0e0e0e', borderBottom: '1px solid rgba(81,68,59,0.15)', minHeight: '38px' }}>
            {openFiles.map((file) => {
              const isActive = activeFile.name === file.name;
              return (
                <div
                  key={file.name}
                  onClick={() => setActiveFile(file)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '0 14px',
                    height: '38px',
                    cursor: 'pointer',
                    fontSize: '12px',
                    color: isActive ? '#90d0e3' : 'rgba(255,255,255,0.4)',
                    background: isActive ? '#0e0e0e' : 'transparent',
                    borderTop: isActive ? '2px solid #90d0e3' : '2px solid transparent',
                    borderRight: '1px solid rgba(81,68,59,0.12)',
                    transition: 'color 0.1s, background 0.1s',
                    userSelect: 'none',
                  }}
                  onMouseEnter={(e) => { if (!isActive) (e.currentTarget as HTMLDivElement).style.background = 'rgba(255,255,255,0.03)'; }}
                  onMouseLeave={(e) => { if (!isActive) (e.currentTarget as HTMLDivElement).style.background = 'transparent'; }}
                >
                  {fileIcon(file.name)}
                  <span>{file.name}</span>
                  <button
                    onClick={(e) => handleFileClose(file, e)}
                    style={{
                      width: '18px', height: '18px', borderRadius: '4px', display: 'flex', alignItems: 'center', justifyContent: 'center',
                      background: 'none', border: 'none', cursor: 'pointer', color: 'rgba(255,255,255,0.25)', marginLeft: '4px',
                      transition: 'all 0.1s',
                    }}
                    onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.background = 'rgba(81,68,59,0.2)'; (e.currentTarget as HTMLButtonElement).style.color = '#fff'; }}
                    onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.background = 'none'; (e.currentTarget as HTMLButtonElement).style.color = 'rgba(255,255,255,0.25)'; }}
                  >
                    <MIcon name="close" size={11} />
                  </button>
                </div>
              );
            })}

            {/* New tab button */}
            <button
              onClick={handleNewFile}
              title="New file"
              style={{
                width: '32px', height: '38px', display: 'flex', alignItems: 'center', justifyContent: 'center',
                background: 'none', border: 'none', cursor: 'pointer', color: 'rgba(255,255,255,0.2)',
                transition: 'color 0.1s',
              }}
              onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.color = 'rgba(255,255,255,0.6)'; }}
              onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.color = 'rgba(255,255,255,0.2)'; }}
            >
              <MIcon name="add" size={14} />
            </button>
          </div>

          {/* Problems Strip */}
          {codeIssues.length > 0 && (
            <div style={{ flexShrink: 0, borderBottom: '1px solid rgba(81,68,59,0.12)', background: '#0e0e0e' }}>
              <button
                onClick={() => setShowProblems((v) => !v)}
                style={{
                  width: '100%', display: 'flex', alignItems: 'center', gap: '10px', padding: '4px 12px',
                  background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left',
                }}
              >
                {codeIssues.filter((i) => i.severity === 'error').length > 0 && (
                  <span style={{ fontSize: '11px', color: '#EF4444', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <span style={{ fontWeight: 700 }}>✕</span>
                    {codeIssues.filter((i) => i.severity === 'error').length} error{codeIssues.filter((i) => i.severity === 'error').length !== 1 ? 's' : ''}
                  </span>
                )}
                {codeIssues.filter((i) => i.severity === 'warning').length > 0 && (
                  <span style={{ fontSize: '11px', color: '#F59E0B', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <span style={{ fontWeight: 700 }}>⚠</span>
                    {codeIssues.filter((i) => i.severity === 'warning').length} warning{codeIssues.filter((i) => i.severity === 'warning').length !== 1 ? 's' : ''}
                  </span>
                )}
                {codeIssues.filter((i) => i.severity === 'info').length > 0 && (
                  <span style={{ fontSize: '11px', color: '#60A5FA', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <span style={{ fontWeight: 700 }}>ℹ</span>
                    {codeIssues.filter((i) => i.severity === 'info').length} info
                  </span>
                )}
                <span style={{ fontSize: '10px', color: 'rgba(255,255,255,0.2)', marginLeft: 'auto' }}>
                  {showProblems ? '▲ Hide' : '▼ Show'}
                </span>
              </button>
              {showProblems && (
                <div style={{ maxHeight: '120px', overflowY: 'auto', padding: '2px 0' }}>
                  {codeIssues.map((issue, i) => (
                    <button
                      key={i}
                      onClick={() => editorRef.current?.revealLineInCenter(issue.line)}
                      style={{
                        width: '100%', display: 'flex', alignItems: 'flex-start', gap: '8px',
                        padding: '4px 12px', background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left',
                      }}
                      onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.background = 'rgba(255,255,255,0.03)'; }}
                      onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.background = 'none'; }}
                    >
                      <span style={{
                        fontSize: '11px', fontWeight: 700, flexShrink: 0,
                        color: issue.severity === 'error' ? '#EF4444' : issue.severity === 'warning' ? '#F59E0B' : '#60A5FA',
                      }}>
                        {issue.severity === 'error' ? '✕' : issue.severity === 'warning' ? '⚠' : 'ℹ'}
                      </span>
                      <span style={{ fontSize: '11px', color: 'rgba(255,255,255,0.6)', fontFamily: 'monospace' }}>
                        Line {issue.line}:
                      </span>
                      <span style={{ fontSize: '11px', color: 'rgba(255,255,255,0.5)', flex: 1 }}>{issue.message}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Non-runnable language banner */}
          {!isRunnable && !isHtml && (
            <div style={{
              flexShrink: 0,
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '7px 14px',
              background: 'rgba(245,158,11,0.08)',
              borderBottom: '1px solid rgba(245,158,11,0.2)',
              fontSize: '12px',
              color: '#F59E0B',
            }}>
              <span style={{ fontWeight: 700, flexShrink: 0 }}>⚠</span>
              <span>
                <strong style={{ color: '#FCD34D', fontWeight: 600, textTransform: 'capitalize' }}>{activeFile.language}</strong>
                {' '}projects can be edited and reviewed by the AI but cannot be executed. Only Python and Java support code execution.
              </span>
            </div>
          )}

          {/* Monaco Editor */}
          <div style={{ flex: 1, overflow: 'hidden', minHeight: 0, paddingBottom: showTerminal ? '260px' : '0px', transition: 'padding-bottom 0.3s ease', position: 'relative' }}>
            <Suspense fallback={
              <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#131312' }}>
                <div style={{ width: '24px', height: '24px', border: '2px solid rgba(218,195,166,0.3)', borderTopColor: '#dac3a6', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
              </div>
            }>
              <Editor
                height="100%"
                language={activeFile.language}
                value={fileContents[activeFile.name] ?? activeFile.content}
                onChange={handleEditorChange}
                theme="codient-dark"
                beforeMount={defineCodeTheme}
                onMount={(editor, monaco) => {
                  editorRef.current = editor;
                  monacoRef.current = monaco;
                }}
                options={{
                  fontSize: 14,
                  fontFamily: "var(--font-mono)",
                  minimap: { enabled: false },
                  scrollBeyondLastLine: false,
                  padding: { top: 16, bottom: 16 },
                  lineNumbers: 'on',
                  renderLineHighlight: 'line',
                  tabSize: 4,
                  wordWrap: 'on',
                  smoothScrolling: true,
                  cursorBlinking: 'smooth',
                  automaticLayout: true,
                  lineDecorationsWidth: 8,
                  glyphMargin: false,
                  folding: true,
                  bracketPairColorization: { enabled: true },
                }}
              />
            </Suspense>

            {/* AI Suggestion Bubble */}
            {showAiSuggestion && aiSuggestion && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 8 }}
                style={{
                  position: 'absolute',
                  top: '192px',
                  left: '272px',
                  width: '288px',
                  background: 'rgba(32,31,31,0.7)',
                  backdropFilter: 'blur(24px)',
                  WebkitBackdropFilter: 'blur(24px)',
                  border: '1px solid rgba(144,208,227,0.3)',
                  borderRadius: '8px',
                  padding: '16px',
                  boxShadow: '0 0 40px rgba(144,208,227,0.04), 0 25px 50px -12px rgba(0,0,0,0.8)',
                  zIndex: 40,
                }}
              >
                {/* Header */}
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px', marginBottom: '12px' }}>
                  <div
                    style={{
                      width: '32px', height: '32px', borderRadius: '9999px', flexShrink: 0,
                      background: 'linear-gradient(135deg, #90d0e3 0%, #61a1b3 100%)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      boxShadow: '0 4px 12px rgba(144,208,227,0.2)',
                    }}
                  >
                    <MIcon name="auto_awesome" size={14} color="#003641" fill />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div
                      className="font-label"
                      style={{ fontSize: '11px', fontWeight: 700, color: '#90d0e3', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '4px' }}
                    >
                      {aiSuggestion.type === 'bug' ? '⚠ Bug Detected' : aiSuggestion.type === 'refactor' ? 'Refactor' : 'AI Suggestion'}
                    </div>
                    <p style={{ fontSize: '13px', color: '#e5e2e1', lineHeight: 1.45, margin: 0 }}>
                      {aiSuggestion.suggestion}
                    </p>
                  </div>
                </div>

                {/* Buttons */}
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button
                    onClick={() => {
                      if (editorRef.current) {
                        const pos = editorRef.current.getPosition();
                        const line = pos?.lineNumber ?? 1;
                        const range = { startLineNumber: line, startColumn: 1, endLineNumber: line, endColumn: 1 };
                        editorRef.current.executeEdits('ai-suggestion', [{
                          range,
                          text: `// AI: ${aiSuggestion.suggestion}\n`,
                          forceMoveMarkers: true,
                        }]);
                      }
                      setShowAiSuggestion(false);
                    }}
                    className="font-label"
                    style={{
                      flex: 1, background: '#90d0e3', color: '#003641', padding: '6px 0', borderRadius: '2px',
                      fontSize: '11px', fontWeight: 700, border: 'none', cursor: 'pointer', transition: 'opacity 0.15s',
                    }}
                    onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.opacity = '0.9'; }}
                    onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.opacity = '1'; }}
                  >
                    Apply
                  </button>
                  <button
                    onClick={() => {
                      setShowAiSuggestion(false);
                      suggestionDismissUntilRef.current = Date.now() + 30000; // 30s dismiss
                    }}
                    className="font-label"
                    style={{
                      flex: 1, background: '#2a2a2a', color: '#d4c3ba', padding: '6px 0', borderRadius: '2px',
                      fontSize: '11px', fontWeight: 700, border: 'none', cursor: 'pointer', transition: 'background 0.15s',
                    }}
                    onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.background = '#353534'; }}
                    onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.background = '#2a2a2a'; }}
                  >
                    Dismiss
                  </button>
                </div>
              </motion.div>
            )}
          </div>

          {/* Terminal Panel */}
          <div
            style={{
              position: 'fixed',
              bottom: 0,
              left: `${(sidebarOpen ? 260 : 68) + 48 + (explorerOpen ? 220 : 0)}px`,
              right: showAI ? '320px' : '0',
              height: showTerminal ? '260px' : '0px',
              overflow: 'hidden',
              transition: 'height 0.3s ease, right 0.2s ease, left 0.25s ease',
              background: '#0e0e0e',
              zIndex: 100,
              borderTop: '1px solid rgba(81,68,59,0.25)',
              display: 'flex',
              flexDirection: 'column',
            }}
          >
                <div style={{ height: '260px', background: '#0e0e0e', display: 'flex', flexDirection: 'column' }}>
                  {/* Terminal header */}
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0',
                      padding: '0 12px',
                      height: '36px',
                      minHeight: '36px',
                      flexShrink: 0,
                      background: '#0e0e0e',
                      borderBottom: '1px solid rgba(81,68,59,0.18)',
                    }}
                  >
                    {(['output', ...(showPreview ? ['preview' as const] : [])] as const).map((t) => (
                      <button
                        key={t}
                        onClick={() => setTerminalTab(t)}
                        style={{
                          padding: '0 10px',
                          height: '36px',
                          fontSize: '11px',
                          fontWeight: 500,
                          color: terminalTab === t ? '#ffffff' : 'rgba(255,255,255,0.4)',
                          background: 'none',
                          border: 'none',
                          borderBottom: terminalTab === t ? '1px solid #90d0e3' : '1px solid transparent',
                          cursor: 'pointer',
                          textTransform: 'uppercase',
                          letterSpacing: '0.04em',
                          transition: 'color 0.15s',
                        }}
                      >
                        {t === 'preview' ? 'Preview' : 'Output'}
                      </button>
                    ))}

                    <div style={{ flex: 1 }} />

                    {output && (
                      <button
                        onClick={() => setOutput('')}
                        style={{ fontSize: '11px', color: 'rgba(255,255,255,0.2)', background: 'none', border: 'none', cursor: 'pointer', padding: '2px 6px' }}
                        onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.color = 'rgba(255,255,255,0.5)'; }}
                        onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.color = 'rgba(255,255,255,0.2)'; }}
                      >
                        Clear
                      </button>
                    )}
                  </div>

                  {/* Program Input (stdin) — above output, always visible for runnable languages */}
                  {terminalTab === 'output' && isRunnable && (
                    <div style={{ padding: '6px 12px', borderBottom: '1px solid rgba(81,68,59,0.12)', flexShrink: 0, display: 'flex', flexDirection: 'column', gap: '4px', boxSizing: 'border-box' }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <span style={{ fontSize: '10px', color: 'rgba(255,255,255,0.4)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                          Program Input
                        </span>
                        {stdin && (
                          <button
                            onClick={() => setStdin('')}
                            style={{ fontSize: '10px', color: 'rgba(255,255,255,0.2)', background: 'none', border: 'none', cursor: 'pointer', padding: '2px 4px', flexShrink: 0 }}
                            onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.color = 'rgba(255,255,255,0.5)'; }}
                            onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.color = 'rgba(255,255,255,0.2)'; }}
                          >
                            Clear
                          </button>
                        )}
                      </div>
                      <textarea
                        ref={stdinRef}
                        value={stdin}
                        onChange={(e) => setStdin(e.target.value.replace(/[\n\r]/g, ''))}
                        placeholder="Enter input your program reads (e.g. 100)"
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            e.stopPropagation();
                            return false;
                          }
                        }}
                        onKeyPress={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            e.stopPropagation();
                            return false;
                          }
                        }}
                        onFocus={(e) => { e.currentTarget.style.borderColor = 'rgba(218,195,166,0.4)'; }}
                        onBlur={(e) => { e.currentTarget.style.borderColor = 'rgba(81,68,59,0.15)'; }}
                        style={{
                          width: '100%',
                          height: '36px',
                          background: 'rgba(255,255,255,0.03)',
                          border: '1px solid rgba(81,68,59,0.15)',
                          borderRadius: '4px',
                          color: 'rgba(255,255,255,0.7)',
                          fontSize: '11px',
                          fontFamily: "var(--font-mono)",
                          padding: '4px 8px',
                          resize: 'none',
                          outline: 'none',
                          boxSizing: 'border-box',
                          lineHeight: '1.5',
                          transition: 'border-color 0.2s',
                        }}
                      />
                    </div>
                  )}

                  {/* Terminal / Preview content */}
                  {terminalTab === 'preview' ? (
                    <div style={{ flex: 1, overflow: 'hidden', background: '#fff' }}>
                      <iframe
                        title="HTML Preview"
                        sandbox="allow-scripts"
                        srcDoc={fileContents[activeFile.name] ?? activeFile.content}
                        style={{ width: '100%', height: '100%', border: 'none' }}
                      />
                    </div>
                  ) : (
                    <pre
                      style={{
                        flex: 1,
                        overflow: 'auto',
                        padding: '12px',
                        margin: 0,
                        fontSize: '13px',
                        fontFamily: 'monospace',
                        lineHeight: '1.65',
                        color: '#22C55E',
                        background: '#0e0e0e',
                        whiteSpace: 'pre-wrap',
                        wordBreak: 'break-word',
                      }}
                    >
                      {output ? (
                        output.split('\n').map((line, i) => {
                          const isCompile = line.includes('compile warning') || line.includes('compile error');
                          const isWarn = line.startsWith('[warning]');
                          const isErr = line.startsWith('[error]') || line.includes('Execution failed');
                          const isMeta = line.startsWith('Executed in') || line.startsWith('(simulated');
                          const isHeader = line.startsWith('▶') || line.startsWith('─');
                          let color = '#22C55E';
                          if (isErr) color = '#EF4444';
                          else if (isWarn || isCompile) color = '#F59E0B';
                          else if (isMeta) color = 'rgba(255,255,255,0.3)';
                          else if (isHeader) color = 'rgba(255,255,255,0.45)';
                          return (
                            <span key={i} style={{ color }}>
                              {line}
                              {'\n'}
                            </span>
                          );
                        })
                      ) : (
                        <span style={{ color: 'rgba(255,255,255,0.15)' }}>
                          Press {isHtml ? 'Preview' : 'Run'} to {isHtml ? 'preview' : 'execute'} {activeFile.name}
                        </span>
                      )}
                    </pre>
                  )}
                </div>
          </div>
        </div>

        {/* ── AI Assistant Panel ── */}
        <div
          style={{
            position: 'fixed',
            right: 0,
            top: '56px',
            bottom: 0,
            width: showAI ? '320px' : '0px',
            overflow: 'hidden',
            transition: 'width 0.2s ease',
            zIndex: 50,
            background: '#131312',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
              {/* Header */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 14px', borderBottom: '1px solid rgba(80,68,62,0.1)', flexShrink: 0, background: '#1c1b1b' }}>
                <span className="font-headline" style={{ fontSize: '18px', fontWeight: 400, color: '#e5e2e1', fontStyle: 'italic' }}>
                  Atelier Intelligence
                </span>
                <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
                  {aiMessages.length > 0 && (
                    <button
                      onClick={() => setAiMessages([])}
                      style={{ fontSize: '11px', color: 'rgba(255,255,255,0.25)', background: 'none', border: 'none', cursor: 'pointer', padding: '4px 8px', borderRadius: '4px' }}
                      onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.color = 'rgba(255,255,255,0.6)'; }}
                      onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.color = 'rgba(255,255,255,0.25)'; }}
                    >
                      Clear
                    </button>
                  )}
                  <button
                    onClick={() => setShowAI(false)}
                    style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '6px', borderRadius: '4px', background: 'none', border: 'none', cursor: 'pointer', color: 'rgba(255,255,255,0.3)' }}
                    onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.color = '#e5e2e1'; }}
                    onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.color = 'rgba(255,255,255,0.3)'; }}
                  >
                    <MIcon name="more_horiz" size={16} />
                  </button>
                </div>
              </div>

              {/* Messages / Empty state */}
              <div style={{ flex: 1, overflowY: 'auto', padding: '12px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {aiMessages.length === 0 ? (
                  <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '14px', padding: '40px 16px', textAlign: 'center' }}>
                    <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: 'rgba(218,195,166,0.1)', border: '1px solid rgba(218,195,166,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <MIcon name="deployed_code" size={22} color="#dac3a6" fill />
                    </div>
                    <div>
                      <p style={{ fontSize: '13px', fontWeight: 500, color: 'rgba(255,255,255,0.7)', marginBottom: '6px' }}>Ask me anything about your code</p>
                      <p style={{ fontSize: '12px', color: 'rgba(255,255,255,0.3)', lineHeight: '1.6' }}>I can see your editor in real time.<br />Just ask — no need to paste code.</p>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', width: '100%', marginTop: '4px' }}>
                      {['Explain this code', 'Find any bugs', 'How can I improve this?'].map((q) => (
                        <button
                          key={q}
                          onClick={() => { setAiInput(q); aiInputRef.current?.focus(); }}
                          style={{ padding: '8px 12px', borderRadius: '8px', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(81,68,59,0.15)', color: 'rgba(255,255,255,0.5)', fontSize: '12px', cursor: 'pointer', textAlign: 'left', transition: 'all 0.15s' }}
                          onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.background = 'rgba(218,195,166,0.08)'; (e.currentTarget as HTMLButtonElement).style.color = '#dac3a6'; (e.currentTarget as HTMLButtonElement).style.borderColor = 'rgba(218,195,166,0.3)'; }}
                          onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.background = 'rgba(255,255,255,0.03)'; (e.currentTarget as HTMLButtonElement).style.color = 'rgba(255,255,255,0.5)'; (e.currentTarget as HTMLButtonElement).style.borderColor = 'rgba(81,68,59,0.15)'; }}
                        >
                          {q}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <>
                    {aiMessages.map((msg, i) => {
                      const hasRedirectTag = msg.role === 'assistant' && msg.content.includes('[REDIRECT_TO_STUDY]');
                      const displayMsg = hasRedirectTag
                        ? { ...msg, content: msg.content.replace(/\[REDIRECT_TO_STUDY\]/g, '').trim() }
                        : msg;
                      const userQuestion = [...aiMessages].slice(0, i).reverse().find((m) => m.role === 'user')?.content ?? '';
                      return (
                        <React.Fragment key={i}>
                          <AiPanelMessage
                            message={displayMsg}
                            isStreaming={isAiStreaming && i === aiMessages.length - 1 && msg.role === 'assistant'}
                            onApply={handleApplyToEditor}
                            onNewProject={handleNewProjectFromAI}
                          />
                          {/* Redirect card — shown when AI tags response with [REDIRECT_TO_STUDY] */}
                          {hasRedirectTag && !isAiStreaming && (
                            <div style={{ marginTop: '12px', background: 'rgba(218,195,166,0.1)', border: '1px solid rgba(218,195,166,0.3)', borderRadius: '10px', padding: '12px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                              <span style={{ fontSize: '12px', color: 'rgba(255,255,255,0.7)' }}>
                                📚 This is a study question
                              </span>
                              <button
                                onClick={() => {
                                  if (userQuestion) setPendingStudyMessage(userQuestion);
                                  setMode('study');
                                }}
                                style={{ background: 'linear-gradient(135deg,#dac3a6,#a28e73)', color: 'white', border: 'none', borderRadius: '6px', padding: '6px 12px', fontSize: '12px', cursor: 'pointer', whiteSpace: 'nowrap', flexShrink: 0 }}
                                onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.opacity = '0.85'; }}
                                onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.opacity = '1'; }}
                              >
                                Ask in Study Mode →
                              </button>
                            </div>
                          )}
                        </React.Fragment>
                      );
                    })}
                    <div ref={aiPanelEndRef} />
                  </>
                )}
              </div>

              {/* Input */}
              <div style={{ flexShrink: 0, padding: '12px', borderTop: '1px solid rgba(80,68,62,0.1)', background: '#1c1b1b' }}>
                <div style={{ position: 'relative' }}>
                  <textarea
                    ref={aiInputRef}
                    value={aiInput}
                    onChange={(e) => setAiInput(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !isAiStreaming) { e.preventDefault(); void handleAISend(); } }}
                    placeholder={isAiStreaming ? 'Responding...' : 'Ask Atelier to code...'}
                    disabled={isAiStreaming}
                    rows={3}
                    style={{
                      width: '100%', background: '#0e0e0e', border: 'none', borderRadius: '4px',
                      fontSize: '13px', color: '#e5e2e1', resize: 'none', padding: '12px', outline: 'none',
                      boxSizing: 'border-box', lineHeight: '1.5', opacity: isAiStreaming ? 0.5 : 1,
                      fontFamily: 'var(--font-body)',
                    }}
                    onFocus={(e) => { (e.currentTarget as HTMLTextAreaElement).style.boxShadow = '0 0 0 1px rgba(144,208,227,0.3)'; }}
                    onBlur={(e) => { (e.currentTarget as HTMLTextAreaElement).style.boxShadow = 'none'; }}
                  />
                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', padding: '4px 4px 0', alignItems: 'center' }}>
                    <span style={{ fontSize: '10px', color: 'rgba(255,255,255,0.15)', flex: 1 }}>Code context is sent automatically</span>
                    {isAiStreaming ? (
                      <button
                        onClick={handleAiStop}
                        style={{ width: '24px', height: '24px', borderRadius: '4px', background: 'rgba(239,68,68,0.2)', border: '1px solid rgba(239,68,68,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', flexShrink: 0 }}
                      >
                        <MIcon name="stop" size={10} color="#F87171" />
                      </button>
                    ) : (
                      <>
                        <button
                          style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'none', border: 'none', cursor: 'pointer', color: 'rgba(255,255,255,0.4)' }}
                          onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.color = '#90d0e3'; }}
                          onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.color = 'rgba(255,255,255,0.4)'; }}
                        >
                          <MIcon name="mic" size={18} />
                        </button>
                        <button
                          onClick={() => void handleAISend()}
                          disabled={!aiInput.trim()}
                          style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'none', border: 'none', cursor: aiInput.trim() ? 'pointer' : 'default', color: aiInput.trim() ? '#90d0e3' : 'rgba(255,255,255,0.2)', transition: 'color 0.15s' }}
                        >
                          <MIcon name="send" size={18} fill={!!aiInput.trim()} />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
        </div>
      </div>

      {/* ═══ Status Bar ═══ */}
      <div
        style={{
          height: '40px',
          minHeight: '40px',
          display: 'flex',
          alignItems: 'center',
          padding: '0 16px',
          justifyContent: 'space-between',
          background: '#201f1f',
          borderTop: '1px solid rgba(80,68,62,0.1)',
          flexShrink: 0,
          fontFamily: "var(--font-mono)",
          fontSize: '11px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          {isRunning ? (
            <span style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#90d0e3' }}>
              <MIcon name="progress_activity" size={14} style={{ animation: 'spin 0.8s linear infinite' }} />
              Running...
            </span>
          ) : (
            <span style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#4ade80' }}>
              <MIcon name="check_circle" size={14} />
              Ready
            </span>
          )}
          <span style={{ color: 'rgba(229,226,225,0.4)' }}>
            {activeFile.name}
          </span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px', color: 'rgba(229,226,225,0.4)' }}>
          <span>UTF-8</span>
          <span style={{ textTransform: 'capitalize' }}>{activeFile.language}</span>
          <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <MIcon name="account_tree" size={12} />
            main*
          </span>
        </div>
      </div>

      {/* ═══ Modals ═══ */}
      <AnimatePresence>
        {showNewProject && (
          <NewProjectModal
            onClose={() => setShowNewProject(false)}
            onCreate={handleCreateProject}
          />
        )}
      </AnimatePresence>

      {/* Context Menu */}
      {contextMenu && (
        <ContextMenu
          x={contextMenu.x}
          y={contextMenu.y}
          onClose={() => setContextMenu(null)}
          items={[
            { label: 'Rename', icon: <MIcon name="edit" size={13} />, action: () => setRenameFile(contextMenu.file) },
            { label: 'Delete', icon: <MIcon name="delete" size={13} />, danger: true, action: () => handleDeleteFile(contextMenu.file) },
          ]}
        />
      )}

      {/* Rename Modal */}
      <AnimatePresence>
        {renameFile && (
          <RenameModal
            currentName={renameFile.name}
            onRename={(newName) => handleRenameFile(renameFile, newName)}
            onClose={() => setRenameFile(null)}
          />
        )}
      </AnimatePresence>

      {/* Delete Project Confirm Modal */}
      <AnimatePresence>
        {deleteConfirm && (
          <DeleteConfirmModal
            project={deleteConfirm}
            onConfirm={() => { void deleteProject(deleteConfirm.id); }}
            onClose={() => setDeleteConfirm(null)}
          />
        )}
      </AnimatePresence>

      {/* Project Context Menu */}
      {projectCtxMenu && (
        <ContextMenu
          x={projectCtxMenu.x}
          y={projectCtxMenu.y}
          onClose={() => setProjectCtxMenu(null)}
          items={[
            {
              label: 'Rename',
              icon: <MIcon name="edit" size={13} />,
              action: () => {
                setActiveActivity('projects');
                setExplorerOpen(true);
                setRenamingProjectId(projectCtxMenu.project.id);
                setRenameProjectValue(projectCtxMenu.project.name);
              },
            },
            {
              label: 'Delete',
              icon: <MIcon name="delete" size={13} />,
              danger: true,
              action: () => setDeleteConfirm(projectCtxMenu.project),
            },
          ]}
        />
      )}
    </div>
  );
}
