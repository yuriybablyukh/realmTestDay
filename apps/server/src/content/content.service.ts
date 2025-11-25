import { Injectable } from '@nestjs/common';
import { ConfigService } from '../config/config.service';
import { MarkdocService, ParsedMarkdown } from '../markdoc/markdoc.service';
import * as fs from 'fs/promises';
import * as path from 'path';

export interface FileInfo {
  path: string;
  relativePath: string;
  title: string;
  lastModified: Date;
}

export interface FolderNode {
  type: 'folder' | 'file';
  name: string;
  path: string; // Full relative path
  title?: string; // Only for files
  indexPath?: string; // Only for folders - path to index.md file if exists
  children?: FolderNode[]; // Only for folders
  lastModified?: Date;
}

@Injectable()
export class ContentService {
  constructor(
    private readonly configService: ConfigService,
    private readonly markdocService: MarkdocService,
  ) {}

  private getMarkdownDir(): string {
    return this.configService.getMarkdownDirectory();
  }

  async getAllFiles(): Promise<FileInfo[]> {
    const tree = await this.getFolderStructure();
    const files: FileInfo[] = [];

    const flattenTree = (nodes: FolderNode[], currentPath: string = ''): void => {
      for (const node of nodes) {
        if (node.type === 'file') {
          files.push({
            path: node.path,
            relativePath: node.path,
            title: node.title || node.name,
            lastModified: node.lastModified || new Date(),
          });
        } else if (node.children) {
          flattenTree(node.children, node.path);
        }
      }
    };

    flattenTree(tree);
    return files.sort((a, b) => a.relativePath.localeCompare(b.relativePath));
  }

  async getFolderStructure(): Promise<FolderNode[]> {
    const markdownDir = this.getMarkdownDir();
    const markdocService = this.markdocService; // Capture service reference

    // Check if directory exists
    try {
      const dirStats = await fs.stat(markdownDir);
      if (!dirStats.isDirectory()) {
        throw new Error(`Path exists but is not a directory: ${markdownDir}`);
      }
    } catch (error) {
      console.error(`[ContentService] Error accessing markdown directory: ${markdownDir}`, error);
      throw new Error(`Cannot access markdown directory: ${markdownDir}. Make sure the directory exists.`);
    }

    const buildTree = async (dir: string, baseDir: string): Promise<FolderNode[]> => {
      const nodes: FolderNode[] = [];
      
      try {
        const entries = await fs.readdir(dir, { withFileTypes: true });

        // Sort entries: directories first, then files
        const sortedEntries = entries.sort((a, b) => {
          if (a.isDirectory() && b.isFile()) return -1;
          if (a.isFile() && b.isDirectory()) return 1;
          return a.name.localeCompare(b.name);
        });

        for (const entry of sortedEntries) {
          const fullPath = path.join(dir, entry.name);
          const relativePath = path.relative(baseDir, fullPath).replace(/\\/g, '/');

          if (entry.isDirectory()) {
            // Recursively build folder structure
            const children = await buildTree(fullPath, baseDir);
            
            if (children.length > 0) {
              // Check if this folder has an index file
              const indexFile = children.find(
                child => child.type === 'file' && 
                (child.name.toLowerCase() === 'index.md' || 
                 child.name.toLowerCase() === 'readme.md')
              );
              
              // Only include folders that contain markdown files
              nodes.push({
                type: 'folder',
                name: entry.name,
                path: relativePath,
                indexPath: indexFile ? indexFile.path : undefined,
                children,
              });
            }
          } else if (
            entry.isFile() &&
            (entry.name.endsWith('.md') || entry.name.endsWith('.markdown'))
          ) {
            try {
              const stats = await fs.stat(fullPath);
              const parsed = await markdocService.parseMarkdown(fullPath);

              nodes.push({
                type: 'file',
                name: entry.name,
                path: relativePath,
                title: parsed.title,
                lastModified: stats.mtime,
              });
            } catch (error) {
              console.error(`[ContentService] Error processing file ${fullPath}:`, error);
            }
          }
        }
      } catch (error) {
        console.error(`[ContentService] Error reading directory ${dir}:`, error);
      }

      return nodes;
    };

    const tree = await buildTree(markdownDir, markdownDir);
    console.log(`[ContentService] Built folder structure with ${tree.length} top-level items`);
    return tree;
  }

  async getFileContent(relativePath: string): Promise<ParsedMarkdown | null> {
    try {
      const markdownDir = this.getMarkdownDir();
      console.log(`[ContentService] Getting file content for: ${relativePath}`);
      console.log(`[ContentService] Markdown directory: ${markdownDir}`);
      
      // Normalize the relative path (handle forward/backward slashes)
      const normalizedRelativePath = relativePath.replace(/\\/g, '/');
      
      // Build full path using path.join for cross-platform compatibility
      const fullPath = path.join(markdownDir, normalizedRelativePath);
      
      // Resolve to absolute path and normalize
      const resolvedPath = path.resolve(fullPath);
      const normalizedMarkdownDir = path.resolve(markdownDir);
      
      console.log(`[ContentService] Resolved path: ${resolvedPath}`);
      console.log(`[ContentService] Normalized markdown dir: ${normalizedMarkdownDir}`);
      
      // Security check: ensure the resolved path is within the markdown directory
      if (!resolvedPath.startsWith(normalizedMarkdownDir)) {
        console.error(`[ContentService] Path traversal attempt detected: ${relativePath} -> ${resolvedPath}`);
        throw new Error('Invalid path: path traversal detected');
      }

      // Check if file exists
      try {
        const stats = await fs.stat(resolvedPath);
        if (!stats.isFile()) {
          console.error(`[ContentService] Path is not a file: ${resolvedPath}`);
          return null;
        }
      } catch (statError) {
        console.error(`[ContentService] File does not exist: ${resolvedPath}`, statError);
        return null;
      }

      const parsed = await this.markdocService.parseMarkdown(resolvedPath);
      console.log(`[ContentService] Successfully parsed file: ${relativePath}`);
      
      return parsed;
    } catch (error) {
      console.error(`[ContentService] Error reading file ${relativePath}:`, error);
      return null;
    }
  }

  async fileExists(relativePath: string): Promise<boolean> {
    try {
      const markdownDir = this.getMarkdownDir();
      const fullPath = path.resolve(markdownDir, relativePath);

      if (!fullPath.startsWith(path.resolve(markdownDir))) {
        return false;
      }

      const stats = await fs.stat(fullPath);
      return stats.isFile();
    } catch {
      return false;
    }
  }
}

