import { useMemo } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeRaw from 'rehype-raw';
import rehypeHighlight from 'rehype-highlight';
import * as Markdoc from '@markdoc/markdoc';
import './MarkdownRenderer.css';

interface MarkdownRendererProps {
  content: string;
}

export default function MarkdownRenderer({ content }: MarkdownRendererProps) {
  // First, try to parse with Markdoc to check if it's Markdoc format
  const processedContent = useMemo(() => {
    try {
      const ast = Markdoc.parse(content);
      
      // Check if it's plain markdown or has Markdoc-specific features
      const hasMarkdocFeatures = checkForMarkdocFeatures(ast);
      
      if (hasMarkdocFeatures) {
        // Use Markdoc transformation
        const transformed = Markdoc.transform(ast);
        // For now, render the raw markdown content
        // In a full implementation, you'd use Markdoc's React renderer
        return transformed;
      }
      
      return content;
    } catch (error) {
      console.error('Error parsing with Markdoc:', error);
      return content;
    }
  }, [content]);

  return (
    <article className="markdown-content">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeRaw, rehypeHighlight]}
      >
        {processedContent}
      </ReactMarkdown>
    </article>
  );
}

function checkForMarkdocFeatures(ast: any): boolean {
  // Check if AST contains Markdoc-specific nodes (like tags)
  // This is a simplified check
  if (ast && ast.children) {
    for (const child of ast.children) {
      if (child.type === 'tag' || (child.attributes && child.attributes.tag)) {
        return true;
      }
      if (checkForMarkdocFeatures(child)) {
        return true;
      }
    }
  }
  return false;
}
