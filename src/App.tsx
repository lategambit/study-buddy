import { useEffect, useState } from 'react'
import { BrowserRouter, Routes, Route, Navigate, useParams } from 'react-router-dom'
import { MotionConfig } from 'framer-motion'
import { Layout } from './components/Layout'
import { applyTheme, useSettings } from './store/settings'
import { useTimerEngine } from './store/timer'
import { loadImports } from './lib/packImport'

/** Remount des DrillScreens bei Aufgaben-Wechsel, damit der lokale
 *  Phasen-State (work/solution/rated) sauber zurückgesetzt wird. */
function DrillScreenKeyed() {
  const { drillId } = useParams()
  return <DrillScreen key={drillId} />
}
import { TodayScreen } from './screens/TodayScreen'
import { LearnScreen } from './screens/LearnScreen'
import { SubjectScreen } from './screens/SubjectScreen'
import { PathLessonScreen } from './screens/learn/PathLessonScreen'
import { DrillListScreen } from './screens/learn/DrillListScreen'
import { DrillScreen } from './screens/learn/DrillScreen'
import { FlashcardsScreen } from './screens/FlashcardsScreen'
import { QuizScreen } from './screens/QuizScreen'
import { ErrorDeckScreen } from './screens/ErrorDeckScreen'
import { PhotosScreen } from './screens/photos/PhotosScreen'
import { PhotoViewerScreen } from './screens/photos/PhotoViewerScreen'
import { LibraryScreen } from './screens/LibraryScreen'
import { BooksScreen } from './screens/library/BooksScreen'
import { BookScreen } from './screens/library/BookScreen'
import { LessonScreen } from './screens/library/LessonScreen'
import { SavedCardsScreen } from './screens/library/SavedCardsScreen'
import { DocReaderScreen } from './screens/library/DocReaderScreen'
import { GradesScreen } from './screens/GradesScreen'
import { SubjectGradesScreen } from './screens/grades/SubjectGradesScreen'
import { MoreScreen } from './screens/MoreScreen'
import { ImportScreen } from './screens/ImportScreen'
import { TermineScreen } from './screens/more/TermineScreen'
import { HausaufgabenScreen } from './screens/more/HausaufgabenScreen'
import { TimerScreen } from './screens/more/TimerScreen'
import { ReportScreen } from './screens/more/ReportScreen'
import { BackupScreen } from './screens/more/BackupScreen'
import { ImportContentScreen } from './screens/more/ImportContentScreen'
import { ImportedContentScreen } from './screens/more/ImportedContentScreen'

export function App() {
  const theme = useSettings((s) => s.theme)
  // Erst rendern, wenn die importierten Packs gemerged sind — sonst landet ein
  // Reload/Deep-Link auf importierten Content im Bundle-only-Zustand
  // ("Fach gibt es nicht") und Screens ohne useContent-Abo erholen sich nie.
  const [contentReady, setContentReady] = useState(false)
  useEffect(() => {
    applyTheme(theme)
  }, [theme])
  useEffect(() => {
    void loadImports().finally(() => setContentReady(true))
  }, [])
  useTimerEngine()

  if (!contentReady) {
    return <div className="min-h-dvh bg-bg" />
  }

  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route path="/" element={<TodayScreen />} />

            <Route path="/lernen" element={<LearnScreen />} />
            <Route path="/lernen/:subject" element={<SubjectScreen />} />
            <Route path="/lernen/:subject/pfad/:lessonId" element={<PathLessonScreen />} />
            <Route path="/lernen/:subject/training" element={<DrillListScreen />} />
            <Route path="/lernen/:subject/training/:drillId" element={<DrillScreenKeyed />} />
            <Route path="/lernen/:subject/karteikarten" element={<FlashcardsScreen />} />
            <Route path="/lernen/:subject/quiz" element={<QuizScreen />} />
            <Route path="/lernen/:subject/fotos" element={<PhotosScreen />} />
            <Route path="/lernen/:subject/fotos/:photoId" element={<PhotoViewerScreen />} />

            <Route path="/fehler" element={<ErrorDeckScreen />} />

            <Route path="/bibliothek" element={<LibraryScreen />} />
            <Route path="/bibliothek/buecher" element={<BooksScreen />} />
            <Route path="/bibliothek/gespeichert" element={<SavedCardsScreen />} />
            <Route path="/bibliothek/buecher/:slug" element={<BookScreen />} />
            <Route path="/bibliothek/buecher/:slug/:lessonId" element={<LessonScreen />} />
            <Route path="/bibliothek/doc/:docId" element={<DocReaderScreen />} />

            <Route path="/noten" element={<GradesScreen />} />
            <Route path="/noten/:subject" element={<SubjectGradesScreen />} />

            <Route path="/mehr" element={<MoreScreen />} />
            <Route path="/mehr/hausaufgaben" element={<HausaufgabenScreen />} />
            <Route path="/mehr/termine" element={<TermineScreen />} />
            <Route path="/mehr/timer" element={<TimerScreen />} />
            <Route path="/mehr/report" element={<ReportScreen />} />
            <Route path="/mehr/backup" element={<BackupScreen />} />
            <Route path="/mehr/import-inhalt" element={<ImportContentScreen />} />
            <Route path="/mehr/inhalte" element={<ImportedContentScreen />} />

            <Route path="/import" element={<ImportScreen />} />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </MotionConfig>
  )
}
