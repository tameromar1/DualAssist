import { useRef, useState, useCallback } from 'react'
import { useNotesStore } from '../store/notesStore'

type SaveStatus = 'idle' | 'saving' | 'saved'

export function useNoteAutosave(noteId: string) {
  const updateNote = useNotesStore(s => s.updateNote)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle')

  const triggerSave = useCallback((updates: Record<string, string>) => {
    setSaveStatus('saving')
    if (timerRef.current) clearTimeout(timerRef.current)
    timerRef.current = setTimeout(async () => {
      await updateNote(noteId, updates)
      setSaveStatus('saved')
      setTimeout(() => setSaveStatus('idle'), 2000)
    }, 1200)
  }, [noteId, updateNote])

  return { saveStatus, triggerSave }
}
