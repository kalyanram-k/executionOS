import React, { useMemo, useState } from 'react';
import {
  Plus,
  Search,
  Pin,
  Archive,
  Trash2,
  RotateCcw,
  Check,
  ArrowLeft,
  Code2,
} from 'lucide-react';
import { NoteItem } from '../types/execution';
import { formatOffsetDate } from '../data/sampleData';
import { useExecution } from '../context/ExecutionContext';
import {
  Button,
  Card,
  EmptyState,
  SectionHeader,
  SegmentedTabs,
  inputClass,
  labelClass,
} from '../components/ui/Primitives';
import { SelectField } from '../components/ui/Pickers';

type NotepadTab = 'quick' | 'folders' | 'pinned' | 'journal' | 'archive' | 'trash';

export const NotepadScreen: React.FC = () => {
  const { data, updateData, archiveToBin, showToast } = useExecution();
  const [tab, setTab] = useState<NotepadTab>('quick');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFolder, setSelectedFolder] = useState<string>('All');
  const [selectedTag, setSelectedTag] = useState<string>('All');
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);

  // New folder / checklist / snippet drafts
  const [newFolderName, setNewFolderName] = useState('');
  const [newCheckItem, setNewCheckItem] = useState('');
  const [showSnippetEditor, setShowSnippetEditor] = useState(false);

  // Daily journal inputs
  const [djIntention, setDjIntention] = useState('');
  const [djReflection, setDjReflection] = useState('');
  const [djGratitude, setDjGratitude] = useState('');

  const allTags = useMemo(() => {
    const set = new Set<string>();
    data.notepad.notes.forEach((n) => n.tags.forEach((t) => set.add(t)));
    return Array.from(set).sort();
  }, [data.notepad.notes]);

  const activeEditingNote = useMemo(
    () => data.notepad.notes.find((n) => n.id === editingNoteId) || null,
    [data.notepad.notes, editingNoteId]
  );

  const visibleNotes = useMemo(() => {
    return data.notepad.notes
      .filter((n) => {
        if (tab === 'trash') return n.trashed;
        if (n.trashed) return false;
        if (tab === 'archive') return n.archived;
        if (n.archived) return false;
        if (tab === 'pinned' && !n.pinned) return false;
        if (selectedFolder !== 'All' && n.folder !== selectedFolder) return false;
        if (selectedTag !== 'All' && !n.tags.includes(selectedTag)) return false;
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          return (
            n.title.toLowerCase().includes(q) ||
            n.content.toLowerCase().includes(q) ||
            n.tags.some((t) => t.toLowerCase().includes(q))
          );
        }
        return true;
      })
      .sort((a, b) => Number(b.pinned) - Number(a.pinned));
  }, [data.notepad.notes, tab, selectedFolder, selectedTag, searchQuery]);

  const createNote = () => {
    const fresh: NoteItem = {
      id: `note-${Date.now()}`,
      title: 'Untitled note',
      content: '',
      folder: selectedFolder !== 'All' ? selectedFolder : data.notepad.folders[0] || 'General',
      tags: [],
      pinned: tab === 'pinned',
      archived: false,
      trashed: false,
      checklist: [],
      updatedAt: formatOffsetDate(0),
    };
    updateData((prev) => ({
      ...prev,
      notepad: { ...prev.notepad, notes: [fresh, ...prev.notepad.notes] },
    }));
    setEditingNoteId(fresh.id);
    setShowSnippetEditor(false);
  };

  const updateNote = (id: string, patch: Partial<NoteItem>) => {
    updateData((prev) => ({
      ...prev,
      notepad: {
        ...prev.notepad,
        notes: prev.notepad.notes.map((n) =>
          n.id === id ? { ...n, ...patch, updatedAt: formatOffsetDate(0) } : n
        ),
      },
    }));
  };

  const deleteNotePermanently = (id: string) => {
    updateData((prev) => ({
      ...prev,
      notepad: {
        ...prev.notepad,
        notes: prev.notepad.notes.filter((n) => n.id !== id),
      },
    }));
    if (editingNoteId === id) setEditingNoteId(null);
    showToast('Note permanently removed');
  };

  const addFolder = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newFolderName.trim();
    if (!cleaned || data.notepad.folders.includes(cleaned)) return;
    updateData((prev) => ({
      ...prev,
      notepad: { ...prev.notepad, folders: [...prev.notepad.folders, cleaned] },
    }));
    setNewFolderName('');
    showToast('Folder created');
  };

  const saveDailyJournal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!djIntention.trim() && !djReflection.trim()) return;
    updateData((prev) => ({
      ...prev,
      notepad: {
        ...prev.notepad,
        dailyJournals: [
          {
            id: `dj-${Date.now()}`,
            date: formatOffsetDate(0),
            intention: djIntention.trim(),
            reflection: djReflection.trim(),
            gratitude: djGratitude.trim(),
          },
          ...prev.notepad.dailyJournals,
        ],
      },
    }));
    setDjIntention('');
    setDjReflection('');
    setDjGratitude('');
    showToast('Daily journal entry saved');
  };

  // Distraction-Free Note Editor View
  if (activeEditingNote) {
    return (
      <div className="space-y-5 max-w-3xl mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button variant="ghost" size="sm" onClick={() => setEditingNoteId(null)}>
            <ArrowLeft className="w-4 h-4" /> Back to notes
          </Button>
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => updateNote(activeEditingNote.id, { pinned: !activeEditingNote.pinned })}
            >
              <Pin className="w-3.5 h-3.5" /> {activeEditingNote.pinned ? 'Pinned' : 'Pin'}
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                updateNote(activeEditingNote.id, { archived: !activeEditingNote.archived });
                setEditingNoteId(null);
                showToast(activeEditingNote.archived ? 'Restored from archive' : 'Note archived');
              }}
            >
              <Archive className="w-3.5 h-3.5" /> {activeEditingNote.archived ? 'Unarchive' : 'Archive'}
            </Button>
            <Button
              variant="danger"
              size="sm"
              onClick={() => {
                updateNote(activeEditingNote.id, { trashed: true });
                archiveToBin({
                  domain: 'Notepad',
                  kind: 'notepad_note',
                  itemLabel: 'Note',
                  title: activeEditingNote.title || 'Untitled note',
                  summary: `${activeEditingNote.folder} · ${activeEditingNote.content.slice(0, 60) || 'Empty note'}`,
                  payload: activeEditingNote,
                });
                setEditingNoteId(null);
              }}
            >
              <Trash2 className="w-3.5 h-3.5" /> Trash
            </Button>
          </div>
        </div>

        <Card padding="lg" className="space-y-5">
          <input
            aria-label="Note title"
            value={activeEditingNote.title}
            onChange={(e) => updateNote(activeEditingNote.id, { title: e.target.value })}
            placeholder="Note title"
            className="w-full font-heading text-2xl font-semibold bg-transparent text-[var(--ex-ink)] focus:outline-none"
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pb-4 border-b border-[var(--ex-border)]">
            <div>
              <label className={labelClass} htmlFor="note-folder">
                Folder
              </label>
              <SelectField
                id="note-folder"
                value={activeEditingNote.folder}
                onChange={(val) => updateNote(activeEditingNote.id, { folder: val })}
                options={data.notepad.folders.map((f) => ({ value: f, label: f }))}
              />
            </div>
            <div>
              <label className={labelClass} htmlFor="note-tags">
                Tags (comma separated)
              </label>
              <input
                id="note-tags"
                value={activeEditingNote.tags.join(', ')}
                onChange={(e) =>
                  updateNote(activeEditingNote.id, {
                    tags: e.target.value
                      .split(',')
                      .map((t) => t.trim())
                      .filter(Boolean),
                  })
                }
                placeholder="design, routine, reading"
                className={inputClass}
              />
            </div>
          </div>

          <textarea
            aria-label="Note body"
            rows={7}
            value={activeEditingNote.content}
            onChange={(e) => updateNote(activeEditingNote.id, { content: e.target.value })}
            placeholder="Write freely without distraction..."
            className="w-full bg-transparent text-base leading-relaxed text-[var(--ex-ink)] placeholder:text-[var(--ex-ink-muted)] focus:outline-none resize-y"
          />

          {/* Interactive Checklist Section */}
          <div className="pt-4 border-t border-[var(--ex-border)] space-y-3">
            <p className="text-xs font-semibold text-[var(--ex-ink-secondary)]">Checklist</p>
            {activeEditingNote.checklist.length > 0 && (
              <div className="space-y-1.5">
                {activeEditingNote.checklist.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() =>
                      updateNote(activeEditingNote.id, {
                        checklist: activeEditingNote.checklist.map((c) =>
                          c.id === item.id ? { ...c, checked: !c.checked } : c
                        ),
                      })
                    }
                    className="w-full flex items-center gap-2.5 py-1.5 text-left cursor-pointer"
                  >
                    <span
                      className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                        item.checked
                          ? 'bg-[var(--ex-primary)] border-[var(--ex-primary)] text-white'
                          : 'border-[var(--ex-border-strong)]'
                      }`}
                    >
                      {item.checked && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                    </span>
                    <span
                      className={`text-sm ${
                        item.checked ? 'line-through text-[var(--ex-ink-muted)]' : 'text-[var(--ex-ink)]'
                      }`}
                    >
                      {item.text}
                    </span>
                  </button>
                ))}
              </div>
            )}
            <div className="flex gap-2">
              <input
                value={newCheckItem}
                onChange={(e) => setNewCheckItem(e.target.value)}
                placeholder="Add checklist item"
                className={inputClass}
              />
              <Button
                variant="secondary"
                onClick={() => {
                  if (!newCheckItem.trim()) return;
                  updateNote(activeEditingNote.id, {
                    checklist: [
                      ...activeEditingNote.checklist,
                      { id: `chk-${Date.now()}`, text: newCheckItem.trim(), checked: false },
                    ],
                  });
                  setNewCheckItem('');
                }}
              >
                Add
              </Button>
            </div>
          </div>

          {/* Code Snippet Section */}
          <div className="pt-4 border-t border-[var(--ex-border)] space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-[var(--ex-ink-secondary)]">Code Snippet</p>
              {!activeEditingNote.codeSnippet && !showSnippetEditor && (
                <Button variant="ghost" size="sm" onClick={() => setShowSnippetEditor(true)}>
                  <Code2 className="w-4 h-4" /> Attach code snippet
                </Button>
              )}
            </div>
            {(activeEditingNote.codeSnippet || showSnippetEditor) && (
              <div className="space-y-2.5">
                <input
                  aria-label="Snippet language"
                  value={activeEditingNote.codeSnippet?.language || 'TypeScript'}
                  onChange={(e) =>
                    updateNote(activeEditingNote.id, {
                      codeSnippet: {
                        language: e.target.value,
                        code: activeEditingNote.codeSnippet?.code || '',
                      },
                    })
                  }
                  placeholder="Language (e.g., TypeScript, SQL)"
                  className={inputClass}
                />
                <textarea
                  aria-label="Code snippet content"
                  rows={5}
                  value={activeEditingNote.codeSnippet?.code || ''}
                  onChange={(e) =>
                    updateNote(activeEditingNote.id, {
                      codeSnippet: {
                        language: activeEditingNote.codeSnippet?.language || 'TypeScript',
                        code: e.target.value,
                      },
                    })
                  }
                  placeholder="Write or paste code snippet..."
                  className={`${inputClass} font-mono text-xs leading-relaxed`}
                />
              </div>
            )}
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <SectionHeader
        title="Notepad"
        subtitle="Distraction-free notes, folders, checklists, snippets, and daily reflection."
        action={
          <Button onClick={createNote}>
            <Plus className="w-4 h-4" /> New note
          </Button>
        }
      />

      <SegmentedTabs<NotepadTab>
        value={tab}
        onChange={setTab}
        options={[
          { value: 'quick', label: 'Quick Notes' },
          { value: 'folders', label: 'Folders' },
          { value: 'pinned', label: 'Pinned' },
          { value: 'journal', label: 'Daily Journal' },
          { value: 'archive', label: 'Archive' },
          { value: 'trash', label: 'Trash' },
        ]}
      />

      {tab !== 'journal' && (
        <div className="space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 text-[var(--ex-ink-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              aria-label="Search notes and tags"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search notes, ideas, or tags..."
              className={`${inputClass} pl-10`}
            />
          </div>
          {allTags.length > 0 && (
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
              <button
                type="button"
                onClick={() => setSelectedTag('All')}
                className={`min-h-[34px] px-3 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedTag === 'All'
                    ? 'bg-[var(--ex-primary)] text-[var(--ex-primary-ink)]'
                    : 'bg-[var(--ex-surface)] border border-[var(--ex-border)] text-[var(--ex-ink-secondary)]'
                }`}
              >
                All tags
              </button>
              {allTags.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setSelectedTag(tag)}
                  className={`min-h-[34px] px-3 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                    selectedTag === tag
                      ? 'bg-[var(--ex-primary)] text-[var(--ex-primary-ink)]'
                      : 'bg-[var(--ex-surface)] border border-[var(--ex-border)] text-[var(--ex-ink-secondary)]'
                  }`}
                >
                  {tag}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'folders' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {data.notepad.folders.map((folder) => {
              const count = data.notepad.notes.filter(
                (n) => !n.archived && !n.trashed && n.folder === folder
              ).length;
              const active = selectedFolder === folder;
              return (
                <Card
                  key={folder}
                  tone={active ? 'focus' : 'sand'}
                  padding="sm"
                  onClick={() => setSelectedFolder(active ? 'All' : folder)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => e.key === 'Enter' && setSelectedFolder(active ? 'All' : folder)}
                  className="cursor-pointer space-y-1"
                >
                  <p className={`font-heading text-sm font-semibold ${active ? 'text-white' : ''}`}>
                    {folder}
                  </p>
                  <p className={`text-xs tabular-nums ${active ? 'text-white/75' : 'text-[var(--ex-ink-secondary)]'}`}>
                    {count} {count === 1 ? 'note' : 'notes'}
                  </p>
                </Card>
              );
            })}
          </div>
          <form onSubmit={addFolder} className="flex gap-2 max-w-sm">
            <input
              value={newFolderName}
              onChange={(e) => setNewFolderName(e.target.value)}
              placeholder="New folder name"
              className={inputClass}
            />
            <Button variant="secondary" type="submit">
              Create folder
            </Button>
          </form>
        </div>
      )}

      {tab === 'journal' ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <Card tone="lavender" padding="md">
            <h2 className="font-heading text-base font-semibold mb-4">Today’s Reflection</h2>
            <form onSubmit={saveDailyJournal} className="space-y-3.5">
              <div>
                <label className={labelClass} htmlFor="dj-int">
                  Morning intention
                </label>
                <textarea
                  id="dj-int"
                  rows={2}
                  value={djIntention}
                  onChange={(e) => setDjIntention(e.target.value)}
                  placeholder="What deserves calm attention today?"
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass} htmlFor="dj-ref">
                  Evening reflection
                </label>
                <textarea
                  id="dj-ref"
                  rows={3}
                  value={djReflection}
                  onChange={(e) => setDjReflection(e.target.value)}
                  placeholder="What went well and what to refine tomorrow?"
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass} htmlFor="dj-grat">
                  Gratitude note
                </label>
                <input
                  id="dj-grat"
                  value={djGratitude}
                  onChange={(e) => setDjGratitude(e.target.value)}
                  placeholder="One steady thing you appreciated today"
                  className={inputClass}
                />
              </div>
              <Button type="submit" className="w-full">
                Save journal entry
              </Button>
            </form>
          </Card>

          <div className="lg:col-span-2 space-y-3.5">
            {data.notepad.dailyJournals.length === 0 ? (
              <EmptyState
                title="No daily journal entries yet"
                description="Capture a quiet morning intention or evening review."
              />
            ) : (
              data.notepad.dailyJournals.map((entry) => (
                <Card key={entry.id} padding="md" className="space-y-2.5">
                  <p className="text-xs font-semibold text-[var(--ex-primary)] tabular-nums">
                    {entry.date}
                  </p>
                  {entry.intention && (
                    <div>
                      <p className="text-xs text-[var(--ex-ink-muted)]">Intention</p>
                      <p className="text-sm text-[var(--ex-ink)] mt-0.5">{entry.intention}</p>
                    </div>
                  )}
                  {entry.reflection && (
                    <div>
                      <p className="text-xs text-[var(--ex-ink-muted)]">Reflection</p>
                      <p className="text-sm text-[var(--ex-ink-secondary)] mt-0.5">
                        {entry.reflection}
                      </p>
                    </div>
                  )}
                  {entry.gratitude && (
                    <p className="text-xs text-[var(--ex-ink-muted)] pt-1 border-t border-[var(--ex-border)]">
                      Gratitude: {entry.gratitude}
                    </p>
                  )}
                </Card>
              ))
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {visibleNotes.length === 0 ? (
            <div className="md:col-span-2">
              <EmptyState
                title={
                  tab === 'trash'
                    ? 'Trash is empty'
                    : tab === 'archive'
                    ? 'No archived notes'
                    : 'No notes found'
                }
                description={
                  tab === 'trash'
                    ? 'Deleted notes stay here until you restore or remove them permanently.'
                    : 'Create a note to capture checklists, ideas, or code snippets.'
                }
                action={tab !== 'trash' ? <Button onClick={createNote}>New note</Button> : undefined}
              />
            </div>
          ) : (
            visibleNotes.map((note) => (
              <Card
                key={note.id}
                tone={note.pinned ? 'sand' : 'default'}
                padding="md"
                className="flex flex-col justify-between gap-3"
              >
                <div
                  onClick={() => !note.trashed && setEditingNoteId(note.id)}
                  className={`space-y-2 ${!note.trashed ? 'cursor-pointer' : ''}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="font-heading text-base font-semibold text-[var(--ex-ink)]">
                      {note.title}
                    </h2>
                    {note.pinned && <Pin className="w-4 h-4 text-[var(--ex-primary)] shrink-0" />}
                  </div>
                  <p className="text-xs text-[var(--ex-ink-muted)] tabular-nums">
                    {note.folder} · Updated {note.updatedAt}
                    {note.tags.length > 0 ? ` · ${note.tags.join(' / ')}` : ''}
                  </p>
                  {note.content && (
                    <p className="text-sm text-[var(--ex-ink-secondary)] line-clamp-3 leading-relaxed">
                      {note.content}
                    </p>
                  )}
                  {note.checklist.length > 0 && (
                    <p className="text-xs text-[var(--ex-ink-muted)] tabular-nums">
                      Checklist: {note.checklist.filter((c) => c.checked).length}/{note.checklist.length} done
                    </p>
                  )}
                  {note.codeSnippet && (
                    <p className="text-xs font-mono text-[var(--ex-primary)]">
                      Snippet attached ({note.codeSnippet.language})
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-[var(--ex-border)]">
                  {note.trashed ? (
                    <div className="flex items-center gap-2">
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => {
                          updateNote(note.id, { trashed: false });
                          showToast('Note restored');
                        }}
                      >
                        <RotateCcw className="w-3.5 h-3.5" /> Restore
                      </Button>
                      <Button
                        variant="danger"
                        size="sm"
                        onClick={() => deleteNotePermanently(note.id)}
                      >
                        Delete forever
                      </Button>
                    </div>
                  ) : (
                    <>
                      <Button variant="ghost" size="sm" onClick={() => setEditingNoteId(note.id)}>
                        Open editor
                      </Button>
                      {note.archived && (
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => {
                            updateNote(note.id, { archived: false });
                            showToast('Note unarchived');
                          }}
                        >
                          Restore
                        </Button>
                      )}
                    </>
                  )}
                </div>
              </Card>
            ))
          )}
        </div>
      )}
    </div>
  );
};
