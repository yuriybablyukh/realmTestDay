import { Test, TestingModule } from '@nestjs/testing';
import { MarkdocService } from './markdoc.service';
import * as fs from 'fs/promises';

// 1. Мокаємо модуль fs/promises
jest.mock('fs/promises', () => ({
  readFile: jest.fn(),
}));

describe('MarkdocService', () => {
  let service: MarkdocService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [MarkdocService],
    }).compile();

    service = module.get<MarkdocService>(MarkdocService);
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('parseMarkdown', () => {
    it('should parse content, title from frontmatter, and custom attributes', async () => {
      const mockContent = `---
title: My Great Post
author: "John Doe"
published: true
views: 100
---
# Content Header
Some text here.`;

      (fs.readFile as jest.Mock).mockResolvedValue(mockContent);

      const result = await service.parseMarkdown('path/to/file.md');

      expect(fs.readFile).toHaveBeenCalledWith('path/to/file.md', 'utf-8');

      expect(result.frontmatter).toEqual({
        title: 'My Great Post',
        author: 'John Doe',
        published: true,
        views: 100,
      });

      expect(result.title).toBe('My Great Post');

      expect(result.content.trim()).toBe('# Content Header\nSome text here.');

      expect(result.ast).toBeDefined();
    });

    it('should extract title from the first heading if frontmatter title is missing', async () => {
      const mockContent = `---
category: Tech
---
# Auto Detected Title
Some content.`;

      (fs.readFile as jest.Mock).mockResolvedValue(mockContent);

      const result = await service.parseMarkdown('test.md');

      expect(result.frontmatter).toEqual({ category: 'Tech' });
      expect(result.title).toBe('Auto Detected Title');
    });

    it('should extract title from heading even if no frontmatter exists', async () => {
      const mockContent = `
Some intro text.

## Second Level Heading as Title

More text.`;

      (fs.readFile as jest.Mock).mockResolvedValue(mockContent);

      const result = await service.parseMarkdown('test.md');

      expect(result.frontmatter).toBeUndefined();
      expect(result.title).toBe('Second Level Heading as Title');
    });

    it('should default title to "Untitled" if no frontmatter and no headings found', async () => {
      const mockContent = `Just a simple paragraph of text without headings.`;

      (fs.readFile as jest.Mock).mockResolvedValue(mockContent);

      const result = await service.parseMarkdown('test.md');

      expect(result.title).toBe('Untitled');
    });

    it('should handle deeply nested text in headings', async () => {
      const mockContent = `# Title with **bold** and *italic*`;

      (fs.readFile as jest.Mock).mockResolvedValue(mockContent);

      const result = await service.parseMarkdown('test.md');

      expect(result.title).toBe('Title with bold and italic');
    });

    it('should throw an error if file reading fails', async () => {
      const error = new Error('File not found');
      (fs.readFile as jest.Mock).mockRejectedValue(error);

      await expect(service.parseMarkdown('missing.md')).rejects.toThrow('File not found');
    });
  });

  describe('Frontmatter Edge Cases (Private Method Logic)', () => {
    it('should ignore malformed frontmatter lines', async () => {
      const mockContent = `---
valid: yes
broken line without colon
key: 
---
Content`;
      (fs.readFile as jest.Mock).mockResolvedValue(mockContent);

      const result = await service.parseMarkdown('test.md');

      expect(result.frontmatter).toEqual({ valid: 'yes' });
    });

    it('should return undefined frontmatter if block is empty or invalid', async () => {
      const mockContent = `---

---
Content`;
      (fs.readFile as jest.Mock).mockResolvedValue(mockContent);

      const result = await service.parseMarkdown('test.md');
      expect(result.frontmatter).toBeUndefined();
    });
  });

  describe('transformToReact', () => {
    it('should call Markdoc.transform', async () => {
      const mockContent = '# Hello';
      (fs.readFile as jest.Mock).mockResolvedValue(mockContent);

      const { ast } = await service.parseMarkdown('test.md');
      const renderTree = service.transformToReact(ast);

      expect(renderTree).toBeDefined();
      expect(renderTree).not.toBeNull();
    });
  });
});
