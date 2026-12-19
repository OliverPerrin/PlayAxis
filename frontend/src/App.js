import { Suspense, useEffect } from "react";
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  matchRoutes,
  useLocation,
} from "react-router-dom";
import AppShell from "./components/layout/AppShell";
import PageBoundary from "./components/PageBoundary";
import { Loading } from "./components/ui";
import { AuthProvider } from "./contexts/AuthContext";
import { PreferencesProvider } from "./contexts/PreferencesContext";
import { ThemeProvider } from "./contexts/ThemeContext";
import routes from "./routes";

// Addresses the home page had in earlier versions.
const HOME_ALIASES = ["/home", "/landing"];

function Pages() {
  const { pathname } = useLocation();

  useEffect(() => {
    const [{ route }] = matchRoutes(routes, pathname);
    document.title = `${route.title} | PlayAxis`;
  }, [pathname]);

  return (
    <PageBoundary key={pathname}>
      <Suspense fallback={<Loading text="Loading page" />}>
        <Routes>
          {routes.map(({ path, Page }) => (
            <Route key={path} path={path} element={<Page />} />
          ))}
          {HOME_ALIASES.map((path) => (
            <Route
              key={path}
              path={path}
              element={<Navigate to="/" replace />}
            />
          ))}
        </Routes>
      </Suspense>
    </PageBoundary>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <PreferencesProvider>
          <BrowserRouter>
            <AppShell>
              <Pages />
            </AppShell>
          </BrowserRouter>
        </PreferencesProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
