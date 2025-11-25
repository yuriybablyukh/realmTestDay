import { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import './FolderTree.css';

export interface FolderNode {
  type: 'folder' | 'file';
  name: string;
  path: string;
  title?: string;
  indexPath?: string; // Path to index.md file in folder
  children?: FolderNode[];
  lastModified?: string;
}

interface FolderTreeProps {
  node: FolderNode;
  level?: number;
}

export default function FolderTree({ node, level = 0 }: FolderTreeProps) {
  const location = useLocation();
  const navigate = useNavigate();
  
  const getRouteFromPath = (relativePath: string): string => {
    return `/page/${relativePath}`;
  };

  const isActive = (relativePath: string): boolean => {
    const route = getRouteFromPath(relativePath);
    return location.pathname === route;
  };

  // Check if folder should be marked as active (when its index file is active)
  const isFolderActive = (folder: FolderNode): boolean => {
    if (folder.indexPath) {
      return isActive(folder.indexPath);
    }
    return false;
  };

  // Check if this folder or any of its children contains the active path
  const containsActivePath = (folder: FolderNode): boolean => {
    if (folder.type === 'file') {
      return isActive(folder.path);
    }
    
    if (folder.children) {
      return folder.children.some(child => {
        if (child.type === 'file') {
          return isActive(child.path);
        }
        // Check if the current path starts with this folder's path
        const currentPath = location.pathname.replace('/page/', '');
        if (currentPath.startsWith(child.path)) {
          return true;
        }
        return containsActivePath(child);
      });
    }
    
    return false;
  };

  // Expand if: first level OR contains the active path
  const shouldExpand = level < 1 || (node.type === 'folder' && containsActivePath(node));
  const [isExpanded, setIsExpanded] = useState(shouldExpand);

  // Auto-expand when the active path changes
  useEffect(() => {
    if (node.type === 'folder') {
      const shouldBeExpanded = level < 1 || containsActivePath(node);
      if (shouldBeExpanded) {
        setIsExpanded(true);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname]);

  const toggleExpand = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsExpanded(!isExpanded);
  };

  if (node.type === 'file') {
    const route = getRouteFromPath(node.path);
    return (
      <div className="folder-tree-item" style={{ paddingLeft: `${level * 16}px` }}>
        <Link
          to={route}
          className={`folder-tree-link ${isActive(node.path) ? 'active' : ''}`}
        >
          <span className="folder-tree-icon">📄</span>
          <span className="folder-tree-label">{node.title || node.name}</span>
        </Link>
      </div>
    );
  }

  // Folder
  const hasChildren = node.children && node.children.length > 0;
  const hasIndex = !!node.indexPath;

  const handleFolderClick = (e: React.MouseEvent) => {
    // If clicking on the toggle button, don't navigate
    if ((e.target as HTMLElement).closest('.folder-tree-toggle')) {
      return;
    }
    
    // If folder has an index file, navigate to it
    if (hasIndex && node.indexPath) {
      e.preventDefault();
      const route = getRouteFromPath(node.indexPath);
      navigate(route);
    }
  };

  return (
    <div className="folder-tree-item folder-tree-folder" style={{ paddingLeft: `${level * 16}px` }}>
      <div 
        className={`folder-tree-header ${hasIndex ? 'folder-tree-clickable' : ''} ${isFolderActive(node) ? 'folder-tree-active' : ''}`}
        onClick={handleFolderClick}
      >
        {hasChildren ? (
          <button
            className="folder-tree-toggle"
            onClick={toggleExpand}
            aria-label={isExpanded ? 'Collapse folder' : 'Expand folder'}
          >
            <span className={`folder-tree-arrow ${isExpanded ? 'expanded' : ''}`}>
              ▶
            </span>
          </button>
        ) : (
          <span className="folder-tree-toggle-placeholder"></span>
        )}
        <span className="folder-tree-icon">📁</span>
        <span className="folder-tree-label folder-tree-folder-label">{node.name}</span>
        {hasIndex && <span className="folder-tree-index-indicator" title="Click to open index file">📄</span>}
      </div>
      
      {hasChildren && isExpanded && (
        <div className="folder-tree-children">
          {node.children!.map((child) => (
            <FolderTree key={child.path} node={child} level={level + 1} />
          ))}
        </div>
      )}
    </div>
  );
}

