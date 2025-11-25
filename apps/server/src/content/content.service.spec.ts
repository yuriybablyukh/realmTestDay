import { Test, TestingModule } from '@nestjs/testing';
import { ContentService, FileInfo, FolderNode } from './content.service';
import { ConfigService } from '../config/config.service';
import { MarkdocService } from '../markdoc/markdoc.service';
import * as fs from 'fs/promises';
import * as path from 'path';

jest.mock('fs/promises');

const createDirent = (name: string, isDir: boolean, isFile: boolean) => ({
  name,
  isDirectory: () => isDir,
  isFile: () => isFile,
});

describe('ContentService', () => {
  let service: ContentService;
  let configService: ConfigService;
  let markdocService: MarkdocService;

  // Mock constants
  const MOCK_ROOT_DIR = '/mock/root/content';

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ContentService,
        {
          provide: ConfigService,
          useValue: {
            getMarkdownDirectory: jest.fn().mockReturnValue(MOCK_ROOT_DIR),
          },
        },
        {
          provide: MarkdocService,
          useValue: {
            parseMarkdown: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<ContentService>(ContentService);
    configService = module.get<ConfigService>(ConfigService);
    markdocService = module.get<MarkdocService>(MarkdocService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('getFolderStructure', () => {
    it('should throw error if root directory does not exist', async () => {
      (fs.stat as jest.Mock).mockRejectedValue(new Error('ENOENT'));

      await expect(service.getFolderStructure()).rejects.toThrow(
        `Cannot access markdown directory: ${MOCK_ROOT_DIR}`
      );
    });

    it('should throw error if root path is not a directory', async () => {
      (fs.stat as jest.Mock).mockResolvedValue({
        isDirectory: () => false,
      });

      await expect(service.getFolderStructure()).rejects.toThrow(
        'Cannot access markdown directory: /mock/root/content. Make sure the directory exists.'
      );
    });

    it('should generate a tree structure sorting files before folders', async () => {
      (fs.stat as jest.Mock).mockImplementation((filePath) => {
        return Promise.resolve({
          isDirectory: () => true,
          isFile: () => true,
          mtime: new Date('2023-01-01'),
        });
      });

      (fs.readdir as jest.Mock).mockImplementation(async (dirPath) => {
        if (dirPath === MOCK_ROOT_DIR) {
          return [
            createDirent('folder-a', true, false),
            createDirent('file-b.md', false, true),
            createDirent('file-a.md', false, true),
            createDirent('ignore.txt', false, true),
          ];
        }
        if (dirPath === path.join(MOCK_ROOT_DIR, 'folder-a')) {
          return [createDirent('nested.md', false, true)];
        }
        return [];
      });

      (markdocService.parseMarkdown as jest.Mock).mockImplementation(async (filePath) => ({
        title: `Title for ${path.basename(filePath)}`,
      }));

      const result = await service.getFolderStructure();

      expect(result).toHaveLength(3);

      expect(result[0].name).toBe('file-a.md');
      expect(result[0].type).toBe('file');

      expect(result[1].name).toBe('file-b.md');
      expect(result[1].type).toBe('file');

      expect(result[2].name).toBe('folder-a');
      expect(result[2].type).toBe('folder');

      expect(result[2].children).toBeDefined();
      expect(result[2].children![0].name).toBe('nested.md');
    });

    it('should ignore empty folders', async () => {
      (fs.stat as jest.Mock).mockResolvedValue({ isDirectory: () => true, mtime: new Date() });

      (fs.readdir as jest.Mock).mockImplementation(async (dirPath) => {
        if (dirPath === MOCK_ROOT_DIR) {
          return [createDirent('empty-folder', true, false)];
        }
        return [];
      });

      const result = await service.getFolderStructure();
      expect(result).toHaveLength(0);
    });

    it('should identify index.md as indexPath in folder and assign a proper name', async () => {
      (fs.stat as jest.Mock).mockResolvedValue({
        isDirectory: () => true,
        isFile: () => true,
        mtime: new Date(),
      });
      (markdocService.parseMarkdown as jest.Mock).mockResolvedValue({ title: 'Index' });

      (fs.readdir as jest.Mock).mockImplementation(async (dirPath) => {
        if (dirPath === MOCK_ROOT_DIR) {
          return [createDirent('docs', true, false)];
        }
        if (dirPath.includes('docs')) {
          return [createDirent('index.md', false, true)];
        }
        return [];
      });

      const result = await service.getFolderStructure();

      expect(result[0].name).toBe('Index');
      expect(result[0].indexPath).toContain('index.md');
    });
  });

  describe('getAllFiles', () => {
    it('should flatten the folder structure', async () => {
      const mockTree: FolderNode[] = [
        {
          type: 'folder',
          name: 'guides',
          path: 'guides',
          children: [
            {
              type: 'file',
              name: 'intro.md',
              path: 'guides/intro.md',
              title: 'Intro',
              lastModified: new Date(),
            },
          ],
        },
        { type: 'file', name: 'root.md', path: 'root.md', title: 'Root', lastModified: new Date() },
      ];

      jest.spyOn(service, 'getFolderStructure').mockResolvedValue(mockTree);

      const result = await service.getAllFiles();

      expect(result).toHaveLength(2);
      expect(result.map((f) => f.relativePath)).toEqual(['guides/intro.md', 'root.md']);
    });
  });

  describe('getFileContent', () => {
    it('should return parsed content for valid file', async () => {
      const mockRelativePath = 'guides/hello.md';
      const mockParsed = { title: 'Hello', content: '...' };

      (fs.stat as jest.Mock).mockResolvedValue({ isFile: () => true });

      // Mock Parse
      (markdocService.parseMarkdown as jest.Mock).mockResolvedValue(mockParsed);

      const result = await service.getFileContent(mockRelativePath);

      expect(fs.stat).toHaveBeenCalledWith(path.resolve(MOCK_ROOT_DIR, mockRelativePath));
      expect(markdocService.parseMarkdown).toHaveBeenCalledWith(
        path.resolve(MOCK_ROOT_DIR, mockRelativePath)
      );
      expect(result).toEqual(mockParsed);
    });

    it('should return null if file does not exist', async () => {
      (fs.stat as jest.Mock).mockRejectedValue(new Error('ENOENT'));

      const result = await service.getFileContent('missing.md');
      expect(result).toBeNull();
    });

    it('should return null if path is a directory, not a file', async () => {
      (fs.stat as jest.Mock).mockResolvedValue({ isFile: () => false });

      const result = await service.getFileContent('some-folder');
      expect(result).toBeNull();
    });
  });

  describe('fileExists', () => {
    it('should return true if file exists', async () => {
      (fs.stat as jest.Mock).mockResolvedValue({ isFile: () => true });
      const exists = await service.fileExists('test.md');
      expect(exists).toBe(true);
    });

    it('should return false if file does not exist', async () => {
      (fs.stat as jest.Mock).mockRejectedValue(new Error('ENOENT'));
      const exists = await service.fileExists('test.md');
      expect(exists).toBe(false);
    });

    it('should return false if path traversal detected', async () => {
      const exists = await service.fileExists('../outside.md');
      expect(exists).toBe(false);
    });
  });
});
