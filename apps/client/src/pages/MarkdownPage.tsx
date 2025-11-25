import { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import MarkdownRenderer from '../components/MarkdownRenderer';
import { Button } from 'primereact/button';

interface ParsedMarkdown {
  content: string;
  title: string;
  frontmatter?: Record<string, any>;
}

export default function MarkdownPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [markdown, setMarkdown] = useState<ParsedMarkdown | null>(null);

  // Extract path from URL - /page/index.md -> index.md
  const getPathFromLocation = (): string | null => {
    const pathname = location.pathname;
    console.log('[MarkdownPage] Full pathname:', pathname);

    if (pathname.startsWith('/page/')) {
      const path = pathname.substring('/page/'.length);
      console.log('[MarkdownPage] Extracted path:', path);
      return path || null;
    }

    return null;
  };

  const filePath = getPathFromLocation();

  // Debug logging
  useEffect(() => {
    console.log('[MarkdownPage] Component mounted/updated');
    console.log('[MarkdownPage] Location:', location);
    console.log('[MarkdownPage] File path:', filePath);
    console.log('[MarkdownPage] Current URL:', window.location.href);
  }, [location, filePath]);

  useEffect(() => {
    console.log('[MarkdownPage] useEffect triggered, filePath:', filePath);
    if (filePath) {
      console.log('[MarkdownPage] Calling loadMarkdown with path:', filePath);
      loadMarkdown(filePath);
    } else {
      console.warn('[MarkdownPage] No file path found in URL!');
      setLoading(false);
      setError('No file path specified in URL');
    }
  }, [filePath]); // eslint-disable-line react-hooks/exhaustive-deps

  const loadMarkdown = async (filePath: string) => {
    try {
      setLoading(true);
      setError(null);

      // Encode the path properly for URL - split by '/' and encode each segment

      const updatedPath = filePath.endsWith('.md') ? filePath : `${filePath}.md`;

      const encodedPath = updatedPath
        .split('/')
        .map((segment) => encodeURIComponent(segment))
        .join('/');
      console.log(`[MarkdownPage] Loading file: ${filePath} (encoded: ${encodedPath})`);

      const response = await fetch(`/api/content/file/${encodedPath}`);

      if (!response.ok) {
        const errorText = await response.text();
        console.error(`[MarkdownPage] API error: ${response.status} - ${errorText}`);

        if (response.status === 404) {
          setError(`File not found: ${filePath}`);
        } else {
          setError(`Failed to load file: ${response.statusText}`);
        }
        setLoading(false);
        return;
      }

      const data = await response.json();
      console.log(`[MarkdownPage] Successfully loaded file: ${filePath}`, data);
      setMarkdown(data);
      document.title = data.title || 'Markdoc Site';
      setLoading(false);
    } catch (err) {
      console.error('[MarkdownPage] Error loading markdown:', err);
      setError(`Failed to load content: ${err instanceof Error ? err.message : 'Unknown error'}`);
      setLoading(false);
    }
  };

  if (loading) {
    return <div>Loading...</div>;
  }

  if (error) {
    return (
      <div>
        <h1>Error</h1>
        <p>{error}</p>
        <Button severity="secondary" className="p-2" onClick={() => navigate('/')}>
          Go Home
        </Button>
      </div>
    );
  }

  if (!markdown) {
    return <div>No content available</div>;
  }

  return <MarkdownRenderer content={markdown.content} />;
}
