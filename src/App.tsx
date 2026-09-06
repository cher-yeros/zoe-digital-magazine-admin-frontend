import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Provider } from "react-redux";
import { PersistGate } from "redux-persist/integration/react";
import { ThemeProvider } from "./theme/ThemeProvider";
import Router from "./routes/Router";
import { store, persistor } from "./redux/store";
import { initializeAuth } from "./redux/slices/authSlice";
import Skeleton from "./components/ui/skeleton";

function App() {
  return (
    <Provider store={store}>
      <PersistGate
        loading={
          <div className="flex min-h-screen items-center justify-center bg-background p-6">
            <div className="w-full max-w-sm space-y-3">
              <Skeleton className="mx-auto h-8 w-40" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-3/4" />
            </div>
          </div>
        }
        persistor={persistor}
        onBeforeLift={() => {
          // Initialize auth state from localStorage when app starts
          store.dispatch(initializeAuth());
        }}
      >
        <ThemeProvider>
          <BrowserRouter>
            <Routes>
              {Router.map((route, index) => (
                <Route key={index} path={route.path} element={route.element}>
                  {route.children?.map((child, childIndex) => (
                    <Route
                      key={childIndex}
                      path={child.path}
                      element={child.element}
                    />
                  ))}
                </Route>
              ))}
            </Routes>
          </BrowserRouter>
        </ThemeProvider>
      </PersistGate>
    </Provider>
  );
}

export default App;
