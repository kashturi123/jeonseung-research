import React, { useState, useEffect } from 'react';
import { 
  FolderKanban, 
  Plus, 
  Trash2, 
  Edit3, 
  FileText, 
  BookOpen, 
  Network, 
  ScrollText, 
  Scale, 
  Check, 
  X, 
  ExternalLink, 
  AlertCircle, 
  Save, 
  StickyNote, 
  Database, 
  Search,
  Sparkles,
  ArrowRight,
  Clock,
  Layers,
  FolderOpen
} from 'lucide-react';
import { ResearchPaper, ResearchProject, SavedProjectItem, NavigationSection } from '../types';
import { 
  loadProjectsFromStorage, 
  saveProjectsToStorage, 
  createNewProject, 
  updateProject, 
  deleteProject, 
  addItemToProject, 
  removeItemFromProject, 
  togglePaperInProject 
} from '../services/workspaceService';
import { useI18n } from '../i18n/I18nContext';

interface WorkspacesViewProps {
  papers: ResearchPaper[];
  onSelectPaper: (paper: ResearchPaper) => void;
  onNavigate: (section: NavigationSection) => void;
}

export const WorkspacesView: React.FC<WorkspacesViewProps> = ({
  papers,
  onSelectPaper,
  onNavigate,
}) => {
  const { t } = useI18n();
  const [projects, setProjects] = useState<ResearchProject[]>(loadProjectsFromStorage);
  const [activeProjectId, setActiveProjectId] = useState<string>(() => {
    const list = loadProjectsFromStorage();
    return list[0]?.id || '';
  });

  const [searchQuery, setSearchQuery] = useState('');
  const [isCreatingProject, setIsCreatingProject] = useState(false);
  const [newProjectName, setNewProjectName] = useState('');
  const [newProjectDesc, setNewProjectDesc] = useState('');
  const [newProjectColor, setNewProjectColor] = useState('#B65F48');

  // Editing active project state
  const [isEditingMetadata, setIsEditingMetadata] = useState(false);
  const [editName, setEditName] = useState('');
  const [editDesc, setEditDesc] = useState('');

  // Note editor
  const [projectNote, setProjectNote] = useState('');
  const [isSavingNote, setIsSavingNote] = useState(false);
  const [noteSavedFeedback, setNoteSavedFeedback] = useState(false);

  // New quick note modal / inline form
  const [isAddingNote, setIsAddingNote] = useState(false);
  const [noteTitle, setNoteTitle] = useState('');
  const [noteBody, setNoteBody] = useState('');

  const activeProject = projects.find(p => p.id === activeProjectId) || projects[0] || null;

  useEffect(() => {
    if (activeProject) {
      setProjectNote(activeProject.notes || '');
      setEditName(activeProject.name);
      setEditDesc(activeProject.description || '');
    }
  }, [activeProject?.id]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProjectName.trim()) return;

    const created = createNewProject(newProjectName, newProjectDesc, newProjectColor);
    setProjects(loadProjectsFromStorage());
    setActiveProjectId(created.id);
    setNewProjectName('');
    setNewProjectDesc('');
    setIsCreatingProject(false);
  };

  const handleSaveMetadata = () => {
    if (!activeProject || !editName.trim()) return;
    const updated = updateProject(activeProject.id, {
      name: editName.trim(),
      description: editDesc.trim(),
    });
    setProjects(updated);
    setIsEditingMetadata(false);
  };

  const handleDelete = (projId: string) => {
    if (projects.length <= 1) {
      alert('You must keep at least one active research workspace.');
      return;
    }
    if (window.confirm('Are you sure you want to delete this research project workspace?')) {
      const remaining = deleteProject(projId);
      setProjects(remaining);
      if (activeProjectId === projId) {
        setActiveProjectId(remaining[0]?.id || '');
      }
    }
  };

  const handleSaveNotes = () => {
    if (!activeProject) return;
    setIsSavingNote(true);
    const updated = updateProject(activeProject.id, {
      notes: projectNote,
    });
    setProjects(updated);
    setIsSavingNote(false);
    setNoteSavedFeedback(true);
    setTimeout(() => setNoteSavedFeedback(false), 2000);
  };

  const handleAddCustomNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProject || !noteTitle.trim()) return;

    const { updatedProjects } = addItemToProject(activeProject.id, {
      type: 'note',
      title: noteTitle.trim(),
      data: { content: noteBody.trim() },
      notes: 'User created research annotation',
    });

    setProjects(updatedProjects);
    setNoteTitle('');
    setNoteBody('');
    setIsAddingNote(false);
  };

  const handleRemoveItem = (itemId: string) => {
    if (!activeProject) return;
    const updated = removeItemFromProject(activeProject.id, itemId);
    setProjects(updated);
  };

  const handleTogglePaper = (paperId: string) => {
    if (!activeProject) return;
    const updated = togglePaperInProject(activeProject.id, paperId);
    setProjects(updated);
  };

  const filteredProjects = projects.filter(p => 
    p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (p.description && p.description.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const getItemIcon = (type: SavedProjectItem['type']) => {
    switch (type) {
      case 'paper':
        return <FileText className="w-4 h-4 text-[#263F50]" />;
      case 'comparison':
        return <Scale className="w-4 h-4 text-[#B65F48]" />;
      case 'evidence_query':
        return <Network className="w-4 h-4 text-[#263F50]" />;
      case 'research_brief':
        return <ScrollText className="w-4 h-4 text-[#B65F48]" />;
      case 'note':
      default:
        return <StickyNote className="w-4 h-4 text-[#30363B]" />;
    }
  };

  const getItemTypeBadge = (type: SavedProjectItem['type']) => {
    switch (type) {
      case 'paper':
        return 'bg-[#263F50] text-white';
      case 'comparison':
        return 'bg-[#B65F48] text-white';
      case 'evidence_query':
        return 'bg-[#DCE5DE] text-[#263F50] font-bold';
      case 'research_brief':
        return 'bg-[#F5F0E8] text-[#263F50] border border-[#E2DDD4] font-bold';
      case 'note':
      default:
        return 'bg-[#F5F0E8] text-[#687078] border border-[#E2DDD4] font-bold';
    }
  };

  const projectPapers = papers.filter(p => activeProject?.paperIds.includes(p.id));

  return (
    <div className="space-y-6 pb-16 max-w-6xl mx-auto">
      
      {/* Top Banner & Persistence Architecture Callout */}
      <div className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-3xl p-6 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-3">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <FolderKanban className="w-5 h-5 text-[#B65F48]" />
              <h1 className="font-editorial text-2xl font-bold text-[#263F50]">
                Research Workspaces
              </h1>
            </div>
            <p className="text-xs text-[#687078] font-medium">
              Organize multi-paper research projects, synthesize findings, collect comparative matrices, and archive verified evidence dossiers.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsCreatingProject(true)}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-[#B65F48] hover:bg-[#9E523E] text-white shadow-sm transition active:scale-95"
            >
              <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
              <span>New Research Project</span>
            </button>
          </div>
        </div>

        {/* Persistence Transparency Notice */}
        <div className="mt-3 p-3.5 rounded-2xl bg-[#F5F0E8] border border-[#E2DDD4] flex items-start gap-3 text-xs text-[#687078]">
          <Database className="w-4 h-4 text-[#263F50] shrink-0 mt-0.5" />
          <div className="leading-relaxed">
            <span className="font-bold text-[#263F50]">Storage Architecture Notice: </span>
            <span>
              Your research projects and saved items are persisted locally in browser storage (localStorage). To enable cross-device synchronization, laboratory team sharing, or multi-user access, an external backend database (such as Firebase Firestore or Cloud SQL) would be required.
            </span>
          </div>
        </div>
      </div>

      {/* New Project Modal / Drawer */}
      {isCreatingProject && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm"
          onClick={(e) => e.target === e.currentTarget && setIsCreatingProject(false)}
        >
          <div className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#E2DDD4]">
              <h3 className="font-editorial text-lg font-bold text-[#263F50]">
                Create New Research Project
              </h3>
              <button 
                onClick={() => setIsCreatingProject(false)}
                className="p-1 rounded-lg text-[#687078] hover:text-[#263F50]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-3">
              <div>
                <label className="block text-[11px] font-bold text-[#687078] uppercase mb-1">
                  Project Title *
                </label>
                <input
                  type="text"
                  required
                  value={newProjectName}
                  onChange={(e) => setNewProjectName(e.target.value)}
                  placeholder="e.g. CRISPR Off-Target Dynamics in Primary Cells"
                  className="w-full bg-[#F5F0E8] border border-[#E2DDD4] rounded-xl px-3 py-2 text-xs font-semibold text-[#263F50] focus:outline-none focus:border-[#B65F48]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#687078] uppercase mb-1">
                  Project Scope &amp; Hypothesis
                </label>
                <textarea
                  rows={3}
                  value={newProjectDesc}
                  onChange={(e) => setNewProjectDesc(e.target.value)}
                  placeholder="Briefly state the research question or objective..."
                  className="w-full bg-[#F5F0E8] border border-[#E2DDD4] rounded-xl p-3 text-xs text-[#30363B] focus:outline-none focus:border-[#B65F48] resize-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#687078] uppercase mb-1">
                  Theme Accent
                </label>
                <div className="flex items-center gap-3">
                  {['#B65F48', '#263F50', '#4A7C59', '#7B506F', '#9C6615'].map(color => (
                    <button
                      key={color}
                      type="button"
                      onClick={() => setNewProjectColor(color)}
                      className={`w-6 h-6 rounded-full border-2 transition ${
                        newProjectColor === color ? 'border-[#30363B] scale-110 shadow-sm' : 'border-transparent'
                      }`}
                      style={{ backgroundColor: color }}
                    />
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-[#E2DDD4]">
                <button
                  type="button"
                  onClick={() => setIsCreatingProject(false)}
                  className="px-4 py-2 text-xs font-semibold text-[#687078] hover:text-[#263F50]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-[#B65F48] text-white hover:bg-[#9E523E] transition shadow-sm"
                >
                  Create Project
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Main Workspace Layout: Sidebar Project Switcher + Active Project Detail */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Column: Projects List Selector */}
        <div className="lg:col-span-4 space-y-3">
          <div className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-3xl p-4 shadow-sm space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-[#E2DDD4]">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#687078]">
                Projects ({projects.length})
              </span>
              <button
                onClick={() => setIsCreatingProject(true)}
                className="text-xs font-bold text-[#B65F48] hover:underline flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add</span>
              </button>
            </div>

            {/* Filter */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#687078] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search projects..."
                className="w-full bg-[#F5F0E8] border border-[#E2DDD4] rounded-xl pl-8 pr-3 py-1.5 text-xs text-[#30363B] focus:outline-none focus:border-[#263F50]"
              />
            </div>

            {/* List */}
            <div className="space-y-2 max-h-[500px] overflow-y-auto pr-1">
              {filteredProjects.map((proj) => {
                const isActive = proj.id === activeProject?.id;
                return (
                  <button
                    key={proj.id}
                    onClick={() => setActiveProjectId(proj.id)}
                    className={`w-full text-left p-3.5 rounded-2xl border transition group relative ${
                      isActive
                        ? 'bg-[#263F50] text-white border-[#263F50] shadow-sm'
                        : 'bg-[#F5F0E8]/50 text-[#30363B] border-[#E2DDD4] hover:bg-[#F5F0E8]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2 mb-1">
                      <div className="flex items-center gap-2">
                        <span 
                          className="w-2.5 h-2.5 rounded-full shrink-0" 
                          style={{ backgroundColor: proj.color || '#B65F48' }}
                        />
                        <h3 className={`text-xs font-bold line-clamp-1 ${isActive ? 'text-white' : 'text-[#263F50]'}`}>
                          {proj.name}
                        </h3>
                      </div>
                    </div>

                    {proj.description && (
                      <p className={`text-[11px] line-clamp-2 mb-2 ${isActive ? 'text-[#DCE5DE]' : 'text-[#687078]'}`}>
                        {proj.description}
                      </p>
                    )}

                    <div className={`flex items-center justify-between text-[10px] font-mono ${isActive ? 'text-[#DCE5DE]/80' : 'text-[#687078]'}`}>
                      <span>{proj.paperIds.length} Papers</span>
                      <span>{proj.savedItems.length} Saved Items</span>
                    </div>
                  </button>
                );
              })}

              {filteredProjects.length === 0 && (
                <div className="p-6 text-center text-xs text-[#687078]">
                  No matching projects found.
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Active Project Details & Saved Items */}
        <div className="lg:col-span-8 space-y-6">
          {activeProject ? (
            <div className="space-y-6">
              
              {/* Project Header Card */}
              <div className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-3xl p-6 shadow-sm">
                {isEditingMetadata ? (
                  <div className="space-y-3">
                    <input
                      type="text"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className="w-full bg-[#F5F0E8] border border-[#E2DDD4] rounded-xl px-3 py-2 text-sm font-bold text-[#263F50]"
                    />
                    <textarea
                      rows={2}
                      value={editDesc}
                      onChange={(e) => setEditDesc(e.target.value)}
                      className="w-full bg-[#F5F0E8] border border-[#E2DDD4] rounded-xl p-3 text-xs text-[#30363B] resize-none"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        onClick={() => setIsEditingMetadata(false)}
                        className="px-3 py-1.5 text-xs text-[#687078] hover:text-[#263F50]"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={handleSaveMetadata}
                        className="px-3 py-1.5 bg-[#263F50] text-white rounded-xl text-xs font-bold"
                      >
                        Save Changes
                      </button>
                    </div>
                  </div>
                ) : (
                  <div>
                    <div className="flex items-start justify-between gap-4 pb-3 border-b border-[#E2DDD4]">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span 
                            className="w-3 h-3 rounded-full" 
                            style={{ backgroundColor: activeProject.color || '#B65F48' }}
                          />
                          <h2 className="font-editorial text-2xl font-bold text-[#263F50]">
                            {activeProject.name}
                          </h2>
                        </div>
                        {activeProject.description && (
                          <p className="text-xs text-[#687078] leading-relaxed">
                            {activeProject.description}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          onClick={() => setIsEditingMetadata(true)}
                          className="p-1.5 rounded-lg text-[#687078] hover:text-[#263F50] hover:bg-[#F5F0E8] transition"
                          title="Rename Project"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(activeProject.id)}
                          className="p-1.5 rounded-lg text-[#687078] hover:text-[#B65F48] hover:bg-[#F5F0E8] transition"
                          title="Delete Project"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center gap-4 text-[11px] font-mono text-[#687078] pt-3">
                      <span>Created: {new Date(activeProject.createdAt).toLocaleDateString()}</span>
                      <span>•</span>
                      <span>Updated: {new Date(activeProject.updatedAt).toLocaleDateString()}</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Associated Research Papers in this Project */}
              <div className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-3xl p-6 shadow-sm space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-[#E2DDD4]">
                  <div>
                    <h3 className="font-editorial text-base font-bold text-[#263F50]">
                      Project Publications ({projectPapers.length})
                    </h3>
                    <p className="text-xs text-[#687078]">
                      Papers tracked within this investigation dossier.
                    </p>
                  </div>

                  {/* Add paper quick select */}
                  <div className="relative">
                    <select
                      onChange={(e) => {
                        if (e.target.value) {
                          handleTogglePaper(e.target.value);
                          e.target.value = '';
                        }
                      }}
                      className="bg-[#F5F0E8] border border-[#E2DDD4] text-xs font-semibold text-[#263F50] rounded-xl px-3 py-1.5 focus:outline-none"
                      defaultValue=""
                    >
                      <option value="" disabled>+ Attach Paper to Project</option>
                      {papers.map(p => (
                        <option 
                          key={p.id} 
                          value={p.id}
                          disabled={activeProject.paperIds.includes(p.id)}
                        >
                          {p.title.slice(0, 40)}... {activeProject.paperIds.includes(p.id) ? '(Already Added)' : ''}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {projectPapers.length > 0 ? (
                  <div className="space-y-2.5">
                    {projectPapers.map(paper => (
                      <div 
                        key={paper.id} 
                        className="p-3.5 rounded-2xl bg-[#F5F0E8]/50 border border-[#E2DDD4] flex items-center justify-between gap-3 hover:bg-[#F5F0E8] transition"
                      >
                        <div className="min-w-0 flex-1">
                          <h4 className="text-xs font-bold text-[#263F50] truncate">
                            {paper.title}
                          </h4>
                          <p className="text-[11px] text-[#687078] font-mono mt-0.5">
                            {paper.authors[0]} et al. • {paper.year} • {paper.journal}
                          </p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            onClick={() => {
                              onSelectPaper(paper);
                              onNavigate('paper-analysis');
                            }}
                            className="px-2.5 py-1 rounded-lg text-xs font-bold text-[#263F50] bg-white border border-[#E2DDD4] hover:border-[#263F50] transition flex items-center gap-1"
                          >
                            <span>Analyze</span>
                            <ArrowRight className="w-3 h-3" />
                          </button>
                          <button
                            onClick={() => handleTogglePaper(paper.id)}
                            className="p-1 rounded-lg text-[#687078] hover:text-[#B65F48] transition"
                            title="Remove paper from project"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-8 text-center rounded-2xl bg-[#F5F0E8]/30 border border-dashed border-[#E2DDD4] space-y-2">
                    <BookOpen className="w-6 h-6 text-[#687078] mx-auto" />
                    <p className="text-xs font-semibold text-[#263F50]">No publications attached to this workspace yet.</p>
                    <p className="text-[11px] text-[#687078] max-w-sm mx-auto">
                      Use the dropdown above or go to "My Library" to attach uploaded papers to this investigation.
                    </p>
                  </div>
                )}
              </div>

              {/* Saved Dossier Items (Comparisons, Evidence Queries, Briefs, Annotations) */}
              <div className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-3xl p-6 shadow-sm space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-[#E2DDD4]">
                  <div>
                    <h3 className="font-editorial text-base font-bold text-[#263F50]">
                      Saved Dossier Items ({activeProject.savedItems.length})
                    </h3>
                    <p className="text-xs text-[#687078]">
                      Comparisons, evidence maps, briefs, and protocol notes saved to this project.
                    </p>
                  </div>

                  <button
                    onClick={() => setIsAddingNote(true)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-[#F5F0E8] hover:bg-[#DCE5DE] text-[#263F50] border border-[#E2DDD4] transition"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Project Note</span>
                  </button>
                </div>

                {/* Inline Add Note Form */}
                {isAddingNote && (
                  <form onSubmit={handleAddCustomNote} className="p-4 rounded-2xl bg-[#F5F0E8] border border-[#E2DDD4] space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#263F50]">New Research Note</span>
                      <button 
                        type="button" 
                        onClick={() => setIsAddingNote(false)}
                        className="text-[#687078] hover:text-[#263F50]"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <input
                      type="text"
                      required
                      value={noteTitle}
                      onChange={(e) => setNoteTitle(e.target.value)}
                      placeholder="Note Headline (e.g. Cleavage Buffer Optimization)"
                      className="w-full bg-[#FFFFFF] border border-[#E2DDD4] rounded-xl px-3 py-1.5 text-xs font-semibold text-[#263F50]"
                    />

                    <textarea
                      rows={3}
                      value={noteBody}
                      onChange={(e) => setNoteBody(e.target.value)}
                      placeholder="Enter detailed protocol observation or thesis thought..."
                      className="w-full bg-[#FFFFFF] border border-[#E2DDD4] rounded-xl p-3 text-xs text-[#30363B] resize-none"
                    />

                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setIsAddingNote(false)}
                        className="px-3 py-1 text-xs text-[#687078]"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="px-3 py-1 rounded-xl text-xs font-bold bg-[#B65F48] text-white hover:bg-[#9E523E]"
                      >
                        Save Note
                      </button>
                    </div>
                  </form>
                )}

                {/* Items List */}
                {activeProject.savedItems.length > 0 ? (
                  <div className="space-y-3">
                    {activeProject.savedItems.map((item) => (
                      <div 
                        key={item.id}
                        className="p-4 rounded-2xl bg-[#F5F0E8]/40 border border-[#E2DDD4] space-y-2 hover:bg-[#F5F0E8]/70 transition"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-2">
                            {getItemIcon(item.type)}
                            <span className={`text-[10px] uppercase tracking-wider px-2 py-0.5 rounded ${getItemTypeBadge(item.type)}`}>
                              {item.type.replace('_', ' ')}
                            </span>
                            <h4 className="text-xs font-bold text-[#263F50]">
                              {item.title}
                            </h4>
                          </div>

                          <div className="flex items-center gap-2">
                            <span className="text-[10px] font-mono text-[#687078]">
                              {new Date(item.createdAt).toLocaleDateString()}
                            </span>
                            <button
                              onClick={() => handleRemoveItem(item.id)}
                              className="p-1 rounded-lg text-[#687078] hover:text-[#B65F48] transition"
                              title="Remove item"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {item.data?.content && (
                          <p className="text-xs text-[#30363B] leading-relaxed bg-[#FFFFFF] p-3 rounded-xl border border-[#E2DDD4] font-serif">
                            {item.data.content}
                          </p>
                        )}

                        {item.data?.summary && (
                          <p className="text-xs text-[#30363B] leading-relaxed bg-[#FFFFFF] p-3 rounded-xl border border-[#E2DDD4]">
                            {item.data.summary}
                          </p>
                        )}

                        {item.notes && (
                          <div className="text-[11px] text-[#687078] italic">
                            <span className="font-semibold text-[#263F50]">Annotation:</span> {item.notes}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-8 text-center rounded-2xl bg-[#F5F0E8]/30 border border-dashed border-[#E2DDD4] space-y-2">
                    <Layers className="w-6 h-6 text-[#687078] mx-auto" />
                    <p className="text-xs font-semibold text-[#263F50]">No saved evidence items or comparisons yet.</p>
                    <p className="text-[11px] text-[#687078] max-w-sm mx-auto">
                      Generate multi-paper comparisons, run evidence queries, or draft literature reviews and click "Save to Workspace" to populate this section.
                    </p>
                  </div>
                )}
              </div>

              {/* Project Working Notes / Scratchpad */}
              <div className="bg-[#FFFFFF] border border-[#E2DDD4] rounded-3xl p-6 shadow-sm space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-[#E2DDD4]">
                  <div>
                    <h3 className="font-editorial text-base font-bold text-[#263F50] flex items-center gap-2">
                      <StickyNote className="w-4 h-4 text-[#B65F48]" />
                      <span>Project Hypothesis &amp; Working Notes</span>
                    </h3>
                    <p className="text-xs text-[#687078]">
                      Freeform lab notebook thoughts, ongoing meeting notes, and thesis defense arguments.
                    </p>
                  </div>

                  <button
                    onClick={handleSaveNotes}
                    disabled={isSavingNote}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-[#263F50] hover:bg-[#1C2E3B] text-white transition active:scale-95 disabled:opacity-50"
                  >
                    {noteSavedFeedback ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Save className="w-3.5 h-3.5" />}
                    <span>{noteSavedFeedback ? 'Saved!' : 'Save Notes'}</span>
                  </button>
                </div>

                <textarea
                  rows={5}
                  value={projectNote}
                  onChange={(e) => setProjectNote(e.target.value)}
                  placeholder="Record your ongoing observations, thesis outline notes, or questions to raise during lab meeting..."
                  className="w-full bg-[#F5F0E8] border border-[#E2DDD4] rounded-2xl p-4 text-xs sm:text-sm text-[#30363B] font-mono leading-relaxed focus:outline-none focus:border-[#263F50] resize-y"
                />
              </div>

            </div>
          ) : (
            <div className="p-12 text-center bg-[#FFFFFF] border border-[#E2DDD4] rounded-3xl">
              <FolderOpen className="w-8 h-8 text-[#687078] mx-auto mb-2" />
              <h3 className="text-base font-bold text-[#263F50]">No Workspace Selected</h3>
              <p className="text-xs text-[#687078] mt-1">Please select a workspace from the list or create a new one.</p>
            </div>
          )}
        </div>

      </div>

    </div>
  );
};
