import React from 'react';
import { Table, Popconfirm, Button, Empty, Tooltip } from 'antd';
import { FolderOutlined, FileOutlined, FileMarkdownOutlined, DeleteOutlined, DownloadOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import type { FileItem } from '../api/client';
import { getDownloadUrl } from '../api/client';

interface FileTableProps {
  files: FileItem[];
  loading: boolean;
  currentPath: string;
  selectedFilePath: string | null;
  onNavigate: (path: string) => void;
  onSelectFile: (file: FileItem) => void;
  onDelete: (path: string) => void;
}

function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const k = 1024;
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  const size = bytes / Math.pow(k, i);
  return `${size.toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
}

function formatDate(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleString();
}

function getFileIcon(record: FileItem) {
  if (record.type === 'directory') return <FolderOutlined style={{ color: '#1677ff' }} />;
  if (record.isMarkdown) return <FileMarkdownOutlined style={{ color: '#1677ff' }} />;
  return <FileOutlined />;
}

const FileTable: React.FC<FileTableProps> = ({
  files,
  loading,
  currentPath,
  selectedFilePath,
  onNavigate,
  onSelectFile,
  onDelete,
}) => {
  const columns: ColumnsType<FileItem> = [
    {
      title: 'Name',
      dataIndex: 'name',
      key: 'name',
      sorter: (a, b) => {
        if (a.type !== b.type) return a.type === 'directory' ? -1 : 1;
        return a.name.localeCompare(b.name);
      },
      render: (name: string, record) => {
        const fullPath = currentPath === '/' ? `/${name}` : `${currentPath}/${name}`;
        const isSelected = selectedFilePath === fullPath;
        return (
          <span
            style={{ cursor: 'pointer', fontWeight: isSelected ? 600 : 400 }}
            onClick={() => {
              if (record.type === 'directory') {
                onNavigate(fullPath);
              } else {
                onSelectFile(record);
              }
            }}
          >
            {getFileIcon(record)} {name}
          </span>
        );
      },
    },
    {
      title: 'Size',
      dataIndex: 'size',
      key: 'size',
      width: 120,
      sorter: (a, b) => a.size - b.size,
      render: (size: number, record) =>
        record.type === 'directory' ? '-' : formatFileSize(size),
    },
    {
      title: 'Modified',
      dataIndex: 'modifiedAt',
      key: 'modifiedAt',
      width: 200,
      sorter: (a, b) => new Date(a.modifiedAt).getTime() - new Date(b.modifiedAt).getTime(),
      render: (date: string) => formatDate(date),
    },
    {
      title: 'Actions',
      key: 'actions',
      width: 120,
      render: (_: unknown, record) => {
        if (record.type === 'directory') return null;
        const fullPath = currentPath === '/' ? `/${record.name}` : `${currentPath}/${record.name}`;
        return (
          <span style={{ display: 'flex', gap: 4 }}>
            <Tooltip title="Download">
              <Button
                type="text"
                size="small"
                icon={<DownloadOutlined />}
                onClick={(e) => {
                  e.stopPropagation();
                  if (record.isText) {
                    window.open(getDownloadUrl(fullPath), '_blank');
                  } else {
                    onSelectFile(record);
                  }
                }}
              />
            </Tooltip>
            <Popconfirm
              title={`Delete "${record.name}"?`}
              description="This action cannot be undone."
              onConfirm={(e) => {
                e?.stopPropagation();
                onDelete(fullPath);
              }}
              okText="Delete"
              cancelText="Cancel"
              okButtonProps={{ danger: true }}
            >
              <Button
                type="text"
                danger
                size="small"
                icon={<DeleteOutlined />}
                onClick={(e) => e.stopPropagation()}
              />
            </Popconfirm>
          </span>
        );
      },
    },
  ];

  return (
    <Table<FileItem>
      columns={columns}
      dataSource={files}
      loading={loading}
      rowKey="name"
      pagination={false}
      size="middle"
      locale={{ emptyText: <Empty description="This directory is empty" /> }}
    />
  );
};

export default FileTable;
