import React from 'react';
import { Spin, Empty, Typography } from 'antd';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { oneDark } from 'react-syntax-highlighter/dist/esm/styles/prism';
import type { Components } from 'react-markdown';

const { Title } = Typography;

interface MarkdownPreviewProps {
  content: string;
  loading: boolean;
  fileName: string | null;
  isMarkdown?: boolean;
}

const extToLang: Record<string, string> = {
  '.js': 'javascript',
  '.jsx': 'jsx',
  '.ts': 'typescript',
  '.tsx': 'tsx',
  '.json': 'json',
  '.css': 'css',
  '.scss': 'scss',
  '.less': 'less',
  '.html': 'html',
  '.htm': 'html',
  '.xml': 'xml',
  '.yaml': 'yaml',
  '.yml': 'yaml',
  '.toml': 'toml',
  '.ini': 'ini',
  '.sh': 'bash',
  '.bash': 'bash',
  '.zsh': 'bash',
  '.py': 'python',
  '.rb': 'ruby',
  '.go': 'go',
  '.java': 'java',
  '.c': 'c',
  '.cpp': 'cpp',
  '.h': 'c',
  '.hpp': 'cpp',
  '.rs': 'rust',
  '.swift': 'swift',
  '.kt': 'kotlin',
  '.sql': 'sql',
  '.vue': 'html',
  '.svelte': 'html',
  '.graphql': 'graphql',
  '.proto': 'protobuf',
  '.tf': 'hcl',
  '.dart': 'dart',
  '.lua': 'lua',
  '.pl': 'perl',
  '.ex': 'elixir',
  '.exs': 'elixir',
  '.erl': 'erlang',
  '.hs': 'haskell',
  '.scala': 'scala',
  '.r': 'r',
  '.csv': 'csv',
  '.md': 'markdown',
  '.svg': 'xml',
  '.conf': 'nginx',
  '.cfg': 'ini',
  '.env': 'bash',
};

function getLanguage(fileName: string): string | undefined {
  if (!fileName) return undefined;
  const lower = fileName.toLowerCase();
  const dotIndex = lower.lastIndexOf('.');
  if (dotIndex === -1) return undefined;
  return extToLang[lower.slice(dotIndex)];
}

const MarkdownPreview: React.FC<MarkdownPreviewProps> = ({ content, loading, fileName, isMarkdown = true }) => {
  if (!fileName) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}>
        <Empty description="Select a file to preview" />
      </div>
    );
  }

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}>
        <Spin tip="Loading..." />
      </div>
    );
  }

  if (isMarkdown) {
    const components: Components = {
      code({ className, children, ...rest }) {
        const match = /language-(\w+)/.exec(className || '');
        const codeString = String(children).replace(/\n$/, '');

        if (match) {
          return (
            <SyntaxHighlighter
              style={oneDark}
              language={match[1]}
              PreTag="div"
            >
              {codeString}
            </SyntaxHighlighter>
          );
        }
        return (
          <code className={className} {...rest}>
            {children}
          </code>
        );
      },
    };

    return (
      <div style={{ height: '100%', overflow: 'auto' }}>
        <Title level={5} style={{ marginBottom: 16 }}>
          {fileName}
        </Title>
        <div className="markdown-body">
          <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
            {content}
          </ReactMarkdown>
        </div>
      </div>
    );
  }

  const language = getLanguage(fileName);

  return (
    <div style={{ height: '100%', overflow: 'auto' }}>
      <Title level={5} style={{ marginBottom: 16 }}>
        {fileName}
      </Title>
      <SyntaxHighlighter
        style={oneDark}
        language={language}
        PreTag="div"
        showLineNumbers
      >
        {content}
      </SyntaxHighlighter>
    </div>
  );
};

export default MarkdownPreview;
