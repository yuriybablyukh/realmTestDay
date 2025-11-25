import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import MarkdownRenderer from '../components/MarkdownRenderer';

export default function HomePage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [content, setContent] = useState<string | null>(null);

  useEffect(() => {
    // Try to load index.md, otherwise show file list
    loadIndexOrRedirect();
  }, []);

  const loadIndexOrRedirect = async () => {
    try {
      // Try common index file names in root directory
      const indexFiles = ['index.md', 'readme.md', 'README.md'];
      
      for (const indexFile of indexFiles) {
        try {
          const response = await fetch(`/api/content/file/${indexFile}`);
          if (response.ok) {
            const data = await response.json();
            setContent(data.content);
            setLoading(false);
            return;
          }
        } catch {
          continue;
        }
      }
      
      // If no index found, try to find first file from structure or flat list
      try {
        // Try to get folder structure first
        const structureResponse = await fetch('/api/content/structure');
        if (structureResponse.ok) {
          const structure = await structureResponse.json();
          
          // Find first file in structure (breadth-first)
          const findFirstFile = (nodes: any[]): string | null => {
            for (const node of nodes) {
              if (node.type === 'file') {
                return node.path;
              }
              if (node.type === 'folder' && node.children) {
                const firstFile = findFirstFile(node.children);
                if (firstFile) return firstFile;
              }
            }
            return null;
          };
          
          const firstFile = findFirstFile(structure);
          if (firstFile) {
            navigate(`/page/${firstFile}`);
            return;
          }
        }
      } catch {
        // Fallback to flat list
      }
      
      // Fallback: If no index found, redirect to first available file
      const filesResponse = await fetch('/api/content/files');
      const files = await filesResponse.json();
      
      if (files.length > 0) {
        navigate(`/page/${files[0].relativePath}`);
      } else {
        setContent('# Welcome\n\nNo markdown files found in the specified directory.');
        setLoading(false);
      }
    } catch (error) {
      console.error('Failed to load home page:', error);
      setContent('# Error\n\nFailed to load content.');
      setLoading(false);
    }
  };

  if (loading) {
    return <div>Loading...</div>;
  }

  return <MarkdownRenderer content={content || ''} />;
}

