import { useState, useEffect } from "react";
import { Auth } from "./pages/Auth";
import { Home } from "./pages/Home";
import PostDagEditor from "./pages/Workflow";
import type { User } from "./types/auth";
import type { WorkflowItem } from "./types/workflow";
import { getToken, getStoredUser, clearAuth } from "./lib/authStorage";
import { getMe } from "./lib/api";
import { ThemeProvider } from "./context/ThemeContext";
import "./App.css";

function App() {
  const [user, setUser] = useState<User | null>(getStoredUser());
  const [token, setToken] = useState<string | null>(getToken());
  const [currentView, setCurrentView] = useState<"home" | "workflow">("home");
  const [activeWorkflow, setActiveWorkflow] = useState<WorkflowItem | null>(null);

  // Validate stored token on startup
  useEffect(() => {
    if (token) {
      getMe()
        .then((res) => {
          setUser(res.user);
        })
        .catch(() => {
          // Token expired or invalid
          clearAuth();
          setUser(null);
          setToken(null);
        });
    }
  }, [token]);

  const handleAuthSuccess = (authUser: User, authToken: string) => {
    setUser(authUser);
    setToken(authToken);
    setCurrentView("home");
  };

  const handleLogout = () => {
    clearAuth();
    setUser(null);
    setToken(null);
    setActiveWorkflow(null);
    setCurrentView("home");
  };

  const handleSelectWorkflow = (workflow: WorkflowItem) => {
    setActiveWorkflow(workflow);
    setCurrentView("workflow");
  };

  const handleCreateNewWorkflow = () => {
    setActiveWorkflow(null);
    setCurrentView("workflow");
  };

  const handleBackToHome = () => {
    setCurrentView("home");
  };

  const handleWorkflowSaved = (saved: WorkflowItem) => {
    setActiveWorkflow(saved);
  };

  return (
    <ThemeProvider>
      {!user || !token ? (
        <Auth onAuthSuccess={handleAuthSuccess} />
      ) : currentView === "home" ? (
        <Home
          user={user}
          onLogout={handleLogout}
          onSelectWorkflow={handleSelectWorkflow}
          onCreateNewWorkflow={handleCreateNewWorkflow}
        />
      ) : (
        <PostDagEditor
          workflow={activeWorkflow}
          onBackToHome={handleBackToHome}
          onWorkflowSaved={handleWorkflowSaved}
        />
      )}
    </ThemeProvider>
  );
}

export default App;

