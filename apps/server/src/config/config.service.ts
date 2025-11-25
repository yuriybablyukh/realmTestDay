import { Injectable } from '@nestjs/common';
import * as path from 'path';
import { existsSync } from 'fs';

@Injectable()
export class ConfigService {
  private readonly markdownDir: string;

  constructor() {
    // Priority: CLI argument > Environment variable > Default
    const cliArgIndex = process.argv.findIndex(arg => arg === '--dir');
    const cliArg = cliArgIndex !== -1 && process.argv[cliArgIndex + 1]
      ? process.argv[cliArgIndex + 1]
      : null;

    let dir = cliArg || process.env.MARKDOWN_DIR;
    
    // If no directory specified, use default
    if (!dir) {
      // Try relative to server directory first (apps/server/testData)
      const serverTestData = path.resolve(__dirname, '..', 'testData');
      // Then try project root (testData)
      const rootTestData = path.resolve(process.cwd(), 'testData');
      
      // Check which testData directory exists
      if (existsSync(serverTestData)) {
        dir = serverTestData;
      } else if (existsSync(rootTestData)) {
        dir = rootTestData;
      } else {
        dir = './testData'; // Default fallback
      }
    }
    
    // Resolve to absolute path
    this.markdownDir = path.resolve(dir);
    
    // Verify directory exists and log
    if (!existsSync(this.markdownDir)) {
      console.warn(`[ConfigService] WARNING: Markdown directory does not exist: ${this.markdownDir}`);
    } else {
      console.log(`[ConfigService] Markdown directory: ${this.markdownDir}`);
    }
  }

  getMarkdownDirectory(): string {
    return this.markdownDir;
  }
}

