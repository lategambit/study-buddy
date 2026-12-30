import { useNavigate } from 'react-router-dom'
import {
  CheckSquare,
  CalendarClock,
  Timer,
  FileBarChart,
  Sparkles,
  Database,
  Moon,
  Vibrate,
  FilePlus2,
  PackageOpen,
} from 'lucide-react'
import { Screen, AppBar, SectionTitle, ListGroup, ListRow, Switch } from '@/components/ui'
import { useSettings } from '@/store/settings'

export function MoreScreen() {
  const navigate = useNavigate()
  const { theme, toggleTheme, haptics, setHaptics } = useSettings()

  return (
    <Screen>
      <AppBar title="Mehr" />

      <SectionTitle>Organisation</SectionTitle>
      <ListGroup className="mb-6">
        <ListRow
          icon={CheckSquare}
          label="Hausaufgaben"
          sub="To-dos mit Fälligkeit"
          onClick={() => navigate('/mehr/hausaufgaben')}
        />
        <ListRow
          icon={CalendarClock}
          label="Termine"
          sub="Klassenarbeiten, Tests & Countdown"
          onClick={() => navigate('/mehr/termine')}
        />
        <ListRow
          icon={Timer}
          label="Lern-Timer"
          sub="Pomodoro 25 / 5"
          onClick={() => navigate('/mehr/timer')}
        />
      </ListGroup>

      <SectionTitle>Lernen</SectionTitle>
      <ListGroup className="mb-6">
        <ListRow
          icon={Sparkles}
          label="So lernst du richtig"
          sub="Lern-Guide — Methoden, die wirken"
          accent
          onClick={() => navigate('/bibliothek/buecher/lern-guide')}
        />
        <ListRow
          icon={FileBarChart}
          label="Lern-Report"
          sub="Dein Lernstand als Markdown-Text"
          onClick={() => navigate('/mehr/report')}
        />
      </ListGroup>

      <SectionTitle>Inhalte</SectionTitle>
      <ListGroup className="mb-6">
        <ListRow
          icon={FilePlus2}
          label="Inhalte importieren"
          sub="Fach- oder Buch-Pack als JSON laden"
          accent
          onClick={() => navigate('/mehr/import-inhalt')}
        />
        <ListRow
          icon={PackageOpen}
          label="Importierte Inhalte"
          sub="Importe verwalten & löschen"
          onClick={() => navigate('/mehr/inhalte')}
        />
      </ListGroup>

      <SectionTitle>Daten</SectionTitle>
      <ListGroup className="mb-6">
        <ListRow
          icon={Database}
          label="Backup"
          sub="Alles als ZIP sichern & wiederherstellen"
          onClick={() => navigate('/mehr/backup')}
        />
      </ListGroup>

      <SectionTitle>Einstellungen</SectionTitle>
      <ListGroup className="mb-6">
        <ListRow
          icon={Moon}
          label="Dunkles Design"
          right={<Switch checked={theme === 'dark'} onChange={toggleTheme} label="Dunkles Design" />}
        />
        <ListRow
          icon={Vibrate}
          label="Haptisches Feedback"
          right={<Switch checked={haptics} onChange={setHaptics} label="Haptisches Feedback" />}
        />
      </ListGroup>

      <p className="px-1 text-center text-[12px] text-muted">
        Study Buddy · offline & ohne Account
      </p>
    </Screen>
  )
}
