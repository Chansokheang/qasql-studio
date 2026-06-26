import { Navigate, Route, Routes } from "react-router-dom";
import AppLayout from "./layouts/AppLayout";
import ChatPage from "./pages/ChatPage";
import ProjectsHome from "./pages/ProjectsHome";
import Workbench from "./pages/Workbench";
import Analysis from "./pages/Analysis";
import Settings from "./pages/Settings";

export default function App() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route path="/" element={<Navigate to="/chat" replace />} />

        <Route path="/chat" element={<ChatPage />} />
        <Route path="/chat/:sessionId" element={<ChatPage />} />

        <Route path="/databases" element={<ProjectsHome />} />
        <Route path="/databases/:projectId" element={<Workbench />} />

        <Route path="/analysis" element={<Analysis />} />
        <Route path="/settings" element={<Settings />} />

        {/* Back-compat with the old single-project routes. */}
        <Route path="/projects/:projectId" element={<RedirectToDatabase />} />
        <Route path="*" element={<Navigate to="/chat" replace />} />
      </Route>
    </Routes>
  );
}

function RedirectToDatabase() {
  return <Navigate to="/databases" replace />;
}
