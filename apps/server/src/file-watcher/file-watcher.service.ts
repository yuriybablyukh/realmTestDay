import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import * as chokidar from 'chokidar';
import { EventEmitter } from 'events';
import { ConfigService } from '../config/config.service';
import * as path from 'path';

export interface FileChangeEvent {
  filePath: string;
  eventType: 'add' | 'change' | 'unlink';
}

@Injectable()
export class FileWatcherService extends EventEmitter implements OnModuleInit, OnModuleDestroy {
  private watcher: chokidar.FSWatcher | null = null;
  private readonly markdownDir: string;

  constructor(private readonly configService: ConfigService) {
    super();
    this.markdownDir = this.configService.getMarkdownDirectory();
  }

  async onModuleInit() {
    await this.startWatching();
  }

  async onModuleDestroy() {
    await this.stopWatching();
  }

  private async startWatching() {
    // Watch for .md and .markdown files
    const watchPath = path.join(this.markdownDir, '**/*.{md,markdown}');
    
    this.watcher = chokidar.watch(watchPath, {
      ignored: /(^|[\/\\])\../, // ignore dotfiles
      persistent: true,
      ignoreInitial: true, // Don't emit events for existing files
    });

    this.watcher
      .on('add', (filePath) => {
        console.log(`File added: ${filePath}`);
        this.emit('fileChange', {
          filePath,
          eventType: 'add',
        } as FileChangeEvent);
      })
      .on('change', (filePath) => {
        console.log(`File changed: ${filePath}`);
        this.emit('fileChange', {
          filePath,
          eventType: 'change',
        } as FileChangeEvent);
      })
      .on('unlink', (filePath) => {
        console.log(`File removed: ${filePath}`);
        this.emit('fileChange', {
          filePath,
          eventType: 'unlink',
        } as FileChangeEvent);
      })
      .on('error', (error) => {
        console.error('File watcher error:', error);
      });

    console.log(`Watching for markdown files in: ${this.markdownDir}`);
  }

  private async stopWatching() {
    if (this.watcher) {
      await this.watcher.close();
      this.watcher = null;
    }
  }

  getWatchedDirectory(): string {
    return this.markdownDir;
  }
}

