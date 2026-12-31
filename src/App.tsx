import { Navigate, Routes, Route } from "react-router-dom";
import { Layout } from "@/components/layout/Layout";
import { SearchPage } from "@/pages/SearchPage";
import { CallDetailPage } from "@/pages/CallDetailPage";
import { SqlPage } from "@/pages/SqlPage";
import { SettingsPage } from "@/pages/SettingsPage";
import { SeatMapPage } from "@/pages/SeatMapPage";
import { AnomaliesPage } from "@/pages/AnomaliesPage";

function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<SearchPage />} />
        <Route path="/call/:callId" element={<CallDetailPage />} />
        <Route path="/sql" element={<SqlPage />} />
        <Route path="/seat-map" element={<SeatMapPage />} />
        <Route path="/anomalies" element={<AnomaliesPage />} />
        {/* old addresses, kept for bookmarks */}
        <Route
          path="/alerts"
          element={<Navigate to="/anomalies?tab=setup" replace />}
        />
        <Route path="/routes" element={<Navigate to="/anomalies" replace />} />
        <Route path="/settings" element={<SettingsPage />} />
      </Routes>
    </Layout>
  );
}

export default App;
