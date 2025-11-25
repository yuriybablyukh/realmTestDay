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
    private readonly markdocService: MarkdocService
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

    // 1. Validate Root Directory
    try {
      const dirStats = await fs.stat(markdownDir);
      if (!dirStats.isDirectory()) {
        throw new Error(`Path exists but is not a directory: ${markdownDir}`);
      }
    } catch (error) {
      console.error(`[ContentService] Error accessing markdown directory: ${markdownDir}`, error);
      throw new Error(
        `Cannot access markdown directory: ${markdownDir}. Make sure the directory exists.`
      );
    }

    // 2. Start building the tree
    return this.generateTree(markdownDir, markdownDir);
  }

  /**
   * Recursively builds the directory tree
   */
  private async generateTree(currentDir: string, rootDir: string): Promise<FolderNode[]> {
    try {
      const entries = await fs.readdir(currentDir, { withFileTypes: true });

      // Process all entries in parallel for performance
      const nodes = await Promise.all(
        entries.map(async (entry) => {
          const fullPath = path.join(currentDir, entry.name);
          const relativePath = path.relative(rootDir, fullPath).replace(/\\/g, '/');

          if (entry.isDirectory()) {
            return this.processDirectory(entry, fullPath, rootDir, relativePath);
          } else if (entry.isFile() && this.isMarkdown(entry.name)) {
            return this.processFile(entry, fullPath, relativePath);
          }
          return null;
        })
      );

      // Filter out nulls (non-md files) and empty folders, then sort
      const validNodes = nodes.filter((node): node is FolderNode => node !== null);
      return this.sortNodes(validNodes);
    } catch (error) {
      console.error(`[ContentService] Error reading directory ${currentDir}:`, error);
      return [];
    }
  }

  /**
   * Handles File Logic: Parsing and Stats
   */
  private async processFile(
    entry: any,
    fullPath: string,
    relativePath: string
  ): Promise<FolderNode | null> {
    try {
      const [stats, parsed] = await Promise.all([
        fs.stat(fullPath),
        this.markdocService.parseMarkdown(fullPath),
      ]);

      return {
        type: 'file',
        name: entry.name,
        path: relativePath,
        title: parsed.title, // Assuming parseMarkdown returns an object with title
        lastModified: stats.mtime,
      };
    } catch (error) {
      console.error(`[ContentService] Error processing file ${fullPath}:`, error);
      return null;
    }
  }

  /**
   * Handles Directory Logic: Recursion and Index detection
   */
  private async processDirectory(
    entry: any,
    fullPath: string,
    rootDir: string,
    relativePath: string
  ): Promise<FolderNode | null> {
    const children = await this.generateTree(fullPath, rootDir);

    // If folder is empty or contains no valid markdown children, exclude it
    if (children.length === 0) {
      return null;
    }

    // Check for index/readme file within children
    const indexFile = children.find(
      (child) =>
        child.type === 'file' &&
        (child.name.toLowerCase() === 'index.md' || child.name.toLowerCase() === 'readme.md')
    );

    //exclude the index file from children
    const filteredChildren = indexFile 
      ? children.filter((child) => child !== indexFile) 
      : children;

    return {
      type: 'folder',
      name: indexFile && indexFile.title ? indexFile.title : entry.name,
      path: relativePath,
      indexPath: indexFile ? indexFile.path : undefined,
      children: filteredChildren,
    };
  }

  /**
   * Sorting Logic: Files first, then Folders, then Alphabetical
   */
  private sortNodes(nodes: FolderNode[]): FolderNode[] {
    return nodes.sort((a, b) => {
      // Priority 1: Files come before Folders
      if (a.type === 'file' && b.type === 'folder') return -1;
      if (a.type === 'folder' && b.type === 'file') return 1;

      // Priority 2: Alphabetical name
      return a.name.localeCompare(b.name);
    });
  }

  /**
   * Helper to check file extensions
   */
  private isMarkdown(filename: string): boolean {
    return filename.endsWith('.md') || filename.endsWith('.markdown');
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
        console.error(
          `[ContentService] Path traversal attempt detected: ${relativePath} -> ${resolvedPath}`
        );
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
