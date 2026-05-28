import React from 'react';
import { Breadcrumb } from 'antd';
import { HomeOutlined } from '@ant-design/icons';

interface PathBreadcrumbProps {
  currentPath: string;
  onNavigate: (path: string) => void;
}

const PathBreadcrumb: React.FC<PathBreadcrumbProps> = ({ currentPath, onNavigate }) => {
  const segments = currentPath.split('/').filter(Boolean);

  const items = [
    {
      title: (
        <a onClick={() => onNavigate('/')}>
          <HomeOutlined /> Home
        </a>
      ),
    },
    ...segments.map((segment, index) => {
      const path = '/' + segments.slice(0, index + 1).join('/');
      const isLast = index === segments.length - 1;
      return {
        title: isLast ? (
          <span>{segment}</span>
        ) : (
          <a onClick={() => onNavigate(path)}>{segment}</a>
        ),
      };
    }),
  ];

  return <Breadcrumb items={items} />;
};

export default PathBreadcrumb;
