import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Layout, Button, message, Typography, ConfigProvider, theme, Switch } from 'antd';
import { UploadOutlined, CloseOutlined, SunOutlined, MoonOutlined } from '@ant-design/icons';
import { listFiles, deleteFile, getMarkdown, getFileContent, getDownloadUrl, getConfig, type FileItem } from './api/client';
import PathBreadcrumb from './components/PathBreadcrumb';
import FileTable from './components/FileTable';
import FileUpload from './components/FileUpload';
import MarkdownPreview from './components/MarkdownPreview';

const { Header, Content } = Layout;
const { Title } = Typography;

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      this.state = { hasError: false };
      return this.props.children;
    }
    return this.props.children;
  }
}

const App: React.FC = () => {
  const [isDark, setIsDark] = useState<boolean>(() => localStorage.getItem('theme') === 'dark');
  const [siteTitle, setSiteTitle] = useState('File Server');
  const [currentPath, setCurrentPath] = useState('/');
  const [files, setFiles] = useState<FileItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedFile, setSelectedFile] = useState<{ name: string; path: string; isText: boolean } | null>(null);
  const [markdownContent, setMarkdownContent] = useState('');
  const [markdownLoading, setMarkdownLoading] = useState(false);
  const [uploadModalVisible, setUploadModalVisible] = useState(false);

  const themeConfig = useMemo(() => ({
    algorithm: isDark ? theme.darkAlgorithm : theme.defaultAlgorithm,
  }), [isDark]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
    localStorage.setItem('theme', isDark ? 'dark' : 'light');
  }, [isDark]);

  useEffect(() => {
    getConfig().then(data => setSiteTitle(data.title)).catch(() => {});
  }, []);

  const fetchFiles = useCallback(async () => {
    setLoading(true);
    try {
      const data = await listFiles(currentPath);
      setFiles(data);
    } catch (err) {
      message.error(err instanceof Error ? err.message : 'Failed to load files');
    } finally {
      setLoading(false);
    }
  }, [currentPath]);

  useEffect(() => {
    fetchFiles();
    setSelectedFile(null);
    setMarkdownContent('');
  }, [fetchFiles]);

  const handleNavigate = (path: string) => {
    setCurrentPath(path);
  };

  const handleSelectFile = async (file: FileItem) => {
    const fullPath = currentPath === '/' ? `/${file.name}` : `${currentPath}/${file.name}`;

    if (file.isText) {
      setSelectedFile({ name: file.name, path: fullPath, isText: true });
      setMarkdownLoading(true);
      try {
        const fetcher = file.isMarkdown ? getMarkdown : getFileContent;
        const content = await fetcher(fullPath);
        setMarkdownContent(content);
      } catch (err) {
        message.error(err instanceof Error ? err.message : 'Failed to load file');
        setSelectedFile(null);
      } finally {
        setMarkdownLoading(false);
      }
    } else {
      window.open(getDownloadUrl(fullPath), '_blank');
    }
  };

  const handleDelete = async (path: string) => {
    try {
      await deleteFile(path);
      message.success('Deleted successfully');
      fetchFiles();
      if (selectedFile?.path === path) {
        setSelectedFile(null);
        setMarkdownContent('');
      }
    } catch (err) {
      message.error(err instanceof Error ? err.message : 'Delete failed');
    }
  };

  const showPreview = selectedFile !== null;

  return (
    <ConfigProvider theme={themeConfig}>
      <Layout style={{ height: '100vh' }}>
        <Header
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '0 24px',
          }}
        >
          <Title level={4} style={{ margin: 0, color: '#fff' }}>
            {siteTitle}
          </Title>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <Switch
              checked={isDark}
              onChange={setIsDark}
              checkedChildren={<MoonOutlined />}
              unCheckedChildren={<SunOutlined />}
            />
            <Button
              type="primary"
              icon={<UploadOutlined />}
              onClick={() => setUploadModalVisible(true)}
            >
              Upload
            </Button>
          </div>
        </Header>
        <Content style={{ padding: '16px 24px', overflow: 'auto' }}>
          <div style={{ maxWidth: 1400, margin: '0 auto' }}>
            <div style={{ marginBottom: 16 }}>
              <PathBreadcrumb currentPath={currentPath} onNavigate={handleNavigate} />
            </div>
            <div style={{ display: 'flex', gap: 16, height: 'calc(100vh - 160px)' }}>
              <div style={{ flex: showPreview ? '1 1 60%' : '1 1 100%', minWidth: 0 }}>
                <FileTable
                  files={files}
                  loading={loading}
                  currentPath={currentPath}
                  selectedFilePath={selectedFile?.path ?? null}
                  onNavigate={handleNavigate}
                  onSelectFile={handleSelectFile}
                  onDelete={handleDelete}
                />
              </div>
              {showPreview && (
                <ErrorBoundary>
                <div
                  style={{
                    flex: '0 0 40%',
                    borderRadius: 8,
                    padding: 16,
                    overflow: 'auto',
                    position: 'relative',
                  }}
                >
                  <Button
                    type="text"
                    size="small"
                    icon={<CloseOutlined />}
                    onClick={() => { setSelectedFile(null); setMarkdownContent(''); }}
                    style={{ position: 'absolute', top: 8, right: 8, zIndex: 1 }}
                  />
                  <MarkdownPreview
                    content={markdownContent}
                    loading={markdownLoading}
                    fileName={selectedFile?.name ?? null}
                    isMarkdown={selectedFile ? selectedFile.isText && selectedFile.name.toLowerCase().endsWith('.md') : false}
                  />
                </div>
                </ErrorBoundary>
              )}
            </div>
          </div>
        </Content>
        <FileUpload
          open={uploadModalVisible}
          currentPath={currentPath}
          onClose={() => setUploadModalVisible(false)}
          onSuccess={fetchFiles}
        />
      </Layout>
    </ConfigProvider>
  );
};

export default App;
