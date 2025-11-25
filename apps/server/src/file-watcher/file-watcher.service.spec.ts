import { Test, TestingModule } from '@nestjs/testing';
import { FileWatcherService, FileChangeEvent } from './file-watcher.service';
import { ConfigService } from '../config/config.service';
import * as chokidar from 'chokidar';
import * as path from 'path';

// 1. Mock Chokidar
// We mock the 'watch' function and ensure the returned object allows chaining (.on)
const mockWatcher = {
  on: jest.fn().mockReturnThis(),
  close: jest.fn().mockResolvedValue(undefined),
};

jest.mock('chokidar', () => ({
  watch: jest.fn(() => mockWatcher),
}));

describe('FileWatcherService', () => {
  let service: FileWatcherService;
  let configService: ConfigService;

  // Mock ConfigService values
  const mockMarkdownDir = '/mock/path/to/markdown';

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        FileWatcherService,
        {
          provide: ConfigService,
          useValue: {
            getMarkdownDirectory: jest.fn().mockReturnValue(mockMarkdownDir),
          },
        },
      ],
    }).compile();

    service = module.get<FileWatcherService>(FileWatcherService);
    configService = module.get<ConfigService>(ConfigService);

    // Reset mocks before each test to ensure clean state
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('Initialization (onModuleInit)', () => {
    it('should initialize the watcher with correct path and options', async () => {
      await service.onModuleInit();

      const expectedWatchPath = path.join(mockMarkdownDir, '**/*.{md,markdown}');

      // REMOVED: expect(configService.getMarkdownDirectory).toHaveBeenCalled();
      // REASON: This is called in the constructor, not onModuleInit.
      // The assertion below effectively tests that the config was loaded correctly
      // because expectedWatchPath relies on mockMarkdownDir.

      expect(chokidar.watch).toHaveBeenCalledWith(expectedWatchPath, {
        ignored: /(^|[\/\\])\../,
        persistent: true,
        ignoreInitial: true,
      });
    });

    it('should register event listeners for add, change, unlink, and error', async () => {
      await service.onModuleInit();

      expect(mockWatcher.on).toHaveBeenCalledTimes(4);
      expect(mockWatcher.on).toHaveBeenCalledWith('add', expect.any(Function));
      expect(mockWatcher.on).toHaveBeenCalledWith('change', expect.any(Function));
      expect(mockWatcher.on).toHaveBeenCalledWith('unlink', expect.any(Function));
      expect(mockWatcher.on).toHaveBeenCalledWith('error', expect.any(Function));
    });
  });

  describe('Event Handling', () => {
    // Helper to extract the callback function passed to mockWatcher.on
    const getCallbackForEvent = (eventName: string) => {
      const call = mockWatcher.on.mock.calls.find((c) => c[0] === eventName);
      return call ? call[1] : undefined;
    };

    beforeEach(async () => {
      // We must init to set up listeners
      await service.onModuleInit();
    });

    it('should emit "fileChange" event with type "add" when chokidar detects a new file', (done) => {
      const testFilePath = '/mock/path/to/markdown/new-post.md';
      const addCallback = getCallbackForEvent('add');

      expect(addCallback).toBeDefined();

      // Listen for the service's emission
      service.on('fileChange', (event: FileChangeEvent) => {
        try {
          expect(event).toEqual({
            filePath: testFilePath,
            eventType: 'add',
          });
          done();
        } catch (error) {
          done(error);
        }
      });

      // Manually trigger the chokidar callback
      addCallback(testFilePath);
    });

    it('should emit "fileChange" event with type "change" when chokidar detects a modification', (done) => {
      const testFilePath = '/mock/path/to/markdown/edit-post.md';
      const changeCallback = getCallbackForEvent('change');

      service.on('fileChange', (event: FileChangeEvent) => {
        try {
          expect(event).toEqual({
            filePath: testFilePath,
            eventType: 'change',
          });
          done();
        } catch (error) {
          done(error);
        }
      });

      changeCallback(testFilePath);
    });

    it('should emit "fileChange" event with type "unlink" when chokidar detects a deletion', (done) => {
      const testFilePath = '/mock/path/to/markdown/delete-post.md';
      const unlinkCallback = getCallbackForEvent('unlink');

      service.on('fileChange', (event: FileChangeEvent) => {
        try {
          expect(event).toEqual({
            filePath: testFilePath,
            eventType: 'unlink',
          });
          done();
        } catch (error) {
          done(error);
        }
      });

      unlinkCallback(testFilePath);
    });

    it('should log error when chokidar emits an error', () => {
      const errorCallback = getCallbackForEvent('error');
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation();
      const testError = new Error('Watcher failure');

      errorCallback(testError);

      expect(consoleSpy).toHaveBeenCalledWith('File watcher error:', testError);
      consoleSpy.mockRestore();
    });
  });

  describe('Teardown (onModuleDestroy)', () => {
    it('should close the watcher if it exists', async () => {
      // First, init to create the watcher
      await service.onModuleInit();

      // Then destroy
      await service.onModuleDestroy();

      expect(mockWatcher.close).toHaveBeenCalled();
    });

    it('should not throw if watcher is null (startWatching not called)', async () => {
      // Note: We did NOT call onModuleInit here
      await expect(service.onModuleDestroy()).resolves.not.toThrow();
      expect(mockWatcher.close).not.toHaveBeenCalled();
    });
  });

  describe('getWatchedDirectory', () => {
    it('should return the configured markdown directory', () => {
      const dir = service.getWatchedDirectory();
      expect(dir).toBe(mockMarkdownDir);
    });
  });
});
