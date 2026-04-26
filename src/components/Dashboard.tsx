import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuthStore } from '../store/useAuthStore';
import { useProjectStore, type Project } from '../store/useProjectStore';
import { useUIStore } from '../store/useUIStore';
import { Loader2, Plus, Map as MapIcon, FolderOpen } from 'lucide-react';
import ProjectCreator from './ProjectCreator';
import MapView from './MapView';

export default function Dashboard() {
  const { user } = useAuthStore();
  const { currentProject, projects, loading, setCurrentProject, setProjects, setLoading } = useProjectStore();
  const [isCreatingProject, setIsCreatingProject] = useState(false);
  const { sidebarOpen, setSidebarOpen } = useUIStore();

  const loadingRef = React.useRef(false);
  const loadedForUserRef = React.useRef<string | null>(null);

  useEffect(() => {
    if (!user) return;
    if (loadedForUserRef.current === user.id) return;
    if (loadingRef.current) return;

    loadingRef.current = true;
    loadedForUserRef.current = user.id;

    const loadData = async () => {
      setLoading(true);
      try {
        const { data: projectsData, error: projectsError } = await supabase
          .from('projects')
          .select('*')
          .order('created_at', { ascending: false });

        if (projectsError) throw projectsError;
        setProjects(projectsData || []);

        const { data: settingsData } = await supabase
          .from('user_settings')
          .select('last_project_id')
          .eq('user_id', user.id)
          .maybeSingle();

        const lastProjectId = settingsData?.last_project_id;

        if (lastProjectId && projectsData) {
          const lastProject = projectsData.find(p => p.id === lastProjectId);
          setCurrentProject(lastProject ?? projectsData[0] ?? null);
        } else if (projectsData && projectsData.length > 0) {
          setCurrentProject(projectsData[0]);
        }
      } catch (error) {
        console.error('Failed to load dashboard data:', error);
        loadedForUserRef.current = null;
      } finally {
        setLoading(false);
        loadingRef.current = false;
      }
    };

    loadData();
  }, [user?.id]);

  const handleProjectSelect = async (project: Project) => {
    setCurrentProject(project);
    setIsCreatingProject(false);
    setSidebarOpen(false);
    if (user) {
      await supabase
        .from('user_settings')
        .upsert({ user_id: user.id, last_project_id: project.id });
    }
  };

  const handleProjectCreated = (newProject: Project) => {
    setProjects([newProject, ...projects]);
    handleProjectSelect(newProject);
  };

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-[var(--color-primary)]" />
      </div>
    );
  }

  return (
    <div className="flex-1 flex relative overflow-hidden">

      {/* Collapsible Sidebar — overlays the map */}
      <div
        className={`absolute left-0 top-0 h-full z-20 flex flex-col transition-transform duration-300 ease-in-out ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
        style={{ width: '16rem' }}
      >
        <div className="w-full h-full bg-[var(--color-surface-container-low)] border-r border-[var(--color-outline-variant)]/50 shadow-xl flex flex-col">
          <div className="p-4 border-b border-[var(--color-outline-variant)]/30">
            <h3 className="text-sm font-semibold tracking-wide uppercase text-[var(--color-on-surface-variant)] mb-4">
              Meine Projekte
            </h3>
            <button
              onClick={() => { setIsCreatingProject(true); setSidebarOpen(false); }}
              className="w-full flex items-center justify-center gap-2 bg-[var(--color-surface-container-highest)] hover:bg-[var(--color-surface-dim)] text-[var(--color-on-surface)] text-sm font-medium py-2 px-3 rounded transition-colors border border-[var(--color-outline-variant)]/50"
            >
              <Plus className="w-4 h-4" /> Neues Projekt
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-2 space-y-1">
            {projects.length === 0 ? (
              <div className="p-4 text-center text-sm text-[var(--color-on-surface-variant)]">
                Keine Projekte vorhanden.
              </div>
            ) : (
              projects.map(p => (
                <button
                  key={p.id}
                  onClick={() => handleProjectSelect(p)}
                  className={`w-full text-left px-3 py-2.5 rounded text-sm flex items-center gap-3 transition-colors ${
                    currentProject?.id === p.id && !isCreatingProject
                      ? 'bg-[var(--color-primary-container)] text-[var(--color-on-primary-container)] font-medium border-l-2 border-[var(--color-primary)]'
                      : 'text-[var(--color-on-surface)] hover:bg-[var(--color-surface-container-high)] border-l-2 border-transparent'
                  }`}
                >
                  <FolderOpen className={`w-4 h-4 shrink-0 ${currentProject?.id === p.id && !isCreatingProject ? 'text-[var(--color-primary)]' : 'text-[var(--color-outline)]'}`} />
                  <span className="truncate">{p.name}</span>
                </button>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Backdrop */}
      {sidebarOpen && (
        <div
          className="absolute inset-0 z-10 bg-black/20 backdrop-blur-[1px]"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Toggle Button — now in App header, not here */}

      {/* Main content — always full width */}
      <div className="flex-1 bg-[var(--color-background)] relative">
        {isCreatingProject || projects.length === 0 ? (
          <ProjectCreator
            onProjectCreated={handleProjectCreated}
            onCancel={projects.length > 0 ? () => setIsCreatingProject(false) : undefined}
          />
        ) : currentProject ? (
          <MapView project={currentProject} />
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center h-full">
            <MapIcon className="w-16 h-16 text-[var(--color-outline-variant)] mb-4" />
            <h2 className="text-xl font-semibold">Kein Projekt ausgewählt</h2>
            <p className="text-[var(--color-on-surface-variant)] mt-2">
              Öffnen Sie die Seitenleiste und wählen Sie ein Projekt.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
