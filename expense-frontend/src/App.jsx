import { Auth } from "./auth/Auth";
import { AppProvider, useApp } from "./context/AppContext";
import { Dashboard } from "./expenses/Dashboard";
import { PaymentStatus } from "./expenses/components/PaymentStatus";

function AppContent() {
  const { isAuthenticated } = useApp();

  return (
    <>
      {isAuthenticated ? <Dashboard /> : <Auth />}
      <PaymentStatus />
    </>
  );
}

function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
}

export default App;
