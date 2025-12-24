import { CssBaseline, ThemeProvider, createTheme, Box } from "@mui/material";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  RouterProvider,
  createBrowserRouter,
  Navigate,
  Outlet,
} from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import ErrorBoundary from "./components/ErrorBoundary";
import PrivateRoute from "./components/PrivateRoute";
import DashboardLayout from "./layouts/DashboardLayout";
import Dashboard from "./pages/Dashboard";
import Projects from "./pages/Projects";
import Users from "./pages/Users";
import Settings from "./pages/Settings";
import Profile from "./pages/Profile";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import CreateProject from "./pages/CreateProject";
import ProjectDetail from "./pages/ProjectDetail";
import EditProject from "./pages/EditProject";
import LeadsBoard from "./pages/LeadBoard";
import ProjectBudgets from "./pages/ProjectBudgets";
import ProjectExpenses from "./pages/ProjectExpenses";
import FinanceDashboard from "./pages/FinanceDashboard";
import KPIsDashboard from "./pages/KPIsDashboard";
import ProjectDocuments from "./pages/ProjectDocuments";
import ProjectConstruction from "./pages/ProjectConstruction";
// Create a client for React Query
const queryClient = new QueryClient();

// Create a theme instance
const theme = createTheme({
  palette: {
    primary: {
      main: "#1976d2",
    },
    secondary: {
      main: "#dc004e",
    },
    background: {
      default: "#f5f5f5",
    },
  },
  typography: {
    fontFamily: [
      "-apple-system",
      "BlinkMacSystemFont",
      '"Segoe UI"',
      "Roboto",
      '"Helvetica Neue"',
      "Arial",
      "sans-serif",
      '"Apple Color Emoji"',
      '"Segoe UI Emoji"',
      '"Segoe UI Symbol"',
    ].join(","),
  },
  components: {
    MuiDrawer: {
      styleOverrides: {
        paper: {
          backgroundColor: "#f5f5f5",
        },
      },
    },
  },
});

// Create the router with the layout
const router = createBrowserRouter([
  {
    path: "/",
    element: <Navigate to="/dashboard" replace />,
  },
  {
    path: "/login",
    element: <Login />,
  },
  {
    path: "/signup",
    element: <Signup />,
  },
  // Main app routes with DashboardLayout
  {
    path: "/",
    element: (
      <PrivateRoute>
        <DashboardLayout />
      </PrivateRoute>
    ),
    children: [
      {
        index: true,
        path: "dashboard",
        element: <Dashboard />,
      },
      {
        path: "dashboard/kpis",
        element: <KPIsDashboard />,
      },
      // Projects routes
      {
        path: "projects",
        children: [
          {
            index: true,
            element: <Projects />,
          },
          {
            path: "new",
            element: <CreateProject />,
          },
          {
            path: ":projectId",
            element: <ProjectDetail />,
          },
          {
            path: ":projectId/edit",
            element: <EditProject />,
          },
          {
            path: ":projectId/budgets",
            element: <ProjectBudgets />,
          },
          {
            path: ":projectId/expenses",
            element: <ProjectExpenses />,
          },
          {
            path: ":projectId/finance",
            element: <FinanceDashboard />,
          },
          {
            path: ":projectId/documents",
            element: <ProjectDocuments />,
          },
          {
            path: ":projectId/construction",
            element: <ProjectConstruction />,
          },
        ],
      },
      {
        path: "users",
        element: (
          <PrivateRoute requiredRole="admin">
            <Users />
          </PrivateRoute>
        ),
      },
      {
        path: "settings",
        element: <Settings />,
      },
      {
        path: "profile",
        element: <Profile />,
      },
      { path: "/leads", element: <LeadsBoard /> },
    ],
  },
  // Fallback route
  {
    path: "*",
    element: <Navigate to="/dashboard" replace />,
  },
]);

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <QueryClientProvider client={queryClient}>
          <AuthProvider>
            <RouterProvider router={router} />
          </AuthProvider>
        </QueryClientProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
