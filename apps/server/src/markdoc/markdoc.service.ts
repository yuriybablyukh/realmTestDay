import { Injectable } from '@nestjs/common';
import * as Markdoc from '@markdoc/markdoc';
import * as fs from 'fs/promises';
import * as path from 'path';

type MarkdocNode = ReturnType<typeof Markdoc.parse>;

export interface ParsedMarkdown {
  content: string;
  ast: MarkdocNode;
  title: string;
  frontmatter?: Record<string, any>;
}

@Injectable()
export class MarkdocService {
  async parseMarkdown(filePath: string): Promise<ParsedMarkdown> {
    const fileContent = await fs.readFile(filePath, 'utf-8');
    
    // Extract frontmatter if present (YAML frontmatter between ---)
    const frontmatterMatch = fileContent.match(/^---\s*\n([\s\S]*?)\n---\s*\n([\s\S]*)$/);
    let frontmatter: Record<string, any> | undefined;
    let contentWithoutFrontmatter = fileContent;

    if (frontmatterMatch) {
      frontmatter = this.parseFrontmatter(frontmatterMatch[1]);
      contentWithoutFrontmatter = frontmatterMatch[2];
    }

    const ast = Markdoc.parse(contentWithoutFrontmatter);

    // Extract title from frontmatter or first heading
    let title = frontmatter?.title || 'Untitled';
    if (!frontmatter?.title) {
      const firstHeading = this.findFirstHeading(ast);
      if (firstHeading) {
        title = firstHeading;
      }
    }

    return {
      content: contentWithoutFrontmatter,
      ast,
      title,
      frontmatter,
    };
  }

  transformToReact(ast: MarkdocNode): any {
    return Markdoc.transform(ast);
  }

  private parseFrontmatter(frontmatterStr: string): Record<string, any> | undefined {
    if (typeof frontmatterStr !== 'string') return undefined;
    
    try {
      // Simple YAML-like frontmatter parsing
      const lines = frontmatterStr.split('\n').map(line => line.trim()).filter(line => line);
      const result: Record<string, any> = {};
      
      for (const line of lines) {
        const match = line.match(/^(\w+):\s*(.+)$/);
        if (match) {
          const key = match[1];
          let value: any = match[2].trim();
          
          // Remove quotes if present
          if ((value.startsWith('"') && value.endsWith('"')) ||
              (value.startsWith("'") && value.endsWith("'"))) {
            value = value.slice(1, -1);
          }
          
          // Try to parse as boolean, number, or keep as string
          if (value === 'true') value = true;
          else if (value === 'false') value = false;
          else if (!isNaN(Number(value)) && value !== '') value = Number(value);
          
          result[key] = value;
        }
      }
      
      return Object.keys(result).length > 0 ? result : undefined;
    } catch {
      return undefined;
    }
  }

  private findFirstHeading(ast: MarkdocNode): string | null {
    if (ast.type === 'heading' && ast.children && ast.children.length > 0) {
      return this.extractText(ast.children[0]);
    }
    
    if (ast.children) {
      for (const child of ast.children) {
        const heading = this.findFirstHeading(child);
        if (heading) return heading;
      }
    }
    
    return null;
  }

  private extractText(node: MarkdocNode): string {
    if (node.type === 'text') {
      return (node.attributes as any)?.content || '';
    }
    
    if (node.children) {
      return node.children.map((child: MarkdocNode) => this.extractText(child)).join('');
    }
    
    return '';
  }
}

