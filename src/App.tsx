import { useEffect, useState } from 'react';
import { Header } from './components/Header';
import { HomeView } from './components/HomeView';
import { LessonsArcadeView } from './components/LessonsArcadeView';
import { ProgressView } from './components/ProgressView';
import { SkillsView } from './components/SkillsView';
import { TasksView } from './components/TasksView';
import { useUserProgress } from './hooks/useUserProgress';
import { AppSection, SkillType, UILang } from './types';

export default function App() {
  const [lang, setLang] = useState<UILang>(() => {
    try {
      const saved = localStorage.getItem('zooglish_lang');
      return saved === 'en' ? 'en' : 'es';
    } catch {
      return 'es';
    }
  });

  const [activeSection, setActiveSection] = useState<AppSection>('home');
  const [selectedSkill, setSelectedSkill] = useState<SkillType>('speaking');

  const {
    profiles,
    activeProfile,
    recordOutcome,
    switchProfile,
    createProfile,
    resetActiveProfile,
  } = useUserProgress();

  useEffect(() => {
    try {
      localStorage.setItem('zooglish_lang', lang);
      document.documentElement.lang = lang;
    } catch {
      // Ignore storage error
    }
  }, [lang]);

  const handleNavigate = (
    section: AppSection,
    options?: { skill?: SkillType; subTab?: string }
  ) => {
    if (options?.skill) {
      setSelectedSkill(options.skill);
    }
    setActiveSection(section);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#1E1B2E]">
      <Header
        activeSection={activeSection}
        onNavigate={(sec) => handleNavigate(sec)}
        lang={lang}
        onChangeLang={setLang}
      />

      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 py-8">
        {activeSection === 'home' && (
          <HomeView lang={lang} profile={activeProfile} onNavigate={handleNavigate} />
        )}

        {activeSection === 'skills' && (
          <SkillsView
            lang={lang}
            profile={activeProfile}
            initialSkill={selectedSkill}
            onRecordOutcome={recordOutcome}
          />
        )}

        {activeSection === 'tasks' && (
          <TasksView
            lang={lang}
            profile={activeProfile}
            onNavigate={handleNavigate}
            onRecordOutcome={recordOutcome}
          />
        )}

        {activeSection === 'lessons' && (
          <LessonsArcadeView
            lang={lang}
            profile={activeProfile}
            onRecordOutcome={recordOutcome}
          />
        )}

        {activeSection === 'progress' && (
          <ProgressView
            lang={lang}
            profiles={profiles}
            activeProfile={activeProfile}
            onSwitchProfile={switchProfile}
            onCreateProfile={createProfile}
            onResetProfile={resetActiveProfile}
          />
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white py-5 px-4 text-center text-xs text-slate-500 flex flex-wrap items-center justify-center gap-3">
        <span>
          Zooglish · {lang === 'es' ? 'Plataforma interactiva de inglés' : 'Interactive English Learning Studio'} · {new Date().getFullYear()}
        </span>
        <span aria-hidden="true">·</span>
        <a
          href="/zooglish.html"
          download="zooglish.html"
          className="font-semibold text-violet-700 hover:text-violet-900 underline underline-offset-2"
        >
          {lang === 'es' ? 'Descargar página (.html)' : 'Download page (.html)'}
        </a>
      </footer>
    </div>
  );
}
