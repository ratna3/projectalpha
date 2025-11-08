import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { ThemeProvider } from './components/providers/ThemeProvider';
import Layout from './components/layout/Layout';
import HomePage from './pages/HomePage';
import ChatPage from './pages/ChatPage';
import EditorPage from './pages/EditorPage';
import EnhancedEditorPage from './pages/EnhancedEditorPage';
import ProjectsPage from './pages/ProjectsPage';

function App() {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Layout />}>
            <Route index element={<HomePage />} />
            <Route path="chat" element={<ChatPage />} />
            <Route path="editor" element={<EnhancedEditorPage />} />
            <Route path="editor/:projectId" element={<EnhancedEditorPage />} />
            <Route path="editor-old" element={<EditorPage />} />
            <Route path="projects" element={<ProjectsPage />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </ThemeProvider>
  );
}

export default App;
