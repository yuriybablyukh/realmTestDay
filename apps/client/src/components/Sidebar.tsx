import { useEffect, useState } from 'react';
import './Sidebar.css';
import DocumentationTree, { FolderNode } from './DocumentationTree';

export default function Sidebar() {
  const [folderStructure, setFolderStructure] = useState<FolderNode[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchFolderStructure();
  }, []);

  const fetchFolderStructure = async () => {
    try {
      const response = await fetch('/api/content/structure');
      if (!response.ok) {
        throw new Error(`Failed to fetch folder structure: ${response.statusText}`);
      }
      const data = await response.json();
      setFolderStructure(data);
      setLoading(false);
    } catch (error) {
      console.error('Failed to fetch folder structure:', error);
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <aside className="sidebar">
        <div className="sidebar-header">
          <h2>Loading...</h2>
        </div>
      </aside>
    );
  }

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <h2>Documentation</h2>
      </div>
      <nav className="sidebar-nav">
        <DocumentationTree folderStructure={folderStructure} />
      </nav>
    </aside>
  );
}

