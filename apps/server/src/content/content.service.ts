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
    const markdownDir = this.getMarkdownDir();
    const files: FileInfo[] = [];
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

    const scanDirectory = async (dir: string, baseDir: string): Promise<void> => {
      try {
        const entries = await fs.readdir(dir, { withFileTypes: true });

        for (const entry of entries) {
          const fullPath = path.join(dir, entry.name);

          if (entry.isDirectory()) {
            await scanDirectory(fullPath, baseDir);
          } else if (
            entry.isFile() &&
            (entry.name.endsWith('.md') || entry.name.endsWith('.markdown'))
          ) {
            try {
              const relativePath = path
                .relative(baseDir, fullPath)
                .replace(/\\/g, '/');
              
              const stats = await fs.stat(fullPath);
              const parsed = await markdocService.parseMarkdown(fullPath);

              files.push({
                path: fullPath,
                relativePath,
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
    };

    await scanDirectory(markdownDir, markdownDir);
    console.log(`[ContentService] Found ${files.length} markdown files in ${markdownDir}`);
    return files.sort((a, b) => a.relativePath.localeCompare(b.relativePath));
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

