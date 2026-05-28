import React, { useState } from 'react';
import { Modal, Upload, message } from 'antd';
import { InboxOutlined } from '@ant-design/icons';
import type { UploadFile } from 'antd/es/upload/interface';
import { uploadFiles } from '../api/client';

const { Dragger } = Upload;

interface FileUploadProps {
  open: boolean;
  currentPath: string;
  onClose: () => void;
  onSuccess: () => void;
}

const FileUpload: React.FC<FileUploadProps> = ({ open, currentPath, onClose, onSuccess }) => {
  const [fileList, setFileList] = useState<UploadFile[]>([]);
  const [uploading, setUploading] = useState(false);

  const handleUpload = async () => {
    // Files stored via beforeUpload(return false) are raw RcFile objects
    // which don't have originFileObj, so fall back to the object itself
    const files: File[] = fileList
      .map((f) => f.originFileObj ?? (f as unknown as File))
      .filter(Boolean);
    if (files.length === 0) {
      message.warning('Please select files to upload');
      return;
    }

    setUploading(true);
    try {
      await uploadFiles(currentPath, files);
      message.success(`${files.length} file(s) uploaded successfully`);
      setFileList([]);
      onSuccess();
      onClose();
    } catch (err) {
      message.error(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  return (
    <Modal
      title="Upload Files"
      open={open}
      onOk={handleUpload}
      onCancel={() => {
        setFileList([]);
        onClose();
      }}
      okText="Upload"
      confirmLoading={uploading}
      destroyOnClose
    >
      <Dragger
        multiple
        fileList={fileList}
        beforeUpload={(file) => {
          setFileList((prev) => [...prev, file]);
          return false;
        }}
        onRemove={(file) => {
          setFileList((prev) => {
            const index = prev.indexOf(file);
            const newFileList = prev.slice();
            newFileList.splice(index, 1);
            return newFileList;
          });
        }}
      >
        <p className="ant-upload-drag-icon">
          <InboxOutlined />
        </p>
        <p className="ant-upload-text">Click or drag files to upload</p>
        <p className="ant-upload-hint">Support for multiple file upload.</p>
      </Dragger>
    </Modal>
  );
};

export default FileUpload;
