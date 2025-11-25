import { Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import HomePage from './pages/HomePage';
import MarkdownPage from './pages/MarkdownPage';
import { useWebSocket } from './hooks/useWebSocket';

function App() {
  useWebSocket();

  return (
    <Layout>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/page/*" element={<MarkdownPage />} />
      </Routes>
    </Layout>
  );
}

export default App;

