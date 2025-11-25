import { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Tree } from 'primereact/tree';
import { TreeNode } from 'primereact/treenode';
import './DocumentationTree.css';

export interface FolderNode {
  type: 'folder' | 'file';
  name: string;
  path: string;
  title?: string;
  indexPath?: string;
  children?: FolderNode[];
  lastModified?: string;
}

interface DocumentationTreeProps {
  folderStructure: FolderNode[];
}

export default function DocumentationTree({ folderStructure }: DocumentationTreeProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const [expandedKeys, setExpandedKeys] = useState<{ [key: string]: boolean }>({});
  const [selectedKeys, setSelectedKeys] = useState<{ [key: string]: boolean }>({});

  // Transform FolderNode structure to PrimeReact TreeNode format
  const transformToTreeNode = (node: FolderNode, parentKey: string = '', index: number = 0): TreeNode => {
    const key = parentKey ? `${parentKey}-${index}` : `${index}`;
    const isFile = node.type === 'file';
    const isFolder = node.type === 'folder';
    
    // For folders with index files, use the indexPath as the data path
    // For files, use their path
    const dataPath = isFolder && node.indexPath ? node.indexPath : node.path;
    
    const treeNode: TreeNode = {
      key,
      label: node.title || node.name,
      data: {
        path: dataPath,
        originalPath: node.path,
        type: node.type,
        indexPath: node.indexPath,
      },
      icon: isFile ? 'pi pi-file' : 'pi pi-folder',
    };

    // Add children if they exist
    if (node.children && node.children.length > 0) {
      treeNode.children = node.children.map((child, idx) => 
        transformToTreeNode(child, key, idx)
      );
    }

    return treeNode;
  };

  // Transform all folder structures to TreeNode array
  const treeNodes = useMemo(() => {
    return folderStructure.map((node, index) => transformToTreeNode(node, '', index));
  }, [folderStructure]);

  // Keep a ref to treeNodes to use in callbacks
  const treeNodesRef = useRef(treeNodes);
  useEffect(() => {
    treeNodesRef.current = treeNodes;
  }, [treeNodes]);

  // Find the key of the currently active path
  const findActiveKey = (nodes: TreeNode[], path: string): string | null => {
    for (const node of nodes) {
      // Check if this node's path matches
      if (node.data?.path === path || node.data?.originalPath === path) {
        return node.key as string;
      }
      
      // Check if folder's indexPath matches
      if (node.data?.indexPath === path) {
        return node.key as string;
      }
      
      // Recursively check children
      if (node.children) {
        const childKey = findActiveKey(node.children, path);
        if (childKey) return childKey;
      }
    }
    return null;
  };

  // Helper function to find node by key
  const findNodeByKey = (nodes: TreeNode[], targetKey: string): TreeNode | null => {
    for (const node of nodes) {
      if (node.key === targetKey) {
        return node;
      }
      if (node.children) {
        const found = findNodeByKey(node.children, targetKey);
        if (found) return found;
      }
    }
    return null;
  };

  // Helper function to get all parent keys
  const getParentKeys = (key: string): string[] => {
    const parts = key.split('-');
    const parents: string[] = [];
    for (let i = 1; i < parts.length; i++) {
      parents.push(parts.slice(0, i).join('-'));
    }
    return parents;
  };

  // Update selected key when location changes
  useEffect(() => {
    const currentPath = location.pathname.replace('/page/', '');
    console.log('[DocumentationTree] Location changed, current path:', currentPath);
    
    if (currentPath && treeNodes.length > 0) {
      const activeKey = findActiveKey(treeNodes, currentPath);
      console.log('[DocumentationTree] Active key found:', activeKey);
      
      if (activeKey) {
        setSelectedKeys({ [activeKey]: true });
        
        // Auto-expand parent nodes
        const parentKeys = getParentKeys(activeKey);
        setExpandedKeys(prev => {
          const newExpanded = { ...prev };
          parentKeys.forEach(parentKey => {
            newExpanded[parentKey] = true;
          });
          return newExpanded;
        });
      } else {
        // Clear selection if no match found
        setSelectedKeys({});
      }
    } else if (!currentPath) {
      // Clear selection on home page
      setSelectedKeys({});
    }
  }, [location.pathname, treeNodes]);

  // Expand first level by default
  useEffect(() => {
    if (treeNodes.length > 0 && Object.keys(expandedKeys).length === 0) {
      const firstLevelKeys: { [key: string]: boolean } = {};
      treeNodes.forEach((_, index) => {
        firstLevelKeys[`${index}`] = true;
      });
      setExpandedKeys(firstLevelKeys);
    }
  }, [treeNodes]);

  const onNodeSelect = (event: any) => {
    console.log('[DocumentationTree] Node selected:', event);
    
    // PrimeReact Tree provides the node in event.node
    const node = event.node as TreeNode;
    
    if (node && node.data?.path) {
      // Encode path segments for URL
      const pathSegments = node.data.path.split('/').map(seg => encodeURIComponent(seg));
      const route = `/page/${pathSegments.join('/')}`;
      console.log('[DocumentationTree] Navigating to:', route);
      navigate(route);
    }
  };

  const onSelectionChange = (event: any) => {
    // This handles the selectionKeys state update
    if (event.value) {
      setSelectedKeys(event.value);
    }
  };

  const onNodeToggle = (event: any) => {
    setExpandedKeys(event.value);
  };

  // Custom node template to show index indicator
  const nodeTemplate = (node: TreeNode) => {
    const isFolder = node.data?.type === 'folder';
    const hasIndex = !!node.data?.indexPath;
    
    return (
      <div className="documentation-tree-node">
        <span className="documentation-tree-label">{node.label}</span>
        {isFolder && hasIndex && (
          <span className="documentation-tree-index-indicator" title="Click to open index file">
            <i className="pi pi-file" />
          </span>
        )}
      </div>
    );
  };

  if (treeNodes.length === 0) {
    return <div className="documentation-tree-empty">No files found</div>;
  }

  return (
    <Tree
      value={treeNodes}
      expandedKeys={expandedKeys}
      onToggle={onNodeToggle}
      selectionMode="single"
      selectionKeys={selectedKeys}
      onSelectionChange={onSelectionChange}
      onSelect={onNodeSelect}
      nodeTemplate={nodeTemplate}
      className="documentation-tree"
    />
  );
}

