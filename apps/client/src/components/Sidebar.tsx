import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import './Sidebar.css';

interface FileInfo {
  path: string;
  relativePath: string;
  title: string;
  lastModified: string;
}

export default function Sidebar() {
  const [files, setFiles] = useState<FileInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const location = useLocation();

  useEffect(() => {
    fetchFiles();
  }, []);

  const fetchFiles = async () => {
    try {
      const response = await fetch('/api/content/files');
      const data = await response.json();
      setFiles(data);
      setLoading(false);
    } catch (error) {
      console.error('Failed to fetch files:', error);
      setLoading(false);
    }
  };

  const getRouteFromPath = (relativePath: string): string => {
    return `/page/${relativePath}`;
  };

  const isActive = (relativePath: string): boolean => {
    const route = getRouteFromPath(relativePath);
    return location.pathname === route || 
           (location.pathname === '/' && relativePath.endsWith('index.md'));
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
        {files.map((file) => (
          <Link
            key={file.relativePath}
            to={getRouteFromPath(file.relativePath)}
            className={`sidebar-link ${isActive(file.relativePath) ? 'active' : ''}`}
          >
            {file.title}
          </Link>
        ))}
      </nav>
    </aside>
  );
}

