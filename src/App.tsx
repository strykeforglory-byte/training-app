import { HashRouter, NavLink, Route, Routes } from 'react-router-dom'
import Home from './pages/Home'
import WorkoutPage from './pages/WorkoutPage'
import { HistoryDetail, HistoryList } from './pages/History'
import { ExerciseDetail, ExerciseEdit, ExerciseList } from './pages/Exercises'
import { TemplateEdit, TemplateList } from './pages/Templates'
import Settings from './pages/Settings'

export default function App() {
  return (
    <HashRouter>
      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/workout/:id" element={<WorkoutPage />} />
          <Route path="/history" element={<HistoryList />} />
          <Route path="/history/:id" element={<HistoryDetail />} />
          <Route path="/exercises" element={<ExerciseList />} />
          <Route path="/exercises/new" element={<ExerciseEdit />} />
          <Route path="/exercises/:id" element={<ExerciseDetail />} />
          <Route path="/exercises/:id/edit" element={<ExerciseEdit />} />
          <Route path="/templates" element={<TemplateList />} />
          <Route path="/templates/new" element={<TemplateEdit />} />
          <Route path="/templates/:id" element={<TemplateEdit />} />
          <Route path="/more" element={<Settings />} />
        </Routes>
      </main>
      <nav className="tabbar">
        <NavLink to="/" end>Train</NavLink>
        <NavLink to="/exercises">Exercises</NavLink>
        <NavLink to="/history">History</NavLink>
        <NavLink to="/more">More</NavLink>
      </nav>
    </HashRouter>
  )
}
