import { Navigate } from "react-router-dom";
import PrivateRoute from "./components/PrivateRoute";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import Dashboard from "./pages/Dashboard";
import Projects from "./pages/Projects";
import CreateProject from "./pages/CreateProject";
import ProjectDetail from "./pages/ProjectDetail";
import EditProject from "./pages/EditProject";
import BookingDetail from "./pages/BookingDetail";
import ProjectConstruction from "./pages/ProjectConstruction";
import ProjectBudgets from "./pages/ProjectBudgets";
import ProjectExpenses from "./pages/ProjectExpenses";
import FinanceDashboard from "./pages/FinanceDashboard";
import KPIsDashboard from "./pages/KPIsDashboard";
import ProjectDocuments from "./pages/ProjectDocuments";
import ProjectTasks from "./pages/ProjectTasks";
import SearchPage from "./pages/SearchPage";
// Export the routes array to be used in App.jsx
export default [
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
  {
    path: "/projects/:projectId/budgets",
    element: <ProjectBudgets />,
  },
  {
    path: "/projects/:projectId/expenses",
    element: <ProjectExpenses />,
  },
  {
    path: "/projects/:projectId/finance",
    element: <FinanceDashboard />,
  },
  {
    path: "/dashboard/kpis",
    element: <KPIsDashboard />,
  },
  {
    path: "/projects/:projectId/tasks",
    element: <ProjectTasks />,
  },
  {
    path: "/projects/:projectId/documents",
    element: <ProjectDocuments />,
  },
  {
    path: "/search",
    element: <SearchPage />,
  },
  {
    path: "/search/:query",
    element: <SearchPage />,
  },
  // Protected routes
  {
    element: <PrivateRoute />,
    children: [
      // Dashboard
      {
        path: "/dashboard",
        element: <Dashboard />,
      },
      // Projects
      {
        path: "/projects",
        element: <Projects />,
      },
      {
        path: "/projects/new",
        element: <CreateProject />,
      },
      {
        path: "/projects/:projectId",
        element: <ProjectDetail />,
      },
      {
        path: "/projects/:projectId/construction",
        element: <ProjectConstruction />,
      },
      {
        path: "/projects/:projectId/edit",
        element: <EditProject />,
      },
      {
        path: "/bookings/:bookingId",
        element: <BookingDetail />,
      },
    ],
  },
  // Catch-all route
  {
    path: "*",
    element: <Navigate to="/dashboard" replace />,
  },
];
